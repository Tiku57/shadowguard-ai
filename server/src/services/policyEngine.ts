import { AiTool, GovernancePolicy } from '@prisma/client';
import { prisma } from '../db/prisma';
import { DlpScanResult } from './dlpEngine';

// ShadowGuard AI — Real-Time Policy Evaluation Engine (Entry ID: SA-FYVGX)

export interface PolicyEvaluationResult {
  verdict: 'BLOCKED' | 'REDACTED' | 'ALLOWED';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  matchedPolicy: {
    id: string;
    name: string;
    action: string;
    severity: string;
    complianceTag: string;
    description: string;
  } | null;
  allMatchedPolicies: Array<{
    id: string;
    name: string;
    action: string;
    severity: string;
    complianceTag: string;
  }>;
  complianceTags: string[];
  reason: string;
  aiResponse: string | null;
}

const ACTION_PRIORITY: Record<string, number> = {
  BLOCK: 4,
  REDACT: 3,
  WARN: 2,
  ALLOW: 1,
};

const SEVERITY_PRIORITY: Record<string, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

function safeParseArray(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function matchesTargetTool(targetTools: string[], tool: AiTool): boolean {
  if (targetTools.includes('ALL')) return true;
  if (targetTools.includes('ALL_UNAUTHORIZED') && tool.status !== 'APPROVED') return true;
  return targetTools.some((t) => t.toLowerCase() === tool.name.toLowerCase());
}

function generateSimulatedSafeResponse(toolName: string, verdict: 'REDACTED' | 'ALLOWED', sanitizedPrompt: string): string {
  const preview = sanitizedPrompt.slice(0, 120).replace(/\s+/g, ' ').trim();
  if (verdict === 'REDACTED') {
    return [
      `[${toolName} via ShadowGuard Safe Gateway]`,
      `Your prompt was automatically sanitized before transmission — all detected sensitive entities were replaced with neutral placeholders.`,
      ``,
      `Safe Assistant Summary:`,
      `• Processed sanitized request: "${preview}${sanitizedPrompt.length > 120 ? '...' : ''}"`,
      `• Recommended Action: Review the redacted placeholders and apply enterprise templates without re-introducing raw credentials or PII.`,
      `• Zero confidential tokens left the corporate perimeter.`,
    ].join('\n');
  }

  return [
    `[${toolName} via ShadowGuard Safe Gateway]`,
    `Compliance check passed with zero policy violations. Response generated safely:`,
    ``,
    `1. Strategic Positioning: Lead with measurable risk reduction and zero-friction employee productivity rather than blanket tool bans.`,
    `2. Core Messaging Pillars: Real-Time Visibility, Automatic Data Redaction, and Continuous Audit Readiness (SOC 2, GDPR, EU AI Act).`,
    `3. Launch Deliverable: Pair an interactive product walkthrough with executive ROI benchmarks to accelerate enterprise adoption.`,
  ].join('\n');
}

export async function evaluatePolicies(
  scan: DlpScanResult,
  tool: AiTool,
  department: string
): Promise<PolicyEvaluationResult> {
  const activePolicies: GovernancePolicy[] = await prisma.governancePolicy.findMany({
    where: { enabled: true },
    orderBy: { createdAt: 'asc' },
  });

  const matched: GovernancePolicy[] = [];

  for (const policy of activePolicies) {
    const targetTools = safeParseArray(policy.targetTools);
    const dataCategories = safeParseArray(policy.dataCategories);

    const toolHit = matchesTargetTool(targetTools, tool);
    const deptHit =
      policy.departmentScope === 'ALL' ||
      policy.departmentScope.toLowerCase() === department.toLowerCase();
    const categoryHit =
      dataCategories.includes('ALL') ||
      scan.detectedCategories.some((c) => dataCategories.includes(c));

    if (toolHit && deptHit && categoryHit) {
      matched.push(policy);
    }
  }

  // Sort matched policies by strictest action first, then highest severity
  matched.sort((a, b) => {
    const actionDiff = (ACTION_PRIORITY[b.action] || 0) - (ACTION_PRIORITY[a.action] || 0);
    if (actionDiff !== 0) return actionDiff;
    return (SEVERITY_PRIORITY[b.severity] || 0) - (SEVERITY_PRIORITY[a.severity] || 0);
  });

  const complianceTags = Array.from(
    new Set(
      matched
        .map((p) => p.complianceTag)
        .filter(Boolean)
        .concat(
          scan.detectedCategories.includes('PII') ? ['GDPR'] : [],
          scan.detectedCategories.includes('API_KEY') ? ['SOC2'] : []
        )
    )
  );

  if (matched.length === 0) {
    const isClean = scan.findings.length === 0;
    const verdict: 'ALLOWED' | 'REDACTED' = 'ALLOWED';
    return {
      verdict,
      severity: isClean ? 'LOW' : scan.severity,
      matchedPolicy: null,
      allMatchedPolicies: [],
      complianceTags: isClean ? [] : complianceTags,
      reason: isClean
        ? `Approved: Zero sensitive entities detected for ${tool.name} (${tool.status}).`
        : `Allowed under current policy posture: ${tool.name} is ${tool.status} with no active blocking or redaction policy for [${scan.detectedCategories.join(
            ', '
          )}].`,
      aiResponse: generateSimulatedSafeResponse(tool.name, verdict, scan.sanitizedPrompt),
    };
  }

  const winning = matched[0];
  let verdict: 'BLOCKED' | 'REDACTED' | 'ALLOWED' = 'ALLOWED';

  if (winning.action === 'BLOCK') {
    verdict = 'BLOCKED';
  } else if (winning.action === 'REDACT' || (winning.action === 'WARN' && scan.findings.length > 0)) {
    verdict = 'REDACTED';
  } else {
    verdict = 'ALLOWED';
  }

  const finalSeverity =
    (SEVERITY_PRIORITY[winning.severity] || 1) >= (SEVERITY_PRIORITY[scan.severity] || 1)
      ? (winning.severity as 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW')
      : scan.severity;

  const reason =
    verdict === 'BLOCKED'
      ? `Blocked by "${winning.name}" (${winning.complianceTag}): Prevented ${scan.detectedCategories.join(
          ', '
        )} from reaching ${tool.status} tool ${tool.name}.`
      : verdict === 'REDACTED'
      ? `Redacted & Allowed by "${winning.name}" (${winning.complianceTag}): Masked ${scan.findings.length} sensitive item(s) before forwarding to ${tool.name}.`
      : `Allowed by "${winning.name}" on ${tool.name}.`;

  return {
    verdict,
    severity: finalSeverity,
    matchedPolicy: {
      id: winning.id,
      name: winning.name,
      action: winning.action,
      severity: winning.severity,
      complianceTag: winning.complianceTag,
      description: winning.description,
    },
    allMatchedPolicies: matched.map((p) => ({
      id: p.id,
      name: p.name,
      action: p.action,
      severity: p.severity,
      complianceTag: p.complianceTag,
    })),
    complianceTags,
    reason,
    aiResponse:
      verdict === 'BLOCKED'
        ? null
        : generateSimulatedSafeResponse(tool.name, verdict, scan.sanitizedPrompt),
  };
}
