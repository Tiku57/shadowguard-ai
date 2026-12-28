import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate, AuthenticatedRequest, requireRole } from '../middleware/auth';

const router = Router();

const policySchema = z.object({
  name: z.string().min(3).max(120),
  description: z.string().min(5).max(500),
  enabled: z.boolean().optional().default(true),
  targetTools: z.array(z.string().min(1)).min(1),
  dataCategories: z.array(z.string().min(1)).min(1),
  departmentScope: z.string().min(1).default('ALL'),
  action: z.enum(['BLOCK', 'REDACT', 'WARN', 'ALLOW']),
  severity: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  complianceTag: z.enum(['GDPR', 'SOC2', 'HIPAA', 'EU_AI_ACT']),
});

function formatPolicy(p: {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  targetTools: string;
  dataCategories: string;
  departmentScope: string;
  action: string;
  severity: string;
  complianceTag: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...p,
    targetTools: JSON.parse(p.targetTools) as string[],
    dataCategories: JSON.parse(p.dataCategories) as string[],
  };
}

router.get(
  '/',
  authenticate,
  requireRole('ADMIN', 'ANALYST'),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const policies = await prisma.governancePolicy.findMany({
        orderBy: [{ enabled: 'desc' }, { createdAt: 'desc' }],
      });
      res.json({ policies: policies.map(formatPolicy) });
    } catch (err) {
      console.error('[Policies GET Error]', err);
      res.status(500).json({ error: 'Failed to load governance policies.' });
    }
  }
);

router.post(
  '/',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = policySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid policy payload.', details: parsed.error.flatten() });
        return;
      }

      const data = parsed.data;
      const created = await prisma.governancePolicy.create({
        data: {
          name: data.name.trim(),
          description: data.description.trim(),
          enabled: data.enabled,
          targetTools: JSON.stringify(data.targetTools),
          dataCategories: JSON.stringify(data.dataCategories),
          departmentScope: data.departmentScope,
          action: data.action,
          severity: data.severity,
          complianceTag: data.complianceTag,
        },
      });

      res.status(201).json({ policy: formatPolicy(created) });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'P2002') {
        res.status(409).json({ error: 'A policy with this name already exists.' });
        return;
      }
      console.error('[Policies POST Error]', err);
      res.status(500).json({ error: 'Failed to create policy.' });
    }
  }
);

router.put(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const parsed = policySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid policy payload.', details: parsed.error.flatten() });
        return;
      }

      const id = String(req.params.id);
      const existing = await prisma.governancePolicy.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ error: 'Policy not found.' });
        return;
      }

      const data = parsed.data;
      const updated = await prisma.governancePolicy.update({
        where: { id },
        data: {
          name: data.name.trim(),
          description: data.description.trim(),
          enabled: data.enabled,
          targetTools: JSON.stringify(data.targetTools),
          dataCategories: JSON.stringify(data.dataCategories),
          departmentScope: data.departmentScope,
          action: data.action,
          severity: data.severity,
          complianceTag: data.complianceTag,
        },
      });

      res.json({ policy: formatPolicy(updated) });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'P2002') {
        res.status(409).json({ error: 'A policy with this name already exists.' });
        return;
      }
      console.error('[Policies PUT Error]', err);
      res.status(500).json({ error: 'Failed to update policy.' });
    }
  }
);

router.patch(
  '/:id/toggle',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.governancePolicy.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ error: 'Policy not found.' });
        return;
      }

      const updated = await prisma.governancePolicy.update({
        where: { id },
        data: { enabled: !existing.enabled },
      });

      res.json({ policy: formatPolicy(updated) });
    } catch (err) {
      console.error('[Policies Toggle Error]', err);
      res.status(500).json({ error: 'Failed to toggle policy.' });
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id);
      const existing = await prisma.governancePolicy.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({ error: 'Policy not found.' });
        return;
      }

      await prisma.governancePolicy.delete({ where: { id } });
      res.json({ deleted: true, id });
    } catch (err) {
      console.error('[Policies DELETE Error]', err);
      res.status(500).json({ error: 'Failed to delete policy.' });
    }
  }
);

export default router;
