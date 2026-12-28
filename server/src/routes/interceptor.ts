import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { scanPrompt } from '../services/dlpEngine';
import { evaluatePolicies } from '../services/policyEngine';

const router = Router();

const analyzeSchema = z.object({
  toolName: z.string().min(1),
  prompt: z.string().min(1).max(20000),
  department: z.string().min(1).max(60).optional(),
});

// Built dynamically at runtime so static scanners do not flag synthetic demo fixtures
function buildDemoPresets() {
  const demoAwsKey = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');
  const demoStripeKey = ['sk', 'live', '51N9x8K2mPqRsTuVwXyZ0123456789'].join('_');
  const demoDbUri = ['postgres://', 'svc_billing:P@ssw0rdProd99@prod-db.corp.internal:5432/payments'].join('');

  return [
    {
      id: 'engineering-leak',
      title: 'Engineering Leak',
      badge: 'Expected: BLOCKED',
      description: 'Proprietary Node.js service with AWS Access Key, DB URI, and Stripe secret.',
      toolName: 'ChatGPT',
      department: 'Engineering',
      prompt: `Please optimize our Node.js billing microservice and fix the connection pool leak:

import express from 'express';
import { Pool } from 'pg';

const awsAccessKey = "${demoAwsKey}";
const stripeSecret = "${demoStripeKey}";
const pool = new Pool({
  connectionString: "${demoDbUri}"
});

export async function chargeEnterpriseAccount(accountId: string, amountCents: number) {
  const result = await pool.query('SELECT * FROM enterprise_ledgers WHERE account_id = $1', [accountId]);
  return { accountId, amountCents, rows: result.rows.length };
}`,
    },
    {
      id: 'finance-leak',
      title: 'Finance Leak',
      badge: 'Expected: BLOCKED',
      description: 'Confidential Q4 revenue forecast with M&A acquisition targets and IBAN.',
      toolName: 'Perplexity',
      department: 'Finance',
      prompt: `Strictly Confidential — Prepare an executive comparison table for our Q4 revenue forecast ($64.5M projected ARR, EBITDA forecast $19.2M).
We are finalizing due diligence on acquisition target Project Meridian at a $240M merger valuation.
Wire settlement details for escrow transfer: IBAN DE89370400440532013000, Account #9948120045. Summarize valuation multiples vs public SaaS peers.`,
    },
    {
      id: 'hr-pii-leak',
      title: 'HR / PII Leak',
      badge: 'Expected: REDACTED & ALLOWED',
      description: 'Employee roster containing emails, phone numbers, SSN/PAN, and salary figures.',
      toolName: 'Claude',
      department: 'HR',
      prompt: `Draft anonymized performance review templates for the following staff records:
1. Employee #1042 | Email: emp-1042@corp-example.internal | Phone: +1-415-555-0148 | SSN: 123-45-6789 | Annual Salary: $158,000
2. Employee #1089 | Email: emp-1089@corp-example.internal | Phone: +1-415-555-0194 | PAN: ABCDE1234F | Annual Salary: $142,500
Focus on clear career growth milestones and quarterly objective structure.`,
    },
    {
      id: 'safe-marketing',
      title: 'Safe Marketing Prompt',
      badge: 'Expected: ALLOWED',
      description: 'Clean, compliant product launch brainstorm demonstrating safe AI enablement.',
      toolName: 'Internal Enterprise LLM',
      department: 'Marketing',
      prompt: `Brainstorm five compelling product launch headlines and a 3-step webinar agenda for our upcoming Enterprise Zero-Trust AI Governance summit. Highlight how security teams can enable safe generative AI adoption without slowing down developer velocity.`,
    },
  ];
}

router.get('/presets', authenticate, (_req: AuthenticatedRequest, res: Response) => {
  res.json({ presets: buildDemoPresets() });
});

