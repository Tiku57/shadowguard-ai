export type UserRole = 'ADMIN' | 'ANALYST' | 'EMPLOYEE';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  department: string;
}

export interface AiTool {
  id: string;
  name: string;
  slug: string;
  vendor: string;
  category: string;
  domain: string;
  status: 'APPROVED' | 'RESTRICTED' | 'SHADOW';
  activeEmployees: number;
  riskScore: number;
  dataExposureVolumeKb: number;
  lastSeenAt: string;
}

export interface TelemetrySyncLog {
  id: string;
  source: string;
  eventsIngested: number;
  newToolsDiscovered: number;
  summary: string;
  createdAt: string;
}

export interface GovernancePolicy {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  targetTools: string[];
  dataCategories: string[];
  departmentScope: string;
  action: 'BLOCK' | 'REDACT' | 'WARN' | 'ALLOW';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  complianceTag: 'GDPR' | 'SOC2' | 'HIPAA' | 'EU_AI_ACT';
  createdAt: string;
  updatedAt: string;
}

export interface DlpFindingItem {
  id: string;
  type: string;
  category: string;
  label: string;
  redactionTag: string;
  maskedValue: string;
  confidence: number;
  layer: 'REGEX' | 'ENTROPY' | 'HEURISTIC' | 'SEMANTIC';
}

export interface DemoPreset {
  id: string;
  title: string;
  badge: string;
  description: string;
  toolName: string;
  department: string;
  prompt: string;
}

export interface InterceptionResult {
  eventId: string;
  createdAt: string;
  tool: {
    id: string;
    name: string;
    status: 'APPROVED' | 'RESTRICTED' | 'SHADOW';
    category: string;
    riskScore: number;
  };
  department: string;
  verdict: 'BLOCKED' | 'REDACTED' | 'ALLOWED';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  riskScore: number;
  reason: string;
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
  detectedCategories: string[];
  findings: DlpFindingItem[];
  originalPrompt: string;
  sanitizedPrompt: string;
  semanticSummary: string;
  semanticProvider: 'GEMINI' | 'LOCAL_HEURISTIC';
  aiResponse: string | null;
  latencyMs: number;
}

export interface DashboardMetrics {
  kpis: {
    enterpriseRiskScore: number;
    totalPromptsMonitored: number;
    sensitiveLeaksPrevented: number;
    blockedCount: number;
    redactedCount: number;
    allowedCount: number;
    shadowAiToolsDetected: number;
    totalAiTools: number;
    safeAiAdoptionRate: number;
    openIncidents: number;
    activePolicies: number;
  };
  timeSeries30Days: Array<{
    date: string;
    label: string;
    allowed: number;
    redacted: number;
    blocked: number;
    total: number;
  }>;
  departmentRisk: Array<{
    department: string;
    avgRiskScore: number;
    totalScans: number;
    blocked: number;
    redacted: number;
    allowed: number;
    openIncidents: number;
  }>;
  categoryBreakdown: Array<{
    name: string;
    value: number;
  }>;
  complianceScorecards: Array<{
    id: string;
    name: string;
    fullName: string;
    score: number;
    status: 'COMPLIANT' | 'ATTENTION_NEEDED' | 'AT_RISK';
    totalDetected: number;
    mitigated: number;
    openViolations: number;
    activePolicies: number;
  }>;
  recentAlerts: Array<{
    id: string;
    department: string;
    toolName: string;
    verdict: 'BLOCKED' | 'REDACTED' | 'ALLOWED';
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    riskScore: number;
    maskedSnippet: string;
    incidentStatus: 'OPEN' | 'INVESTIGATING' | 'RESOLVED';
    detectedCategories: string[];
    createdAt: string;
  }>;
}

export interface AuditLogItem {
  id: string;
  department: string;
  actorLabel: string;
  actorRole: string;
  toolName: string;
  policyName: string | null;
  maskedSnippet: string;
  sanitizedPrompt: string;
  verdict: 'BLOCKED' | 'REDACTED' | 'ALLOWED';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  riskScore: number;
  detectedCategories: string[];
  findings: DlpFindingItem[];
  complianceTags: string[];
  incidentStatus: 'OPEN' | 'INVESTIGATING' | 'RESOLVED';
  semanticSummary: string | null;
  latencyMs: number;
  createdAt: string;
}
