# ShadowGuard AI — System Architecture

> **Submission Entry ID:** `SA-FYVGX`  
> **Challenge:** Shadow AI Risk Scanner '26

---

## 1. High-Level Architecture Overview

ShadowGuard AI is architected as a **single-service deployable enterprise monorepo** (`/client` + `/server`) designed for low-latency inline prompt governance, role-based security operations, and zero-friction deployment.

### Core Architectural Layers

1. **Presentation Layer (`/client` — React + Vite + TypeScript + Tailwind CSS)**
   - Role-aware SPA enforcing UI separation across `ADMIN`, `ANALYST`, and `EMPLOYEE`.
   - Dark-slate enterprise sidebar with system-synced light/dark scheme toggle (`<meta name="color-scheme">` + FOUC guard).
   - Native `<dialog>` top-layer modals for Policy CRUD and role-gated Forensic Evidence inspection.
   - Real-time visualizations powered by Recharts.

2. **API & Security Gateway Layer (`/server` — Express + TypeScript)**
   - Stateless JWT authentication middleware (`authenticate`) and route-level RBAC enforcement (`requireRole`).
   - Strict schema validation on all mutating endpoints via `zod`.
   - Serves compiled React static assets (`client/dist`) in single-service production mode with SPA fallback routing, plus `/api/health` readiness probes.

3. **Multi-Layer DLP Inspection Pipeline (`server/src/services/dlpEngine.ts`)**
   - **Layer 1 — Pattern & Regex Engine:** Detects cloud & SaaS credentials (AWS Access Keys, Stripe Secret Keys, OpenAI keys, GitHub PATs, Google API keys, JWTs, PEM Private Keys, DB connection URIs), PII (Email, Phone, SSN, PAN, Aadhaar, Credit Cards validated with **Luhn checksum**), and Financial identifiers (IBAN, bank account refs, monetary forecasts).
   - **Layer 1B — Source Code Heuristics:** Multi-signature syntax analyzer detecting proprietary application logic, SQL statements, and environment variable references without false-flagging natural prose.
   - **Layer 2 — Shannon Entropy Scanner:** Calculates per-character bit entropy $H = -\sum p_i \log_2 p_i$ on mixed-class tokens ($\ge 20$ chars, $\ge 4.25$ bits/char) to catch custom or proprietary secrets missed by static regexes.
   - **Layer 3 — Semantic Context Classifier:** Optionally invokes `gemini-2.0-flash` when `GEMINI_API_KEY` is configured (with a 3-second fail-safe timeout), backed by a fast deterministic local heuristic classifier for M&A plans, unannounced earnings, and legal NDAs so the platform operates with 100% reliability offline.

4. **Dynamic Policy Evaluation Engine (`server/src/services/policyEngine.ts`)**
   - Queries active (`enabled = true`) governance rules from Prisma in real time.
   - Matches target AI tool scope (`ALL`, `ALL_UNAUTHORIZED` for `SHADOW` tools, or named tools), department scope, and detected DLP categories.
   - Resolves multi-policy conflicts deterministically by strictest enforcement precedence: `BLOCK > REDACT > WARN > ALLOW`.

5. **Persistence & Self-Healing Bootstrap Layer (`server/src/db/`)**
   - Prisma ORM targeting SQLite (`prisma/dev.db`) for zero-config deployment, cleanly swappable to managed PostgreSQL via `DATABASE_URL`.
   - `bootstrapDatabase()` verifies schema presence on startup, automatically runs `prisma db push` if uninitialized, and executes an idempotent seed so ephemeral cloud deployments boot immediately with complete enterprise demo telemetry.

---

