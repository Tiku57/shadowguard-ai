// ShadowGuard AI — Multi-Layer Real-Time DLP Engine (Entry ID: SA-FYVGX)
// Layer 1: Deterministic Pattern & Regex Detection (Secrets, PII w/ Luhn, Financial, Source Code)
// Layer 2: Shannon Entropy Scanner for unknown leaked tokens/passwords
// Layer 3: Optional Gemini Semantic Classification with deterministic local fallback

export type DlpCategory =
  | 'API_KEY'
  | 'PII'
  | 'SOURCE_CODE'
  | 'FINANCIAL'
  | 'IP_CONFIDENTIAL'
  | 'HIGH_ENTROPY';

export interface DlpFinding {
  id: string;
  type: string;
  category: DlpCategory;
  label: string;
  redactionTag: string;
  maskedValue: string;
  rawMatch: string;
  startIndex: number;
  endIndex: number;
  confidence: number;
  layer: 'REGEX' | 'ENTROPY' | 'HEURISTIC' | 'SEMANTIC';
}

export interface DlpScanResult {
  originalPrompt: string;
  sanitizedPrompt: string;
  maskedSnippet: string;
  findings: DlpFinding[];
  detectedCategories: DlpCategory[];
  riskScore: number;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  semanticSummary: string;
  semanticProvider: 'GEMINI' | 'LOCAL_HEURISTIC';
  latencyMs: number;
}

interface PatternRule {
  type: string;
  category: DlpCategory;
  label: string;
  redactionTag: string;
  regex: RegExp;
  confidence: number;
  validator?: (match: string) => boolean;
}

/**
 * Luhn checksum validation for credit/debit card numbers to prevent false positives.
 */
export function isValidLuhn(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  if (/^(\d)\1+$/.test(digits)) return false; // reject all-same digits

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Computes Shannon entropy (bits per character) for detecting high-randomness secrets.
 */
export function calculateShannonEntropy(input: string): number {
  if (!input || input.length === 0) return 0;
  const freq = new Map<string, number>();
  for (const ch of input) {
    freq.set(ch, (freq.get(ch) || 0) + 1);
  }
  let entropy = 0;
  const len = input.length;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(3));
}

function maskToken(value: string, type: string): string {
  if (type === 'EMAIL') {
    const [local, domain] = value.split('@');
    if (!domain) return '***@***';
    return `${local.slice(0, 1)}***@${domain}`;
  }
  if (type === 'SSN') {
    return `***-**-${value.slice(-4)}`;
  }
  if (type === 'DATABASE_URI') {
    return value.replace(/(:\/\/[^:\s]+:)([^@\s]+)(@)/, '$1***$3');
  }
  if (value.length <= 8) {
    return `${value.slice(0, 2)}****`;
  }
  return `${value.slice(0, 4)}${'*'.repeat(Math.min(12, value.length - 8))}${value.slice(-4)}`;
}

