import { Router, Response } from 'express';
import { prisma } from '../db/prisma';
import { authenticate, AuthenticatedRequest, requireRole } from '../middleware/auth';

const router = Router();

function safeParseArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

router.get(
  '/metrics',
  authenticate,
  requireRole('ADMIN', 'ANALYST'),
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const [events, tools, policies] = await Promise.all([
        prisma.promptScanEvent.findMany({
          orderBy: { createdAt: 'desc' },
        }),
        prisma.aiTool.findMany({
          orderBy: { riskScore: 'desc' },
        }),
        prisma.governancePolicy.findMany(),
      ]);

      const totalPromptsMonitored = events.length;
      const blockedCount = events.filter((e) => e.verdict === 'BLOCKED').length;
      const redactedCount = events.filter((e) => e.verdict === 'REDACTED').length;
      const allowedCount = events.filter((e) => e.verdict === 'ALLOWED').length;
      const sensitiveLeaksPrevented = blockedCount + redactedCount;
      const shadowAiToolsDetected = tools.filter((t) => t.status === 'SHADOW').length;
      const openIncidents = events.filter(
        (e) => e.verdict !== 'ALLOWED' && e.incidentStatus !== 'RESOLVED'
      ).length;

      // Safe AI Adoption Rate: percentage of prompts safely completed (Allowed + Redacted safely)
      const safeAiAdoptionRate =
        totalPromptsMonitored > 0
          ? Math.round(((allowedCount + redactedCount) / totalPromptsMonitored) * 100)
          : 100;

      // Enterprise Risk Score (0-100): combines shadow tool prevalence, open incident ratio, and avg risk
      const avgEventRisk =
        totalPromptsMonitored > 0
          ? events.reduce((acc, e) => acc + e.riskScore, 0) / totalPromptsMonitored
          : 15;
      const shadowRatio = tools.length > 0 ? shadowAiToolsDetected / tools.length : 0;
      const openRatio = totalPromptsMonitored > 0 ? openIncidents / totalPromptsMonitored : 0;
      const enterpriseRiskScore = Math.max(
        10,
        Math.min(96, Math.round(avgEventRisk * 0.55 + shadowRatio * 35 + openRatio * 30))
      );

      // 30-day time series
      const today = new Date();
      const seriesMap = new Map<
        string,
        { date: string; label: string; allowed: number; redacted: number; blocked: number; total: number }
      >();

      for (let i = 29; i >= 0; i--) {
        const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        seriesMap.set(key, { date: key, label, allowed: 0, redacted: 0, blocked: 0, total: 0 });
      }

      for (const e of events) {
        const key = e.createdAt.toISOString().slice(0, 10);
        const bucket = seriesMap.get(key);
        if (bucket) {
          bucket.total++;
          if (e.verdict === 'BLOCKED') bucket.blocked++;
          else if (e.verdict === 'REDACTED') bucket.redacted++;
          else bucket.allowed++;
        }
      }

      const timeSeries30Days = Array.from(seriesMap.values());

      // Department Risk Breakdown
      const standardDepts = ['Engineering', 'Finance', 'Marketing', 'HR', 'Sales'];
      const deptMap = new Map<
        string,
        {
          department: string;
          totalScans: number;
          blocked: number;
          redacted: number;
          allowed: number;
          openIncidents: number;
          riskSum: number;
        }
      >();

      for (const d of standardDepts) {
        deptMap.set(d, {
          department: d,
          totalScans: 0,
          blocked: 0,
          redacted: 0,
          allowed: 0,
          openIncidents: 0,
          riskSum: 0,
        });
      }

      for (const e of events) {
        const deptName = standardDepts.includes(e.department) ? e.department : 'Engineering';
        const entry = deptMap.get(deptName)!;
        entry.totalScans++;
        entry.riskSum += e.riskScore;
        if (e.verdict === 'BLOCKED') entry.blocked++;
        else if (e.verdict === 'REDACTED') entry.redacted++;
        else entry.allowed++;
        if (e.verdict !== 'ALLOWED' && e.incidentStatus !== 'RESOLVED') {
          entry.openIncidents++;
        }
      }

      const departmentRisk = Array.from(deptMap.values()).map((d) => ({
        department: d.department,
        avgRiskScore: d.totalScans > 0 ? Math.round(d.riskSum / d.totalScans) : 0,
        totalScans: d.totalScans,
        blocked: d.blocked,
        redacted: d.redacted,
        allowed: d.allowed,
        openIncidents: d.openIncidents,
      }));

      // Top Detected Sensitive Data Categories
      const categoryLabels: Record<string, string> = {
        API_KEY: 'API Secrets',
        PII: 'PII Data',
        SOURCE_CODE: 'Source Code',
        FINANCIAL: 'Financial Data',
        IP_CONFIDENTIAL: 'Confidential IP',
        HIGH_ENTROPY: 'High-Entropy Tokens',
      };
      const catCounts = new Map<string, number>();
      for (const e of events) {
        const cats = safeParseArray(e.detectedCategories);
        for (const c of cats) {
          const label = categoryLabels[c] || c;
          catCounts.set(label, (catCounts.get(label) || 0) + 1);
        }
      }
      const categoryBreakdown = Array.from(catCounts.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);

      // Compliance Readiness Panel (GDPR, SOC 2, HIPAA, EU AI Act)
      const frameworkConfigs = [
        {
          id: 'GDPR',
          name: 'GDPR',
          fullName: 'EU General Data Protection Regulation',
          tag: 'GDPR',
          targetCategories: ['PII'],
        },
        {
          id: 'SOC2',
          name: 'SOC 2',
          fullName: 'AICPA Trust Services Criteria (Security & Confidentiality)',
          tag: 'SOC2',
          targetCategories: ['API_KEY', 'SOURCE_CODE', 'HIGH_ENTROPY'],
        },
        {
          id: 'HIPAA',
          name: 'HIPAA',
          fullName: 'Health Insurance Portability & Accountability Act',
          tag: 'HIPAA',
          targetCategories: ['PII'],
        },
        {
          id: 'EU_AI_ACT',
          name: 'EU AI Act',
          fullName: 'European Union Artificial Intelligence Act (Risk Governance)',
          tag: 'EU_AI_ACT',
          targetCategories: ['FINANCIAL', 'IP_CONFIDENTIAL'],
        },
      ];

      const complianceScorecards = frameworkConfigs.map((fw) => {
        const relatedEvents = events.filter((e) => {
          const tags = safeParseArray(e.complianceTags);
          const cats = safeParseArray(e.detectedCategories);
          return tags.includes(fw.tag) || cats.some((c) => fw.targetCategories.includes(c));
        });
        const mitigated = relatedEvents.filter(
          (e) => e.verdict === 'BLOCKED' || e.verdict === 'REDACTED'
        ).length;
        const unresolved = relatedEvents.filter(
          (e) => e.verdict !== 'ALLOWED' && e.incidentStatus !== 'RESOLVED'
        ).length;
        const activePolicyCount = policies.filter(
          (p) => p.enabled && p.complianceTag === fw.tag
        ).length;

        const baseScore = 94;
        const penalty = Math.min(34, unresolved * 3);
        const policyBonus = activePolicyCount > 0 ? 4 : -12;
        const score = Math.max(45, Math.min(99, baseScore - penalty + policyBonus));

        const status = score >= 85 ? 'COMPLIANT' : score >= 70 ? 'ATTENTION_NEEDED' : 'AT_RISK';

        return {
          id: fw.id,
          name: fw.name,
          fullName: fw.fullName,
          score,
          status,
          totalDetected: relatedEvents.length,
          mitigated,
          openViolations: unresolved,
          activePolicies: activePolicyCount,
        };
      });

      const recentAlerts = events
        .filter((e) => e.verdict !== 'ALLOWED')
        .slice(0, 6)
        .map((e) => ({
          id: e.id,
          department: e.department,
          toolName: e.toolName,
          verdict: e.verdict,
          severity: e.severity,
          riskScore: e.riskScore,
          maskedSnippet: e.maskedSnippet,
          incidentStatus: e.incidentStatus,
          detectedCategories: safeParseArray(e.detectedCategories),
          createdAt: e.createdAt,
        }));

      res.json({
        kpis: {
          enterpriseRiskScore,
          totalPromptsMonitored,
          sensitiveLeaksPrevented,
          blockedCount,
          redactedCount,
          allowedCount,
          shadowAiToolsDetected,
          totalAiTools: tools.length,
          safeAiAdoptionRate,
          openIncidents,
          activePolicies: policies.filter((p) => p.enabled).length,
        },
        timeSeries30Days,
        departmentRisk,
        categoryBreakdown,
        complianceScorecards,
        recentAlerts,
      });
    } catch (err) {
      console.error('[Dashboard Metrics Error]', err);
      res.status(500).json({ error: 'Failed to load dashboard metrics.' });
    }
  }
);

export default router;
