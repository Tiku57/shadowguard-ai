import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate, AuthenticatedRequest, requireRole } from '../middleware/auth';

const router = Router();

const statusSchema = z.object({
  incidentStatus: z.enum(['OPEN', 'INVESTIGATING', 'RESOLVED']),
});

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function escapeCsv(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildWhereClause(req: AuthenticatedRequest): Prisma.PromptScanEventWhereInput {
  const { verdict, severity, department, toolName, incidentStatus, search } = req.query;
  const where: Prisma.PromptScanEventWhereInput = {};

  // Employees can only access their own personal usage history
  if (req.user!.role === 'EMPLOYEE') {
    where.userId = req.user!.id;
  }

  if (typeof verdict === 'string' && verdict && verdict !== 'ALL') {
    where.verdict = verdict;
  }
  if (typeof severity === 'string' && severity && severity !== 'ALL') {
    where.severity = severity;
  }
  if (typeof department === 'string' && department && department !== 'ALL') {
    where.department = department;
  }
  if (typeof toolName === 'string' && toolName && toolName !== 'ALL') {
    where.toolName = toolName;
  }
  if (typeof incidentStatus === 'string' && incidentStatus && incidentStatus !== 'ALL') {
    where.incidentStatus = incidentStatus;
  }
  if (typeof search === 'string' && search.trim().length > 0) {
    const q = search.trim();
    where.OR = [
      { maskedSnippet: { contains: q } },
      { toolName: { contains: q } },
      { department: { contains: q } },
      { policyName: { contains: q } },
      { detectedCategories: { contains: q } },
    ];
  }

  return where;
}

router.get('/', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const where = buildWhereClause(req);
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(5, parseInt(String(req.query.limit || '25'), 10) || 25));

    const [total, rows] = await Promise.all([
      prisma.promptScanEvent.count({ where }),
      prisma.promptScanEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          department: true,
          toolName: true,
          policyName: true,
          maskedSnippet: true,
          sanitizedPrompt: true,
          verdict: true,
          severity: true,
          riskScore: true,
          detectedCategories: true,
          findingsJson: true,
          complianceTags: true,
          incidentStatus: true,
          semanticSummary: true,
          latencyMs: true,
          createdAt: true,
          user: {
            select: {
              displayName: true,
              role: true,
              department: true,
            },
          },
        },
      }),
    ]);

    const logs = rows.map((row) => ({
      id: row.id,
      department: row.department,
      actorLabel: row.user.displayName,
      actorRole: row.user.role,
      toolName: row.toolName,
      policyName: row.policyName,
      maskedSnippet: row.maskedSnippet,
      sanitizedPrompt: row.sanitizedPrompt,
      verdict: row.verdict,
      severity: row.severity,
      riskScore: row.riskScore,
      detectedCategories: safeParseJson<string[]>(row.detectedCategories, []),
      findings: safeParseJson<Array<Record<string, unknown>>>(row.findingsJson, []),
      complianceTags: safeParseJson<string[]>(row.complianceTags, []),
      incidentStatus: row.incidentStatus,
      semanticSummary: row.semanticSummary,
      latencyMs: row.latencyMs,
      createdAt: row.createdAt,
    }));

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error('[Audit Logs GET Error]', err);
    res.status(500).json({ error: 'Failed to load audit logs.' });
  }
});

router.get('/export', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const where = buildWhereClause(req);
    const rows = await prisma.promptScanEvent.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });

    const headers = [
      'Event ID',
      'Timestamp',
      'Department',
      'AI Tool',
      'Verdict',
      'Severity',
      'Risk Score',
      'Incident Status',
      'Detected Categories',
      'Compliance Tags',
      'Matched Policy',
      'Masked Evidence Snippet',
    ];

    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push(
        [
          escapeCsv(r.id),
          escapeCsv(r.createdAt.toISOString()),
          escapeCsv(r.department),
          escapeCsv(r.toolName),
          escapeCsv(r.verdict),
          escapeCsv(r.severity),
          escapeCsv(r.riskScore),
          escapeCsv(r.incidentStatus),
          escapeCsv(safeParseJson<string[]>(r.detectedCategories, []).join('; ')),
          escapeCsv(safeParseJson<string[]>(r.complianceTags, []).join('; ')),
          escapeCsv(r.policyName || 'None'),
          escapeCsv(r.maskedSnippet),
        ].join(',')
      );
    }

    const csv = lines.join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="shadowguard-audit-log-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (err) {
    console.error('[Audit Logs Export Error]', err);
    res.status(500).json({ error: 'Failed to export CSV.' });
  }
});

router.get(
  '/:id/reveal',
  authenticate,
  requireRole('ADMIN', 'ANALYST'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id);
      const event = await prisma.promptScanEvent.findUnique({
        where: { id },
      });
      if (!event) {
        res.status(404).json({ error: 'Audit event not found.' });
        return;
      }

      res.json({
        id: event.id,
        originalPrompt: event.originalPrompt,
        sanitizedPrompt: event.sanitizedPrompt,
        findings: safeParseJson<Array<Record<string, unknown>>>(event.findingsJson, []),
        semanticSummary: event.semanticSummary,
      });
    } catch (err) {
      console.error('[Audit Logs Reveal Error]', err);
      res.status(500).json({ error: 'Failed to reveal masked evidence.' });
    }
  }
);

router.patch(
  '/:id/status',
  authenticate,
  requireRole('ADMIN', 'ANALYST'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = statusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'incidentStatus must be OPEN, INVESTIGATING, or RESOLVED.' });
        return;
      }

      const id = String(req.params.id);
      const existing = await prisma.promptScanEvent.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ error: 'Audit event not found.' });
        return;
      }

      const updated = await prisma.promptScanEvent.update({
        where: { id },
        data: { incidentStatus: parsed.data.incidentStatus },
      });

      res.json({
        id: updated.id,
        incidentStatus: updated.incidentStatus,
      });
    } catch (err) {
      console.error('[Audit Logs Status Error]', err);
      res.status(500).json({ error: 'Failed to update incident status.' });
    }
  }
);

export default router;
