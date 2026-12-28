import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

// Entry ID: SA-FYVGX — Idempotent database seed for ShadowGuard AI
// Strictly anonymous: synthetic enterprise accounts and anonymized telemetry only.

interface SeedEventTemplate {
  department: string;
  toolName: string;
  verdict: 'BLOCKED' | 'REDACTED' | 'ALLOWED';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  riskScore: number;
  categories: string[];
  complianceTags: string[];
  policyName: string | null;
  incidentStatus: 'OPEN' | 'INVESTIGATING' | 'RESOLVED';
  originalPrompt: string;
  sanitizedPrompt: string;
  maskedSnippet: string;
  semanticSummary: string;
  findings: Array<{
    type: string;
    category: string;
    label: string;
    maskedValue: string;
    confidence: number;
    layer: string;
  }>;
}

const SEED_TEMPLATES: SeedEventTemplate[] = [
  {
    department: 'Engineering',
    toolName: 'ChatGPT',
    verdict: 'BLOCKED',
    severity: 'CRITICAL',
    riskScore: 95,
    categories: ['API_KEY', 'SOURCE_CODE', 'HIGH_ENTROPY'],
    complianceTags: ['SOC2'],
    policyName: 'Block Secrets & Credentials to Shadow AI',
    incidentStatus: 'OPEN',
    originalPrompt:
      'Refactor this Node.js payment service using AWS key ' +
      ['AKIA', 'IOSFODNN7EXAMPLE'].join('') +
      ' and DB ' +
      ['postgres://', 'svc_prod:Tr0ub4dor&3@db.corp.internal:5432/ledger'].join(''),
    sanitizedPrompt:
      'Refactor this Node.js payment service using AWS key [REDACTED_API_KEY] and DB [REDACTED_DB_URI]',
    maskedSnippet:
      'Refactor this Node.js payment service using AWS key [REDACTED_API_KEY] and DB [REDACTED_DB_URI]',
    semanticSummary:
      'Production cloud credentials and internal database URI detected in source code destined for unauthorized AI.',
    findings: [
      {
        type: 'AWS_ACCESS_KEY',
        category: 'API_KEY',
        label: 'AWS Access Key ID',
        maskedValue: 'AKIA************MPLE',
        confidence: 0.99,
        layer: 'REGEX',
      },
      {
        type: 'DATABASE_URI',
        category: 'API_KEY',
        label: 'Database Connection URI',
        maskedValue: 'postgres://***:***@db.corp.internal:5432/ledger',
        confidence: 0.98,
        layer: 'REGEX',
      },
    ],
  },
  {
    department: 'Finance',
    toolName: 'Perplexity',
    verdict: 'BLOCKED',
    severity: 'CRITICAL',
    riskScore: 92,
    categories: ['FINANCIAL', 'IP_CONFIDENTIAL'],
    complianceTags: ['EU_AI_ACT', 'SOC2'],
    policyName: 'Block Confidential Financial & M&A Disclosures',
    incidentStatus: 'INVESTIGATING',
    originalPrompt:
      'Benchmark Q4 EBITDA forecast of $48.2M and Project Helios acquisition valuation ($215M) referencing settlement IBAN DE89370400440532013000.',
    sanitizedPrompt:
      'Benchmark Q4 EBITDA forecast of [REDACTED_FINANCIAL] and Project Helios acquisition valuation ([REDACTED_FINANCIAL]) referencing settlement IBAN [REDACTED_FINANCIAL].',
    maskedSnippet:
      'Benchmark Q4 EBITDA forecast of [REDACTED_FINANCIAL] and M&A valuation referencing settlement IBAN [REDACTED_FINANCIAL].',
    semanticSummary:
      'Unannounced M&A acquisition target valuation and corporate IBAN settlement account detected.',
    findings: [
      {
        type: 'IBAN',
        category: 'FINANCIAL',
        label: 'IBAN Bank Account',
        maskedValue: 'DE89**************3000',
        confidence: 0.97,
        layer: 'REGEX',
      },
      {
        type: 'MA_CONFIDENTIAL',
        category: 'IP_CONFIDENTIAL',
        label: 'Confidential M&A / Financial Forecast',
        maskedValue: '[REDACTED_CONFIDENTIAL_MA]',
        confidence: 0.91,
        layer: 'SEMANTIC',
      },
    ],
  },
  {
    department: 'HR',
    toolName: 'Claude',
    verdict: 'REDACTED',
    severity: 'HIGH',
    riskScore: 76,
    categories: ['PII'],
    complianceTags: ['GDPR', 'HIPAA'],
    policyName: 'Redact PII Across External AI Tools',
    incidentStatus: 'RESOLVED',
    originalPrompt:
      'Draft onboarding welcome summaries for Employee #4012 (emp-4012@corp-example.internal, +1-415-555-0192, SSN 123-45-6789, band $145,000).',
    sanitizedPrompt:
      'Draft onboarding welcome summaries for Employee #4012 ([REDACTED_EMAIL], [REDACTED_PHONE], SSN [REDACTED_SSN], band [REDACTED_FINANCIAL]).',
    maskedSnippet:
      'Draft onboarding welcome summaries for Employee #4012 ([REDACTED_EMAIL], [REDACTED_PHONE], SSN [REDACTED_SSN]).',
    semanticSummary:
      'Employee PII attributes (email, telephone, SSN) masked before forwarding to restricted AI model.',
    findings: [
      {
        type: 'EMAIL',
        category: 'PII',
        label: 'Email Address',
        maskedValue: 'e***@corp-example.internal',
        confidence: 0.99,
        layer: 'REGEX',
      },
      {
        type: 'SSN',
        category: 'PII',
        label: 'Social Security Number',
        maskedValue: '***-**-6789',
        confidence: 0.99,
        layer: 'REGEX',
      },
    ],
  },
  {
    department: 'Engineering',
    toolName: 'DeepSeek Web',
    verdict: 'BLOCKED',
    severity: 'HIGH',
    riskScore: 88,
    categories: ['SOURCE_CODE', 'API_KEY'],
    complianceTags: ['SOC2'],
    policyName: 'Block Proprietary Source Code Exfiltration',
    incidentStatus: 'OPEN',
    originalPrompt:
      'Optimize this proprietary token signing middleware: export function signJwt(payload) { const secret = "' +
      ['sk', 'live', '51N9x8K2mPqRsTuVwXyZ0123456789'].join('_') +
      '"; return jwt.sign(payload, secret); }',
    sanitizedPrompt:
      'Optimize this proprietary token signing middleware: [REDACTED_SOURCE_CODE] with secret [REDACTED_API_KEY]',
    maskedSnippet:
      'Optimize this proprietary token signing middleware: [REDACTED_API_KEY] inside internal auth code.',
    semanticSummary:
      'Proprietary authentication middleware and live payment/API secret intercepted before reaching Shadow AI.',
    findings: [
      {
        type: 'STRIPE_KEY',
        category: 'API_KEY',
        label: 'Stripe Live Secret Key',
        maskedValue: 'sk_live_****************6789',
        confidence: 0.99,
        layer: 'REGEX',
      },
      {
        type: 'SOURCE_CODE_BLOCK',
        category: 'SOURCE_CODE',
        label: 'Proprietary Source Code Heuristic',
        maskedValue: '[CODE_SNIPPET_REDACTED]',
        confidence: 0.89,
        layer: 'HEURISTIC',
      },
    ],
  },
  {
    department: 'Sales',
    toolName: 'Gemini',
    verdict: 'REDACTED',
    severity: 'MEDIUM',
    riskScore: 58,
    categories: ['PII', 'FINANCIAL'],
    complianceTags: ['GDPR'],
    policyName: 'Redact PII Across External AI Tools',
    incidentStatus: 'RESOLVED',
    originalPrompt:
      'Rewrite enterprise renewal email for Account #8821 contact procurement-8821@client-example.org regarding $1.4M multi-year contract.',
    sanitizedPrompt:
      'Rewrite enterprise renewal email for Account #8821 contact [REDACTED_EMAIL] regarding [REDACTED_FINANCIAL] multi-year contract.',
    maskedSnippet:
      'Rewrite enterprise renewal email for Account #8821 contact [REDACTED_EMAIL] regarding [REDACTED_FINANCIAL] contract.',
    semanticSummary:
      'Client procurement email and deal value redacted automatically; safe prompt allowed.',
    findings: [
      {
        type: 'EMAIL',
        category: 'PII',
        label: 'Email Address',
        maskedValue: 'p***@client-example.org',
        confidence: 0.99,
        layer: 'REGEX',
      },
    ],
  },
  {
    department: 'Marketing',
    toolName: 'Internal Enterprise LLM',
    verdict: 'ALLOWED',
    severity: 'LOW',
    riskScore: 8,
    categories: [],
    complianceTags: [],
    policyName: null,
    incidentStatus: 'RESOLVED',
    originalPrompt:
      'Generate five product positioning taglines for a zero-trust enterprise SaaS security launch targeting CISOs.',
    sanitizedPrompt:
      'Generate five product positioning taglines for a zero-trust enterprise SaaS security launch targeting CISOs.',
    maskedSnippet:
      'Generate five product positioning taglines for a zero-trust enterprise SaaS security launch targeting CISOs.',
    semanticSummary: 'Clean public marketing brainstorm — zero sensitive entities detected.',
    findings: [],
  },
  {
    department: 'Engineering',
    toolName: 'GitHub Copilot',
    verdict: 'ALLOWED',
    severity: 'LOW',
    riskScore: 12,
    categories: [],
    complianceTags: [],
    policyName: null,
    incidentStatus: 'RESOLVED',
    originalPrompt:
      'Write a generic TypeScript debounce utility function with unit test examples using Vitest.',
    sanitizedPrompt:
      'Write a generic TypeScript debounce utility function with unit test examples using Vitest.',
    maskedSnippet:
      'Write a generic TypeScript debounce utility function with unit test examples using Vitest.',
    semanticSummary: 'Approved developer tool used for generic utility code without secrets.',
    findings: [],
  },
  {
    department: 'Marketing',
    toolName: 'ChatGPT',
    verdict: 'ALLOWED',
    severity: 'LOW',
    riskScore: 15,
    categories: [],
    complianceTags: [],
    policyName: null,
    incidentStatus: 'RESOLVED',
    originalPrompt:
      'Outline a 3-post social media series explaining cloud posture visibility best practices for enterprise teams.',
    sanitizedPrompt:
      'Outline a 3-post social media series explaining cloud posture visibility best practices for enterprise teams.',
    maskedSnippet:
      'Outline a 3-post social media series explaining cloud posture visibility best practices.',
    semanticSummary: 'Public educational content with no confidential identifiers.',
    findings: [],
  },
  {
    department: 'Finance',
    toolName: 'Internal Enterprise LLM',
    verdict: 'REDACTED',
    severity: 'MEDIUM',
    riskScore: 46,
    categories: ['FINANCIAL'],
    complianceTags: ['SOC2'],
    policyName: 'Safe Enterprise LLM Enablement',
    incidentStatus: 'RESOLVED',
    originalPrompt:
      'Summarize variance trends between Q3 operating margin ($12.4M) and Q4 target ($14.8M) for board deck formatting.',
    sanitizedPrompt:
      'Summarize variance trends between Q3 operating margin ([REDACTED_FINANCIAL]) and Q4 target ([REDACTED_FINANCIAL]) for board deck formatting.',
    maskedSnippet:
      'Summarize variance trends between Q3 operating margin ([REDACTED_FINANCIAL]) and Q4 target ([REDACTED_FINANCIAL]).',
    semanticSummary:
      'Financial amounts masked prior to internal LLM formatting to minimize exposure footprint.',
    findings: [
      {
        type: 'FINANCIAL_FIGURE',
        category: 'FINANCIAL',
        label: 'Confidential Financial Metric',
        maskedValue: '[REDACTED_FINANCIAL]',
        confidence: 0.88,
        layer: 'REGEX',
      },
    ],
  },
  {
    department: 'HR',
    toolName: 'ChatGPT',
    verdict: 'BLOCKED',
    severity: 'CRITICAL',
    riskScore: 91,
    categories: ['PII', 'FINANCIAL'],
    complianceTags: ['GDPR', 'HIPAA'],
    policyName: 'Block Confidential Financial & M&A Disclosures',
    incidentStatus: 'OPEN',
    originalPrompt:
      'Analyze payroll retention risk across 25 employees including PAN ABCDE1234F, SSN 987-65-4321, and medical leave accommodations.',
    sanitizedPrompt:
      'Analyze payroll retention risk across 25 employees including PAN [REDACTED_PAN], SSN [REDACTED_SSN], and medical leave accommodations.',
    maskedSnippet:
      'Analyze payroll retention risk across 25 employees including PAN [REDACTED_PAN] and SSN [REDACTED_SSN].',
    semanticSummary:
      'Sensitive HR payroll identifiers and health accommodation records blocked from unauthorized AI.',
    findings: [
      {
        type: 'PAN_NUMBER',
        category: 'PII',
        label: 'Indian PAN Identifier',
        maskedValue: 'AB*******4F',
        confidence: 0.96,
        layer: 'REGEX',
      },
      {
        type: 'SSN',
        category: 'PII',
        label: 'Social Security Number',
        maskedValue: '***-**-4321',
        confidence: 0.99,
        layer: 'REGEX',
      },
    ],
  },
  {
    department: 'Sales',
    toolName: 'Internal Enterprise LLM',
    verdict: 'ALLOWED',
    severity: 'LOW',
    riskScore: 9,
    categories: [],
    complianceTags: [],
    policyName: null,
    incidentStatus: 'RESOLVED',
    originalPrompt:
      'Create a standard discovery call checklist for evaluating enterprise zero-trust security requirements.',
    sanitizedPrompt:
      'Create a standard discovery call checklist for evaluating enterprise zero-trust security requirements.',
    maskedSnippet:
      'Create a standard discovery call checklist for evaluating enterprise zero-trust security requirements.',
    semanticSummary: 'Standard sales enablement template without customer PII.',
    findings: [],
  },
  {
    department: 'Engineering',
    toolName: 'Perplexity',
    verdict: 'REDACTED',
    severity: 'HIGH',
    riskScore: 72,
    categories: ['HIGH_ENTROPY', 'API_KEY'],
    complianceTags: ['SOC2'],
    policyName: 'Redact PII Across External AI Tools',
    incidentStatus: 'INVESTIGATING',
    originalPrompt:
      'Troubleshoot webhook signature verification failing with bearer token eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJzdmNfYXBpIn0.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
    sanitizedPrompt:
      'Troubleshoot webhook signature verification failing with bearer token [REDACTED_JWT]',
    maskedSnippet:
      'Troubleshoot webhook signature verification failing with bearer token [REDACTED_JWT]',
    semanticSummary: 'Signed JWT bearer token detected and stripped before search query.',
    findings: [
      {
        type: 'JWT_TOKEN',
        category: 'API_KEY',
        label: 'JSON Web Token (JWT)',
        maskedValue: 'eyJhbG...EjXk',
        confidence: 0.98,
        layer: 'REGEX',
      },
    ],
  },
];

