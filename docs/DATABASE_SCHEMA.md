# ShadowGuard AI — Database Schema & Data Model

> **Submission Entry ID:** `SA-FYVGX`  
> **ORM:** Prisma v5.22 (`server/prisma/schema.prisma`)  
> **Default Engine:** SQLite (`file:./dev.db`) — PostgreSQL-ready via `DATABASE_URL`

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ PromptScanEvent : "submits"
    AiTool ||--o{ PromptScanEvent : "targeted_by"
    GovernancePolicy ||--o{ PromptScanEvent : "enforces"

    User {
        string id PK "CUID primary key"
        string email UK "Unique enterprise account email"
        string passwordHash "bcrypt salted hash"
        string displayName "Role display label (anonymous)"
        string role "ADMIN | ANALYST | EMPLOYEE"
        string department "Security | Engineering | Finance | Marketing | HR | Sales"
        datetime createdAt
        datetime updatedAt
    }

    AiTool {
        string id PK "CUID primary key"
        string name UK "Tool display name (e.g. ChatGPT, Perplexity)"
        string slug UK "URL-safe identifier"
        string vendor "AI tool vendor"
        string category "Conversational AI | Code Assistant | AI Search | Enterprise Gateway"
        string domain "Observed endpoint hostname"
        string status "APPROVED | RESTRICTED | SHADOW"
        int activeEmployees "Observed active employee count"
        int riskScore "0-100 dynamic risk posture"
        int dataExposureVolumeKb "Cumulative observed prompt payload (KB)"
        datetime lastSeenAt "Latest telemetry or interceptor timestamp"
        datetime createdAt
        datetime updatedAt
    }

    GovernancePolicy {
        string id PK "CUID primary key"
        string name UK "Unique policy title"
        string description "Governance rule intent"
        boolean enabled "Live enforcement toggle"
        string targetTools "JSON array: ALL_UNAUTHORIZED | ALL | tool names"
        string dataCategories "JSON array: API_KEY, PII, SOURCE_CODE, FINANCIAL, IP_CONFIDENTIAL, HIGH_ENTROPY"
        string departmentScope "ALL or specific business unit"
        string action "BLOCK | REDACT | WARN | ALLOW"
        string severity "CRITICAL | HIGH | MEDIUM | LOW"
        string complianceTag "GDPR | SOC2 | HIPAA | EU_AI_ACT"
        datetime createdAt
        datetime updatedAt
    }

    PromptScanEvent {
        string id PK "CUID primary key"
        string userId FK "References User.id"
        string department "Originating department"
        string toolId FK "References AiTool.id"
        string toolName "Denormalized tool name for fast reporting"
        string policyId FK "Nullable reference to GovernancePolicy.id"
        string policyName "Denormalized winning policy title"
        string originalPrompt "Protected raw prompt (role-gated reveal only)"
        string sanitizedPrompt "Prompt with sensitive entities tokenized"
        string maskedSnippet "Truncated safe preview for Audit Log"
        string verdict "BLOCKED | REDACTED | ALLOWED"
        string severity "CRITICAL | HIGH | MEDIUM | LOW"
        int riskScore "0-100 computed event risk"
        string detectedCategories "JSON array of matched DLP categories"
        string findingsJson "JSON array of structured DLP finding metadata"
        string complianceTags "JSON array of regulatory frameworks"
        string incidentStatus "OPEN | INVESTIGATING | RESOLVED"
        string semanticSummary "Contextual risk summary"
        string aiResponse "Simulated safe AI output (null when BLOCKED)"
        int latencyMs "End-to-end DLP inspection duration"
        datetime createdAt
    }

    TelemetrySyncLog {
        string id PK "CUID primary key"
        string source "Collector source (SWG Proxy / Browser Extension)"
        int eventsIngested "Count of processed proxy log records"
        int newToolsDiscovered "Count of newly discovered Shadow AI tools"
        string summary "Human-readable ingestion report"
        datetime createdAt
    }
```

---

## 2. Table Details & Indexing Strategy

### `User`
Stores role-based authentication identities. Passwords are stored exclusively as salted `bcrypt` hashes (`cost = 10`). No real personal names or personal emails are stored in seeded accounts.

### `AiTool`
Maintains the enterprise Shadow AI discovery inventory. Every time an Admin updates `status` (`APPROVED`, `RESTRICTED`, `SHADOW`), `riskScore` recalculates immediately and live policy rules targeting `ALL_UNAUTHORIZED` reflect the change on the very next prompt scan.

### `GovernancePolicy`
Stores active and paused DLP enforcement rules. JSON-serialized string arrays for `targetTools` and `dataCategories` maintain 100% schema portability between SQLite and PostgreSQL without vendor-specific array operators.

### `PromptScanEvent`
Immutable telemetry and security audit ledger. Indexed on:
- `createdAt` (30-day Executive Dashboard time-series aggregation & paginated audit sorting)
- `verdict` (Blocked/Redacted/Allowed KPI filtering)
- `department` (Department risk breakdown & filtering)
- `severity` (Critical/High SOC alert triage)
- `incidentStatus` (`OPEN` / `INVESTIGATING` / `RESOLVED` queue queries)

### `TelemetrySyncLog`
Records simulated Secure Web Gateway (SWG) and browser extension telemetry sync runs so security teams can audit continuous Shadow AI discovery cycles.

---

## 3. Deployment Resilience & PostgreSQL Migration

- **Self-Healing Startup (`server/src/db/bootstrap.ts`):** On server boot, ShadowGuard AI probes the database. If tables are missing (e.g., cold boot on ephemeral free-tier hosting), it automatically runs `prisma db push --skip-generate` followed by the idempotent `seedDatabase()` routine (`3` demo roles, `8` AI tools, `6` governance policies, `68` historical scan events across 30 days).
- **Swapping to PostgreSQL:** To target managed PostgreSQL (e.g., Neon, Supabase, RDS, or Render Postgres), update `provider = "postgresql"` in `server/prisma/schema.prisma`, set `DATABASE_URL="postgresql://..."`, and run `npm run db:push`.

---

*Entry ID: `SA-FYVGX` — ShadowGuard AI Database Specification.*