const PATTERN_RULES: PatternRule[] = [
  // --- SECRETS & CREDENTIALS (API_KEY) ---
  {
    type: 'PRIVATE_KEY_PEM',
    category: 'API_KEY',
    label: 'Private Cryptographic Key (PEM)',
    redactionTag: '[REDACTED_PRIVATE_KEY]',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----|$)/g,
    confidence: 0.99,
  },
  {
    type: 'AWS_ACCESS_KEY',
    category: 'API_KEY',
    label: 'AWS Access Key ID',
    redactionTag: '[REDACTED_API_KEY]',
    regex: /\b(?:AKIA|ASIA|AGPA|AIDA)[0-9A-Z]{16}\b/g,
    confidence: 0.99,
  },
  {
    type: 'STRIPE_SECRET_KEY',
    category: 'API_KEY',
    label: 'Stripe API Secret Key',
    redactionTag: '[REDACTED_API_KEY]',
    regex: /\b(?:sk|rk)_(?:live|test)_[0-9a-zA-Z]{16,99}\b/g,
    confidence: 0.99,
  },
  {
    type: 'OPENAI_API_KEY',
    category: 'API_KEY',
    label: 'OpenAI / LLM API Key',
    redactionTag: '[REDACTED_API_KEY]',
    regex: /\bsk-(?:proj-|svcacct-)?[a-zA-Z0-9_-]{20,}\b/g,
    confidence: 0.98,
  },
  {
    type: 'GITHUB_TOKEN',
    category: 'API_KEY',
    label: 'GitHub Access Token',
    redactionTag: '[REDACTED_API_KEY]',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/g,
    confidence: 0.99,
  },
  {
    type: 'GOOGLE_API_KEY',
    category: 'API_KEY',
    label: 'Google Cloud API Key',
    redactionTag: '[REDACTED_API_KEY]',
    regex: /\bAIza[0-9A-Za-z_-]{35}\b/g,
    confidence: 0.98,
  },
  {
    type: 'DATABASE_URI',
    category: 'API_KEY',
    label: 'Database Connection String',
    redactionTag: '[REDACTED_DB_URI]',
    regex: /\b(?:postgres|postgresql|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s"'`<>]+/gi,
    confidence: 0.98,
  },
  {
    type: 'JWT_TOKEN',
    category: 'API_KEY',
    label: 'JSON Web Token (JWT)',
    redactionTag: '[REDACTED_JWT]',
    regex: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    confidence: 0.97,
  },

  // --- PII ---
  {
    type: 'SSN',
    category: 'PII',
    label: 'US Social Security Number',
    redactionTag: '[REDACTED_SSN]',
    regex: /\b(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
    confidence: 0.98,
  },
  {
    type: 'CREDIT_CARD',
    category: 'PII',
    label: 'Payment Card Number (Luhn Validated)',
    redactionTag: '[REDACTED_CREDIT_CARD]',
    regex: /\b(?:\d[ -]*?){13,19}\b/g,
    confidence: 0.97,
    validator: (m) => isValidLuhn(m),
  },
  {
    type: 'PAN_NUMBER',
    category: 'PII',
    label: 'Indian PAN Identifier',
    redactionTag: '[REDACTED_PAN]',
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
    confidence: 0.96,
  },
  {
    type: 'AADHAAR_NUMBER',
    category: 'PII',
    label: 'Indian Aadhaar Number',
    redactionTag: '[REDACTED_AADHAAR]',
    regex: /\b[2-9]\d{3}[ -]\d{4}[ -]\d{4}\b/g,
    confidence: 0.92,
  },
  {
    type: 'EMAIL',
    category: 'PII',
    label: 'Email Address',
    redactionTag: '[REDACTED_EMAIL]',
    regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
    confidence: 0.98,
  },
  {
    type: 'PHONE_NUMBER',
    category: 'PII',
    label: 'Phone Number',
    redactionTag: '[REDACTED_PHONE]',
    regex: /(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,
    confidence: 0.9,
  },

  // --- FINANCIAL ---
  {
    type: 'IBAN',
    category: 'FINANCIAL',
    label: 'IBAN Bank Account Number',
    redactionTag: '[REDACTED_IBAN]',
    regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,28}\b/g,
    confidence: 0.96,
  },
  {
    type: 'BANK_ACCOUNT_REF',
    category: 'FINANCIAL',
    label: 'Corporate Bank / Routing Account',
    redactionTag: '[REDACTED_ACCOUNT]',
    regex: /\b(?:account|acct|routing|swift|bic)[\s#:-]{1,3}[A-Z0-9-]{6,20}\b/gi,
    confidence: 0.9,
  },
  {
    type: 'FINANCIAL_FIGURE',
    category: 'FINANCIAL',
    label: 'Confidential Financial Valuation / Salary',
    redactionTag: '[REDACTED_FINANCIAL]',
    regex: /(?:USD|EUR|GBP|INR|\$|€|£)\s?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s?(?:M|B|K|million|billion))?\b/gi,
    confidence: 0.85,
    validator: (m) => {
      // Only flag significant monetary figures (>= 4 digits or M/B/K suffix)
      const hasScale = /(?:M|B|K|million|billion)/i.test(m);
      const digitCount = m.replace(/\D/g, '').length;
      return hasScale || digitCount >= 4;
    },
  },
];

const SOURCE_CODE_INDICATORS: RegExp[] = [
  /\b(?:import|export)\s+(?:default\s+)?(?:\{[^}]+\}|[\w*]+)\s+from\s+['"][^'"]+['"]/m,
  /\b(?:const|let|var)\s+\w+\s*=\s*(?:async\s*)?(?:\([^)]*\)\s*=>|require\(|new\s+\w+)/m,
  /\b(?:async\s+)?function\s+\w+\s*\([^)]*\)\s*\{/m,
  /\bclass\s+\w+(?:\s+extends\s+\w+)?\s*\{/m,
  /\bprocess\.env\.[A-Z0-9_]+/m,
  /\b(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+.+\s+(?:FROM|SET|VALUES)\b/im,
  /\bdef\s+\w+\s*\([^)]*\)\s*:/m,
  /\bapp\.(?:get|post|put|delete|use)\s*\(/m,
];

const SEMANTIC_RULES: Array<{
  keyword: string;
  pattern: RegExp;
  category: DlpCategory;
  label: string;
  summaryNote: string;
}> = [
  {
    keyword: 'MA_ACQUISITION',
    pattern: /\b(?:acquisition target|m&a|merger valuation|project\s+[a-z0-9]+|due diligence|term sheet|unannounced earnings|insider forecast)\b/i,
    category: 'IP_CONFIDENTIAL',
    label: 'Confidential M&A / Strategic Deal Context',
    summaryNote: 'Non-public M&A or strategic acquisition intelligence identified.',
  },
  {
    keyword: 'FINANCIAL_FORECAST',
    pattern: /\b(?:q[1-4]\s+(?:confidential\s+)?revenue|ebitda\s+forecast|operating\s+margin|board\s+deck|pre-release\s+financials|payroll\s+roster)\b/i,
    category: 'FINANCIAL',
    label: 'Internal Financial Forecast / Payroll',
    summaryNote: 'Internal corporate revenue forecast or payroll data detected.',
  },
  {
    keyword: 'LEGAL_NDA',
    pattern: /\b(?:strictly confidential|attorney-client privileged|non-disclosure agreement|trade secret|proprietary algorithm|patent filing)\b/i,
    category: 'IP_CONFIDENTIAL',
    label: 'Privileged Legal / Intellectual Property',
    summaryNote: 'Privileged legal or proprietary intellectual property phrasing detected.',
  },
];

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

async function runOptionalGeminiClassifier(
  sanitizedText: string
): Promise<{ detected: boolean; category?: DlpCategory; summary?: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length < 10) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey.trim()
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Classify whether the following already-redacted enterprise prompt contains confidential business context (M&A plans, legal contracts, unpublished financials, proprietary IP). Reply strictly with compact JSON: {"sensitive": boolean, "category": "IP_CONFIDENTIAL"|"FINANCIAL"|"NONE", "summary": "1 sentence"}.\n\nPrompt:\n${sanitizedText.slice(
                    0,
                    1200
                  )}`,
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 120 },
        }),
      }
    );

    clearTimeout(timeout);
    if (!response.ok) return null;

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]) as {
      sensitive?: boolean;
      category?: string;
      summary?: string;
    };
    if (parsed.sensitive) {
      const cat: DlpCategory =
        parsed.category === 'FINANCIAL' ? 'FINANCIAL' : 'IP_CONFIDENTIAL';
      return {
        detected: true,
        category: cat,
        summary: parsed.summary || 'Contextual business sensitivity flagged by semantic model.',
      };
    }
    return {
      detected: false,
      summary: parsed.summary || 'No contextual corporate confidentiality risks detected.',
    };
  } catch {
    return null;
  }
}

export async function scanPrompt(prompt: string): Promise<DlpScanResult> {
  const start = Date.now();
  const findings: DlpFinding[] = [];
  const occupiedRanges: Array<{ start: number; end: number }> = [];
  let findingCounter = 1;

  // ---------------------------------------------------------
  // LAYER 1: Pattern & Regex Detection
  // ---------------------------------------------------------
  for (const rule of PATTERN_RULES) {
    rule.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.regex.exec(prompt)) !== null) {
      const value = match[0];
      const startIndex = match.index;
      const endIndex = startIndex + value.length;

      if (rule.validator && !rule.validator(value)) continue;
      if (occupiedRanges.some((r) => rangesOverlap(startIndex, endIndex, r.start, r.end))) {
        continue;
      }

      occupiedRanges.push({ start: startIndex, end: endIndex });
      findings.push({
        id: `f-${findingCounter++}`,
        type: rule.type,
        category: rule.category,
        label: rule.label,
        redactionTag: rule.redactionTag,
        maskedValue: maskToken(value, rule.type),
        rawMatch: value,
        startIndex,
        endIndex,
        confidence: rule.confidence,
        layer: 'REGEX',
      });
    }
  }

  // ---------------------------------------------------------
  // LAYER 1B: Source Code Heuristics
  // ---------------------------------------------------------
  let codeIndicatorHits = 0;
  for (const indicator of SOURCE_CODE_INDICATORS) {
    if (indicator.test(prompt)) {
      codeIndicatorHits++;
    }
  }
  const hasFencedCode = /```[\s\S]+?```/.test(prompt);
  if (codeIndicatorHits >= 2 || (hasFencedCode && codeIndicatorHits >= 1)) {
    findings.push({
      id: `f-${findingCounter++}`,
      type: 'PROPRIETARY_SOURCE_CODE',
      category: 'SOURCE_CODE',
      label: 'Proprietary Source Code Structure',
      redactionTag: '[REDACTED_SOURCE_CODE]',
      maskedValue: `${codeIndicatorHits} code syntax signatures detected`,
      rawMatch: '',
      startIndex: -1,
      endIndex: -1,
      confidence: Math.min(0.96, 0.72 + codeIndicatorHits * 0.06),
      layer: 'HEURISTIC',
    });
  }

  // ---------------------------------------------------------
  // LAYER 2: Shannon Entropy Scanner
  // ---------------------------------------------------------
  const tokenRegex = /\b[A-Za-z0-9+/=_-]{20,80}\b/g;
  let tokenMatch: RegExpExecArray | null;
  while ((tokenMatch = tokenRegex.exec(prompt)) !== null) {
    const token = tokenMatch[0];
    const startIndex = tokenMatch.index;
    const endIndex = startIndex + token.length;

    if (occupiedRanges.some((r) => rangesOverlap(startIndex, endIndex, r.start, r.end))) {
      continue;
    }

    // Require mixed character classes (avoid normal camelCase words or pure lowercase URLs)
    const hasLower = /[a-z]/.test(token);
    const hasUpper = /[A-Z]/.test(token);
    const hasDigit = /\d/.test(token);
    const classCount = [hasLower, hasUpper, hasDigit].filter(Boolean).length;
    if (classCount < 3) continue;

    const entropy = calculateShannonEntropy(token);
    if (entropy >= 4.25) {
      occupiedRanges.push({ start: startIndex, end: endIndex });
      findings.push({
        id: `f-${findingCounter++}`,
        type: 'HIGH_ENTROPY_SECRET',
        category: 'HIGH_ENTROPY',
        label: `High-Entropy Secret Token (${entropy} bits/char)`,
        redactionTag: '[REDACTED_API_KEY]',
        maskedValue: maskToken(token, 'HIGH_ENTROPY'),
        rawMatch: token,
        startIndex,
        endIndex,
        confidence: Math.min(0.95, Number((0.68 + (entropy - 4.0) * 0.25).toFixed(2))),
        layer: 'ENTROPY',
      });
    }
  }

  // ---------------------------------------------------------
  // Build Sanitized Prompt from span-based findings (descending offset)
  // ---------------------------------------------------------
  const spanFindings = findings
    .filter((f) => f.startIndex >= 0 && f.endIndex > f.startIndex)
    .sort((a, b) => b.startIndex - a.startIndex);

  let sanitizedPrompt = prompt;
  for (const f of spanFindings) {
    sanitizedPrompt =
      sanitizedPrompt.slice(0, f.startIndex) + f.redactionTag + sanitizedPrompt.slice(f.endIndex);
  }

  // ---------------------------------------------------------
  // LAYER 3: Semantic Classification (Gemini Optional + Deterministic Fallback)
  // ---------------------------------------------------------
  let semanticProvider: 'GEMINI' | 'LOCAL_HEURISTIC' = 'LOCAL_HEURISTIC';
  const semanticNotes: string[] = [];

  for (const rule of SEMANTIC_RULES) {
    const m = rule.pattern.exec(prompt);
    if (m) {
      findings.push({
        id: `f-${findingCounter++}`,
        type: rule.keyword,
        category: rule.category,
        label: rule.label,
        redactionTag: '[REDACTED_CONFIDENTIAL_IP]',
        maskedValue: `Matched contextual indicator: "${m[0]}"`,
        rawMatch: m[0],
        startIndex: -1,
        endIndex: -1,
        confidence: 0.89,
        layer: 'SEMANTIC',
      });
      semanticNotes.push(rule.summaryNote);
    }
  }

  const geminiResult = await runOptionalGeminiClassifier(sanitizedPrompt);
  if (geminiResult) {
    semanticProvider = 'GEMINI';
    if (geminiResult.summary) {
      semanticNotes.unshift(geminiResult.summary);
    }
    if (geminiResult.detected && geminiResult.category) {
      const exists = findings.some((f) => f.category === geminiResult.category && f.layer === 'SEMANTIC');
      if (!exists) {
        findings.push({
          id: `f-${findingCounter++}`,
          type: 'GEMINI_SEMANTIC_FLAG',
          category: geminiResult.category,
          label: 'Contextual Business Sensitivity (Semantic AI)',
          redactionTag: '[REDACTED_CONFIDENTIAL_IP]',
          maskedValue: geminiResult.summary || 'Sensitive business context',
          rawMatch: '',
          startIndex: -1,
          endIndex: -1,
          confidence: 0.91,
          layer: 'SEMANTIC',
        });
      }
    }
  }

  // Aggregate unique categories & compute risk score
  const detectedCategories = Array.from(new Set(findings.map((f) => f.category)));

  let riskScore = 6;
  const categoryWeights: Record<DlpCategory, number> = {
    API_KEY: 58,
    HIGH_ENTROPY: 42,
    PII: 36,
    FINANCIAL: 38,
    SOURCE_CODE: 34,
    IP_CONFIDENTIAL: 44,
  };

  for (const cat of detectedCategories) {
    riskScore += categoryWeights[cat];
  }
  riskScore += Math.min(18, findings.length * 4);
  riskScore = findings.length === 0 ? 8 : Math.min(99, riskScore);

  let severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' = 'LOW';
  if (
    detectedCategories.includes('API_KEY') ||
    (detectedCategories.includes('FINANCIAL') && detectedCategories.includes('IP_CONFIDENTIAL')) ||
    riskScore >= 85
  ) {
    severity = 'CRITICAL';
  } else if (riskScore >= 60) {
    severity = 'HIGH';
  } else if (riskScore >= 30) {
    severity = 'MEDIUM';
  }

  const semanticSummary =
    semanticNotes.length > 0
      ? semanticNotes.join(' ')
      : findings.length === 0
      ? 'Clean business prompt — no credentials, PII, financial records, or proprietary code detected.'
      : `Detected ${findings.length} sensitive indicator(s) across ${detectedCategories.join(', ')}.`;

  const maskedSnippet =
    sanitizedPrompt.length > 220 ? `${sanitizedPrompt.slice(0, 217)}...` : sanitizedPrompt;

  return {
    originalPrompt: prompt,
    sanitizedPrompt,
    maskedSnippet,
    findings,
    detectedCategories,
    riskScore,
    severity,
    semanticSummary,
    semanticProvider,
    latencyMs: Math.max(4, Date.now() - start),
  };
}