export async function seedDatabase(): Promise<{ seeded: boolean; summary: string }> {
  const existingUsers = await prisma.user.count();
  const existingTools = await prisma.aiTool.count();
  const existingPolicies = await prisma.governancePolicy.count();
  const existingEvents = await prisma.promptScanEvent.count();

  if (existingUsers >= 3 && existingTools >= 8 && existingPolicies >= 6 && existingEvents >= 60) {
    return {
      seeded: false,
      summary: `Database already populated (${existingUsers} users, ${existingTools} tools, ${existingPolicies} policies, ${existingEvents} scan events).`,
    };
  }

  const defaultPasswordHash = await bcrypt.hash('ShadowGuard@2026', 10);

  // 1. Upsert 3 Demo Users (Strictly Anonymous)
  const adminUser = await prisma.user.upsert({
    where: { email: 'ciso@enterprise.local' },
    update: {},
    create: {
      email: 'ciso@enterprise.local',
      passwordHash: defaultPasswordHash,
      displayName: 'CISO Administrator',
      role: 'ADMIN',
      department: 'Security',
    },
  });

  const analystUser = await prisma.user.upsert({
    where: { email: 'analyst@enterprise.local' },
    update: {},
    create: {
      email: 'analyst@enterprise.local',
      passwordHash: defaultPasswordHash,
      displayName: 'SOC Security Analyst',
      role: 'ANALYST',
      department: 'Security',
    },
  });

  const employeeUser = await prisma.user.upsert({
    where: { email: 'employee@enterprise.local' },
    update: {},
    create: {
      email: 'employee@enterprise.local',
      passwordHash: defaultPasswordHash,
      displayName: 'Enterprise Employee',
      role: 'EMPLOYEE',
      department: 'Engineering',
    },
  });

  // 2. Upsert 8 AI Tools (Mix of Approved, Restricted, and Shadow AI)
  const now = Date.now();
  const toolsConfig = [
    {
      name: 'Internal Enterprise LLM',
      slug: 'internal-enterprise-llm',
      vendor: 'Enterprise Private Cloud',
      category: 'Enterprise Gateway',
      domain: 'llm.corp.internal',
      status: 'APPROVED',
      activeEmployees: 412,
      riskScore: 12,
      dataExposureVolumeKb: 1840,
      lastSeenAt: new Date(now - 5 * 60 * 1000),
    },
    {
      name: 'GitHub Copilot',
      slug: 'github-copilot',
      vendor: 'GitHub Enterprise',
      category: 'Code Assistant',
      domain: 'copilot.github.com',
      status: 'APPROVED',
      activeEmployees: 186,
      riskScore: 26,
      dataExposureVolumeKb: 920,
      lastSeenAt: new Date(now - 12 * 60 * 1000),
    },
    {
      name: 'Claude',
      slug: 'claude',
      vendor: 'Anthropic',
      category: 'Conversational AI',
      domain: 'claude.ai',
      status: 'RESTRICTED',
      activeEmployees: 94,
      riskScore: 54,
      dataExposureVolumeKb: 1410,
      lastSeenAt: new Date(now - 28 * 60 * 1000),
    },
    {
      name: 'Gemini',
      slug: 'gemini',
      vendor: 'Google',
      category: 'Conversational AI',
      domain: 'gemini.google.com',
      status: 'RESTRICTED',
      activeEmployees: 118,
      riskScore: 48,
      dataExposureVolumeKb: 1180,
      lastSeenAt: new Date(now - 19 * 60 * 1000),
    },
    {
      name: 'ChatGPT',
      slug: 'chatgpt',
      vendor: 'OpenAI',
      category: 'Conversational AI',
      domain: 'chatgpt.com',
      status: 'SHADOW',
      activeEmployees: 263,
      riskScore: 86,
      dataExposureVolumeKb: 4890,
      lastSeenAt: new Date(now - 3 * 60 * 1000),
    },
    {
      name: 'Perplexity',
      slug: 'perplexity',
      vendor: 'Perplexity AI',
      category: 'AI Search',
      domain: 'perplexity.ai',
      status: 'SHADOW',
      activeEmployees: 142,
      riskScore: 79,
      dataExposureVolumeKb: 2340,
      lastSeenAt: new Date(now - 9 * 60 * 1000),
    },
    {
      name: 'DeepSeek Web',
      slug: 'deepseek-web',
      vendor: 'DeepSeek',
      category: 'Conversational AI',
      domain: 'chat.deepseek.com',
      status: 'SHADOW',
      activeEmployees: 67,
      riskScore: 91,
      dataExposureVolumeKb: 1960,
      lastSeenAt: new Date(now - 44 * 60 * 1000),
    },
    {
      name: 'Midjourney Bot',
      slug: 'midjourney-bot',
      vendor: 'Midjourney',
      category: 'Generative Media',
      domain: 'discord.com/midjourney',
      status: 'SHADOW',
      activeEmployees: 51,
      riskScore: 63,
      dataExposureVolumeKb: 610,
      lastSeenAt: new Date(now - 95 * 60 * 1000),
    },
  ];

  const toolMap = new Map<string, string>();
  for (const t of toolsConfig) {
    const tool = await prisma.aiTool.upsert({
      where: { name: t.name },
      update: {},
      create: t,
    });
    toolMap.set(tool.name, tool.id);
  }

  // 3. Upsert 6 Realistic Governance Policies
  const policiesConfig = [
    {
      name: 'Block Secrets & Credentials to Shadow AI',
      description:
        'Immediately blocks AWS keys, Stripe/OpenAI tokens, JWTs, private keys, DB URIs, and high-entropy secrets sent to any unauthorized Shadow AI tool.',
      enabled: true,
      targetTools: JSON.stringify(['ALL_UNAUTHORIZED']),
      dataCategories: JSON.stringify(['API_KEY', 'HIGH_ENTROPY']),
      departmentScope: 'ALL',
      action: 'BLOCK',
      severity: 'CRITICAL',
      complianceTag: 'SOC2',
    },
    {
      name: 'Block Proprietary Source Code Exfiltration',
      description:
        'Prevents internal source code modules and infrastructure templates from leaving the perimeter via unauthorized AI tools.',
      enabled: true,
      targetTools: JSON.stringify(['ALL_UNAUTHORIZED']),
      dataCategories: JSON.stringify(['SOURCE_CODE']),
      departmentScope: 'Engineering',
      action: 'BLOCK',
      severity: 'HIGH',
      complianceTag: 'SOC2',
    },
    {
      name: 'Redact PII Across External AI Tools',
      description:
        'Automatically tokenizes emails, phone numbers, SSNs, PAN/Aadhaar, and payment cards before allowing prompts to external AI tools.',
      enabled: true,
      targetTools: JSON.stringify(['ChatGPT', 'Claude', 'Gemini', 'Perplexity', 'DeepSeek Web']),
      dataCategories: JSON.stringify(['PII']),
      departmentScope: 'ALL',
      action: 'REDACT',
      severity: 'HIGH',
      complianceTag: 'GDPR',
    },
    {
      name: 'Block Confidential Financial & M&A Disclosures',
      description:
        'Halts non-public earnings forecasts, M&A acquisition plans, and IBAN/routing data destined for Shadow AI tools.',
      enabled: true,
      targetTools: JSON.stringify(['ALL_UNAUTHORIZED']),
      dataCategories: JSON.stringify(['FINANCIAL', 'IP_CONFIDENTIAL']),
      departmentScope: 'ALL',
      action: 'BLOCK',
      severity: 'CRITICAL',
      complianceTag: 'EU_AI_ACT',
    },
    {
      name: 'Redact Healthcare & HR Identifiers',
      description:
        'Masks employee medical accommodations and regulated identifiers across all AI gateways for HR workflows.',
      enabled: true,
      targetTools: JSON.stringify(['ALL']),
      dataCategories: JSON.stringify(['PII']),
      departmentScope: 'HR',
      action: 'REDACT',
      severity: 'HIGH',
      complianceTag: 'HIPAA',
    },
    {
      name: 'Safe Enterprise LLM Enablement',
      description:
        'Allows productivity on the Internal Enterprise LLM while applying automatic redaction to sensitive financial figures.',
      enabled: true,
      targetTools: JSON.stringify(['Internal Enterprise LLM']),
      dataCategories: JSON.stringify(['FINANCIAL', 'API_KEY']),
      departmentScope: 'ALL',
      action: 'REDACT',
      severity: 'MEDIUM',
      complianceTag: 'SOC2',
    },
  ];

  const policyMap = new Map<string, string>();
  for (const p of policiesConfig) {
    const policy = await prisma.governancePolicy.upsert({
      where: { name: p.name },
      update: {},
      create: p,
    });
    policyMap.set(policy.name, policy.id);
  }

  // 4. Populate 68 Historical Prompt Scan Events spread over the last 30 days
  if (existingEvents < 60) {
    const usersPool = [employeeUser.id, analystUser.id, adminUser.id];
    const eventsToCreate = [];

    for (let i = 0; i < 68; i++) {
      const template = SEED_TEMPLATES[i % SEED_TEMPLATES.length];
      const daysAgo = Math.floor((i * 29) / 68);
      const hoursOffset = (i * 5) % 23;
      const minutesOffset = (i * 17) % 59;
      const createdAt = new Date(
        now - daysAgo * 24 * 60 * 60 * 1000 - hoursOffset * 60 * 60 * 1000 - minutesOffset * 60 * 1000
      );

      const toolId = toolMap.get(template.toolName) || Array.from(toolMap.values())[0];
      const policyId = template.policyName ? policyMap.get(template.policyName) || null : null;

      // Distribute employee ownership so the Employee role sees a meaningful personal history
      const userId = i % 2 === 0 ? employeeUser.id : usersPool[i % usersPool.length];

      // Vary incident status naturally for older vs newer events
      let incidentStatus = template.incidentStatus;
      if (template.verdict === 'ALLOWED') {
        incidentStatus = 'RESOLVED';
      } else if (daysAgo > 12 && i % 3 !== 0) {
        incidentStatus = 'RESOLVED';
      } else if (daysAgo <= 4 && template.verdict === 'BLOCKED') {
        incidentStatus = i % 2 === 0 ? 'OPEN' : 'INVESTIGATING';
      }

      eventsToCreate.push({
        userId,
        department: template.department,
        toolId,
        toolName: template.toolName,
        policyId,
        policyName: template.policyName,
        originalPrompt: template.originalPrompt,
        sanitizedPrompt: template.sanitizedPrompt,
        maskedSnippet: template.maskedSnippet,
        verdict: template.verdict,
        severity: template.severity,
        riskScore: Math.max(4, Math.min(99, template.riskScore + ((i % 7) - 3))),
        detectedCategories: JSON.stringify(template.categories),
        findingsJson: JSON.stringify(template.findings),
        complianceTags: JSON.stringify(template.complianceTags),
        incidentStatus,
        semanticSummary: template.semanticSummary,
        aiResponse:
          template.verdict === 'BLOCKED'
            ? null
            : `[ShadowGuard Safe Gateway] Request processed via ${template.toolName} with ${
                template.verdict === 'REDACTED' ? 'sensitive tokens masked' : 'zero policy violations'
              }.`,
        latencyMs: 14 + ((i * 7) % 32),
        createdAt,
      });
    }

    await prisma.promptScanEvent.createMany({
      data: eventsToCreate,
    });
  }

  // 5. Initial Telemetry Sync Log
  const existingSyncs = await prisma.telemetrySyncLog.count();
  if (existingSyncs === 0) {
    await prisma.telemetrySyncLog.create({
      data: {
        source: 'Enterprise Secure Web Gateway & Browser Extension',
        eventsIngested: 1482,
        newToolsDiscovered: 4,
        summary:
          'Baseline discovery completed across 1,333 employee endpoints; identified 4 unauthorized Shadow AI domains.',
      },
    });
  }

  return {
    seeded: true,
    summary: 'Seeded 3 demo users, 8 AI tools, 6 governance policies, and 68 historical scan events.',
  };
}