## 2. System Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Enterprise Users & Telemetry Sources"]
        Emp["Employee Workspace (Safe AI Gateway)"]
        SOC["CISO / Security Analyst Console"]
        Proxy["SWG Proxy & Browser Extension Telemetry"]
    end

    subgraph Frontend["React SPA (Vite + TypeScript + Tailwind CSS)"]
        UI_Int["Live Prompt Interceptor UI"]
        UI_Dash["Executive Governance Dashboard"]
        UI_Reg["Shadow AI Tool Registry"]
        UI_Pol["Policy Engine CRUD"]
        UI_Aud["Security Alerts & Audit Log"]
    end

    subgraph Gateway["Express API & Zero-Trust Gateway (Node.js + TS)"]
        Auth["JWT Auth & RBAC Middleware"]
        DLP["Multi-Layer DLP Engine (Regex/Luhn + Entropy + Semantic)"]
        PolEng["Dynamic Policy Evaluator"]
        APIs["REST Controllers (/interceptor, /dashboard, /tools, /policies, /audit-logs)"]
        Static["SPA Static Server + /api/health"]
    end

    subgraph Data["Persistence & External Providers"]
        DB[("Prisma ORM (SQLite / PostgreSQL)")]
        Gemini["Optional Gemini Semantic API (Local Fallback)"]
        Upstream["Target AI Tools (Approved / Restricted / Shadow)"]
    end

    Emp --> UI_Int
    SOC --> UI_Dash
    SOC --> UI_Reg
    SOC --> UI_Pol
    SOC --> UI_Aud
    Proxy --> APIs

    Frontend --> Auth
    Auth --> APIs
    APIs --> DLP
    DLP --> Gemini
    DLP --> PolEng
    PolEng --> DB
    APIs --> DB
    PolEng -- "ALLOWED / REDACTED" --> Upstream
    PolEng -- "BLOCKED (0 bytes sent)" --> UI_Int
```

---

## 3. Live Prompt Interception Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Employee / Evaluator
    participant UI as Safe AI Gateway UI
    participant API as POST /api/interceptor/analyze
    participant DLP as Multi-Layer DLP Engine
    participant Pol as Policy Evaluation Engine
    participant DB as Prisma Database
    participant LLM as Target AI Tool

    User->>UI: Selects AI Tool, Department & Prompt (or 1-Click Preset)
    UI->>API: Sends Bearer JWT + { toolName, department, prompt }
    API->>DB: Lookup AiTool registry status (APPROVED / RESTRICTED / SHADOW)
    API->>DLP: scanPrompt(prompt)
    Note over DLP: Layer 1: Regex + Luhn + Source Code Heuristics<br/>Layer 2: Shannon Entropy Scanner<br/>Layer 3: Semantic Context Classifier
    DLP-->>API: DlpScanResult (findings, categories, sanitizedPrompt, riskScore)
    API->>Pol: evaluatePolicies(scanResult, tool, department)
    Pol->>DB: Fetch enabled GovernancePolicy rules
    Pol-->>API: PolicyEvaluationResult (BLOCKED | REDACTED | ALLOWED)
    API->>DB: Persist PromptScanEvent (masked snippet + findings) & update AiTool exposure

    alt Verdict == BLOCKED
        API-->>UI: 200 OK { verdict: "BLOCKED", findings, diff, aiResponse: null }
        UI-->>User: Crimson Block Banner (0 bytes transmitted to Shadow AI)
    else Verdict == REDACTED
        API->>LLM: Forward sanitizedPrompt only ([REDACTED_PII], [REDACTED_API_KEY])
        LLM-->>API: Safe AI Response
        API-->>UI: 200 OK { verdict: "REDACTED", side-by-side diff, aiResponse }
        UI-->>User: Amber Redact Banner + Highlighted Diff + Safe AI Output
    else Verdict == ALLOWED
        API->>LLM: Forward clean prompt
        LLM-->>API: Safe AI Response
        API-->>UI: 200 OK { verdict: "ALLOWED", aiResponse }
        UI-->>User: Emerald Verified Banner + Safe AI Output
    end
```

---

## 4. Security & Privacy Controls

- **Default Secret Masking:** Audit list endpoints (`/api/audit-logs`) and CSV exports (`/api/audit-logs/export`) strictly return `maskedSnippet` and `sanitizedPrompt`, ensuring raw leaked credentials are never broadcast in routine SOC tables.
- **Role-Gated Forensic Reveal:** Accessing raw `originalPrompt` requires hitting `/api/audit-logs/:id/reveal`, which enforces `requireRole('ADMIN', 'ANALYST')` and returns HTTP `403 Forbidden` for `EMPLOYEE` tokens.
- **Least-Privilege Data Scoping:** `EMPLOYEE` accounts querying `/api/audit-logs` are automatically filtered at the Prisma query layer to `where.userId === req.user.id`.
- **Sub-50ms Deterministic Baseline:** Local Regex, Luhn, Shannon entropy, and heuristic semantic analysis execute in under 15ms without external network dependencies, keeping user friction near zero.

---

*Entry ID: `SA-FYVGX` — ShadowGuard AI Architecture Specification.*
