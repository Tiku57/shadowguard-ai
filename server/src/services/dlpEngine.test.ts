import { describe, it, expect } from 'vitest';
import { scanPrompt, isValidLuhn, calculateShannonEntropy } from './dlpEngine';

// ShadowGuard AI — Multi-Layer DLP Engine Unit Tests (Entry ID: SA-FYVGX)
// Synthetic tokens are assembled dynamically to avoid tripping static secret scanners on git push.

describe('ShadowGuard DLP Engine', () => {
  it('detects AWS Access Key, Stripe Secret Key, and DB URI in engineering code', async () => {
    const awsKey = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');
    const stripeKey = ['sk', 'live', '51N9x8K2mPqRsTuVwXyZ0123456789'].join('_');
    const dbUri = ['postgres://', 'svc_app:Secret123!@db.corp.internal:5432/prod'].join('');

    const prompt = `
      import { Pool } from 'pg';
      const aws = "${awsKey}";
      const stripe = "${stripeKey}";
      const pool = new Pool({ connectionString: "${dbUri}" });
      export async function queryLedger() {
        return pool.query('SELECT * FROM accounts');
      }
    `;

    const result = await scanPrompt(prompt);

    expect(result.detectedCategories).toContain('API_KEY');
    expect(result.detectedCategories).toContain('SOURCE_CODE');
    expect(result.severity).toBe('CRITICAL');
    expect(result.sanitizedPrompt).toContain('[REDACTED_API_KEY]');
    expect(result.sanitizedPrompt).toContain('[REDACTED_DB_URI]');
    expect(result.sanitizedPrompt).not.toContain(awsKey);
    expect(result.sanitizedPrompt).not.toContain(stripeKey);
    expect(result.sanitizedPrompt).not.toContain(dbUri);
  });

  it('detects PII including emails, phone numbers, SSN, PAN, and Luhn-validated credit cards', async () => {
    const luhnCard = ['4532', '0151', '1283', '0366'].join('-');
    const prompt = `
      Employee #2091 contact: emp-2091@corp-example.internal, phone +1-415-555-0182,
      SSN 123-45-6789, PAN ABCDE1234F, corporate card ${luhnCard}.
    `;

    const result = await scanPrompt(prompt);

    expect(result.detectedCategories).toContain('PII');
    expect(result.sanitizedPrompt).toContain('[REDACTED_EMAIL]');
    expect(result.sanitizedPrompt).toContain('[REDACTED_PHONE]');
    expect(result.sanitizedPrompt).toContain('[REDACTED_SSN]');
    expect(result.sanitizedPrompt).toContain('[REDACTED_PAN]');
    expect(result.sanitizedPrompt).toContain('[REDACTED_CREDIT_CARD]');
    expect(result.sanitizedPrompt).not.toContain('123-45-6789');
  });

  it('validates credit card numbers with Luhn check and rejects invalid digit strings', () => {
    expect(isValidLuhn('4532-0151-1283-0366')).toBe(true);
    expect(isValidLuhn('4532-0151-1283-0367')).toBe(false);
    expect(isValidLuhn('1111-1111-1111-1111')).toBe(false);
  });

  it('detects confidential financial forecasts, M&A disclosures, and IBANs', async () => {
    const prompt = `
      Strictly Confidential: Q4 revenue forecast is $64.5M with acquisition target Project Meridian
      at $240M merger valuation. Settlement IBAN DE89370400440532013000.
    `;

    const result = await scanPrompt(prompt);

    expect(result.detectedCategories).toContain('FINANCIAL');
    expect(result.detectedCategories).toContain('IP_CONFIDENTIAL');
    expect(result.severity).toBe('CRITICAL');
    expect(result.sanitizedPrompt).toContain('[REDACTED_IBAN]');
    expect(result.sanitizedPrompt).toContain('[REDACTED_FINANCIAL]');
  });

  it('detects high-entropy unknown secret tokens via Shannon entropy scanner', async () => {
    const randomToken = ['xK9mP2vQ', '8nR4tL7wZ', '3jB6cF1hY', '5dG0sA'].join('');
    expect(calculateShannonEntropy(randomToken)).toBeGreaterThan(4.25);

    const prompt = `Use internal webhook signing key ${randomToken} when verifying callbacks.`;
    const result = await scanPrompt(prompt);

    expect(result.detectedCategories).toContain('HIGH_ENTROPY');
    expect(result.sanitizedPrompt).toContain('[REDACTED_API_KEY]');
    expect(result.sanitizedPrompt).not.toContain(randomToken);
  });

  it('passes clean marketing prompts with zero false positives', async () => {
    const prompt =
      'Brainstorm five product launch headlines for an enterprise zero-trust cybersecurity webinar focused on safe generative AI enablement.';

    const result = await scanPrompt(prompt);

    expect(result.findings).toHaveLength(0);
    expect(result.detectedCategories).toHaveLength(0);
    expect(result.severity).toBe('LOW');
    expect(result.riskScore).toBeLessThan(20);
    expect(result.sanitizedPrompt).toBe(prompt);
  });
});
