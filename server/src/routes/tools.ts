import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate, AuthenticatedRequest, requireRole } from '../middleware/auth';

const router = Router();

const updateStatusSchema = z.object({
  status: z.enum(['APPROVED', 'RESTRICTED', 'SHADOW']),
});

const DISCOVERY_CANDIDATES = [
  {
    name: 'Poe AI Hub',
    slug: 'poe-ai-hub',
    vendor: 'Quora Poe',
    category: 'Multi-Model Aggregator',
    domain: 'poe.com',
    status: 'SHADOW',
    activeEmployees: 34,
    riskScore: 84,
    dataExposureVolumeKb: 720,
  },
  {
    name: 'Character.AI Workspace',
    slug: 'character-ai-workspace',
    vendor: 'Character Technologies',
    category: 'Conversational AI',
    domain: 'character.ai',
    status: 'SHADOW',
    activeEmployees: 22,
    riskScore: 76,
    dataExposureVolumeKb: 410,
  },
  {
    name: 'Unmanaged Notion AI',
    slug: 'unmanaged-notion-ai',
    vendor: 'Notion Personal Workspace',
    category: 'AI Knowledge Base',
    domain: 'notion.so',
    status: 'SHADOW',
    activeEmployees: 47,
    riskScore: 73,
    dataExposureVolumeKb: 1120,
  },
  {
    name: 'HuggingChat Public',
    slug: 'huggingchat-public',
    vendor: 'Hugging Face',
    category: 'Open-Source LLM Web',
    domain: 'huggingface.co/chat',
    status: 'SHADOW',
    activeEmployees: 19,
    riskScore: 81,
    dataExposureVolumeKb: 530,
  },
];

// All authenticated users can read tools (Employee needs list for Interceptor dropdown)
router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [tools, syncLogs] = await Promise.all([
      prisma.aiTool.findMany({
        orderBy: [{ status: 'desc' }, { riskScore: 'desc' }],
      }),
      req.user!.role === 'EMPLOYEE'
        ? Promise.resolve([])
        : prisma.telemetrySyncLog.findMany({
            orderBy: { createdAt: 'desc' },
            take: 8,
          }),
    ]);

    res.json({ tools, syncLogs });
  } catch (err) {
    console.error('[Tools GET Error]', err);
    res.status(500).json({ error: 'Failed to load AI tool registry.' });
  }
});

// Admin can toggle tool approval status and immediately change live interceptor enforcement
router.patch(
  '/:id/status',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = updateStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Status must be APPROVED, RESTRICTED, or SHADOW.' });
        return;
      }

      const id = String(req.params.id);
      const existing = await prisma.aiTool.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ error: 'AI tool not found.' });
        return;
      }

      const nextStatus = parsed.data.status;
      let nextRiskScore = existing.riskScore;
      if (nextStatus === 'APPROVED') {
        nextRiskScore = Math.min(28, Math.max(12, Math.round(existing.riskScore * 0.35)));
      } else if (nextStatus === 'RESTRICTED') {
        nextRiskScore = Math.min(62, Math.max(42, Math.round(existing.riskScore * 0.72)));
      } else {
        nextRiskScore = Math.max(74, Math.min(95, existing.riskScore < 65 ? 82 : existing.riskScore));
      }

      const updated = await prisma.aiTool.update({
        where: { id },
        data: {
          status: nextStatus,
          riskScore: nextRiskScore,
        },
      });

      res.json({
        tool: updated,
        message: `${updated.name} status updated to ${nextStatus}. Live interceptor enforcement updated immediately.`,
      });
    } catch (err) {
      console.error('[Tools Status Update Error]', err);
      res.status(500).json({ error: 'Failed to update tool status.' });
    }
  }
);

// Simulate Browser Extension & Secure Web Gateway Telemetry Sync
router.post(
  '/telemetry-sync',
  authenticate,
  requireRole('ADMIN', 'ANALYST'),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const existingTools = await prisma.aiTool.findMany();
      const existingNames = new Set(existingTools.map((t) => t.name.toLowerCase()));

      // Discover 1 new Shadow AI tool if available in the realistic candidate pool
      const undiscovered = DISCOVERY_CANDIDATES.find(
        (c) => !existingNames.has(c.name.toLowerCase())
      );

      let newlyDiscoveredTool = null;
      if (undiscovered) {
        newlyDiscoveredTool = await prisma.aiTool.create({
          data: {
            ...undiscovered,
            lastSeenAt: new Date(),
          },
        });
      }

      // Refresh telemetry counters on 3 existing tools to simulate active enterprise traffic
      const updatedToolNames: string[] = [];
      for (const tool of existingTools.slice(0, 4)) {
        const employeeDelta = tool.status === 'SHADOW' ? 3 : 2;
        const volumeDelta = tool.status === 'SHADOW' ? 145 : 85;
        await prisma.aiTool.update({
          where: { id: tool.id },
          data: {
            activeEmployees: { increment: employeeDelta },
            dataExposureVolumeKb: { increment: volumeDelta },
            lastSeenAt: new Date(),
          },
        });
        updatedToolNames.push(tool.name);
      }

      const eventsIngested = 280 + Math.floor(Math.random() * 190);
      const summary = newlyDiscoveredTool
        ? `Ingested ${eventsIngested} proxy/browser telemetry events. Discovered unauthorized Shadow AI tool "${newlyDiscoveredTool.name}" (${newlyDiscoveredTool.domain}) and updated exposure metrics for ${updatedToolNames.join(', ')}.`
        : `Ingested ${eventsIngested} proxy/browser telemetry events. Refreshed active endpoint counts and traffic volumes across ${updatedToolNames.join(', ')}.`;

      const syncLog = await prisma.telemetrySyncLog.create({
        data: {
          source: 'SWG Proxy & Browser Extension Collector',
          eventsIngested,
          newToolsDiscovered: newlyDiscoveredTool ? 1 : 0,
          summary,
        },
      });

      const tools = await prisma.aiTool.findMany({
        orderBy: [{ status: 'desc' }, { riskScore: 'desc' }],
      });

      res.json({
        syncLog,
        newlyDiscoveredTool,
        tools,
      });
    } catch (err) {
      console.error('[Telemetry Sync Error]', err);
      res.status(500).json({ error: 'Telemetry sync failed.' });
    }
  }
);

export default router;