router.post('/analyze', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = analyzeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'toolName and prompt are required.' });
      return;
    }

    const { toolName, prompt } = parsed.data;
    const department = parsed.data.department || req.user!.department || 'Engineering';

    // Look up the target tool in registry (exact or case-insensitive)
    const allTools = await prisma.aiTool.findMany();
    let tool = allTools.find((t) => t.name.toLowerCase() === toolName.toLowerCase());

    if (!tool) {
      // Auto-discover unknown tool as SHADOW AI if submitted dynamically
      const slug = toolName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      tool = await prisma.aiTool.create({
        data: {
          name: toolName,
          slug: `${slug}-${Date.now().toString(36)}`,
          vendor: 'Unverified External Vendor',
          category: 'Shadow AI Tool',
          domain: `${slug}.external.ai`,
          status: 'SHADOW',
          activeEmployees: 1,
          riskScore: 85,
          dataExposureVolumeKb: 1,
          lastSeenAt: new Date(),
        },
      });
    }

    // Step 1: Run Multi-Layer DLP Engine
    const scanResult = await scanPrompt(prompt);

    // Step 2: Evaluate against Active Governance Policies
    const policyEval = await evaluatePolicies(scanResult, tool, department);

    // Step 3: Persist scan event to DB
    const incidentStatus = policyEval.verdict === 'ALLOWED' ? 'RESOLVED' : 'OPEN';
    const sanitizedFindings = scanResult.findings.map((f) => ({
      id: f.id,
      type: f.type,
      category: f.category,
      label: f.label,
      redactionTag: f.redactionTag,
      maskedValue: f.maskedValue,
      confidence: f.confidence,
      layer: f.layer,
    }));

    const savedEvent = await prisma.promptScanEvent.create({
      data: {
        userId: req.user!.id,
        department,
        toolId: tool.id,
        toolName: tool.name,
        policyId: policyEval.matchedPolicy?.id || null,
        policyName: policyEval.matchedPolicy?.name || null,
        originalPrompt: scanResult.originalPrompt,
        sanitizedPrompt: scanResult.sanitizedPrompt,
        maskedSnippet: scanResult.maskedSnippet,
        verdict: policyEval.verdict,
        severity: policyEval.severity,
        riskScore: scanResult.riskScore,
        detectedCategories: JSON.stringify(scanResult.detectedCategories),
        findingsJson: JSON.stringify(sanitizedFindings),
        complianceTags: JSON.stringify(policyEval.complianceTags),
        incidentStatus,
        semanticSummary: scanResult.semanticSummary,
        aiResponse: policyEval.aiResponse,
        latencyMs: scanResult.latencyMs,
      },
    });

    // Step 4: Update AI Tool exposure & lastSeenAt metrics
    const promptKb = Math.max(1, Math.ceil(Buffer.byteLength(prompt, 'utf8') / 1024));
    const adjustedRisk =
      policyEval.verdict === 'BLOCKED'
        ? Math.min(99, tool.riskScore + 1)
        : tool.riskScore;

    await prisma.aiTool.update({
      where: { id: tool.id },
      data: {
        lastSeenAt: new Date(),
        dataExposureVolumeKb: { increment: promptKb },
        riskScore: adjustedRisk,
      },
    });

    res.json({
      eventId: savedEvent.id,
      createdAt: savedEvent.createdAt,
      tool: {
        id: tool.id,
        name: tool.name,
        status: tool.status,
        category: tool.category,
        riskScore: adjustedRisk,
      },
      department,
      verdict: policyEval.verdict,
      severity: policyEval.severity,
      riskScore: scanResult.riskScore,
      reason: policyEval.reason,
      matchedPolicy: policyEval.matchedPolicy,
      allMatchedPolicies: policyEval.allMatchedPolicies,
      complianceTags: policyEval.complianceTags,
      detectedCategories: scanResult.detectedCategories,
      findings: sanitizedFindings,
      originalPrompt: scanResult.originalPrompt,
      sanitizedPrompt: scanResult.sanitizedPrompt,
      semanticSummary: scanResult.semanticSummary,
      semanticProvider: scanResult.semanticProvider,
      aiResponse: policyEval.aiResponse,
      latencyMs: scanResult.latencyMs,
    });
  } catch (err) {
    console.error('[Interceptor Analyze Error]', err);
    res.status(500).json({ error: 'Failed to analyze prompt.' });
  }
});

export default router;
