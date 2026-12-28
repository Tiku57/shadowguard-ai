<div align="center">

<a href="https://shadowguard-ai-5noz.onrender.com">
  <img src="docs/assets/banner.svg" alt="ShadowGuard AI — Enterprise AI Governance & Real-Time Shadow AI DLP Platform (Entry ID: SA-FYVGX)" width="100%" />
</a>

<br /><br />

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-Launch_App-10B981?style=for-the-badge&logo=render&logoColor=white)](https://shadowguard-ai-5noz.onrender.com)
[![Entry ID](https://img.shields.io/badge/ENTRY_ID-SA--FYVGX-06B6D4?style=for-the-badge)](https://github.com/Tiku57/shadowguard-ai)
[![React + TypeScript](https://img.shields.io/badge/React_18_+_TypeScript-0F172A?style=for-the-badge&logo=react&logoColor=61DAFB)](#tech-stack-testing--local-quick-start)
[![Express + Prisma](https://img.shields.io/badge/Express_+_Prisma-0F172A?style=for-the-badge&logo=prisma&logoColor=2D3748)](#tech-stack-testing--local-quick-start)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v3.4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](#tech-stack-testing--local-quick-start)
[![Vitest](https://img.shields.io/badge/Vitest-6%2F6_Passing-10B981?style=for-the-badge&logo=vitest&logoColor=white)](#tech-stack-testing--local-quick-start)

<br />

<p>
  <a href="#live-demo--1-click-role-switcher"><strong>Live App</strong></a> ·
  <a href="#platform-tour"><strong>Product Tour</strong></a> ·
  <a href="#multi-layer-dlp-engine--core-capabilities"><strong>How It Works</strong></a> ·
  <a href="#system-architecture"><strong>Architecture</strong></a> ·
  <a href="#answering-the-4-challenge-questions"><strong>Challenge Rubric</strong></a> ·
  <a href="#tech-stack-testing--local-quick-start"><strong>Quick Start</strong></a> ·
  <a href="#submission-deliverables-checklist"><strong>Docs</strong></a>
</p>

</div>

---

> [!IMPORTANT]
> **One-Sentence Interception Statement (Shadow AI Risk Scanner '26 · Entry ID: `SA-FYVGX`)**
>
> ***"The moment my platform prevents confidential business data from reaching an unauthorised AI tool is when an employee submits a prompt containing credentials, PII, financial forecasts, or proprietary source code and ShadowGuard AI's sub-50ms multi-layer DLP gateway (Regex/Luhn, Shannon entropy, and semantic classification) intercepts the payload inline, evaluates active governance policies against the target tool's registry status, and either halts transmission with zero bytes leaving the perimeter or automatically redacts sensitive entities into neutral tokens while logging an immutable SOC audit alert."***

---

## Platform Tour

### Executive Governance Dashboard
Real-time enterprise risk posture (`0–100` radial gauge), 30-day interception trends, department risk breakdown, top detected sensitive data categories, and live **GDPR / SOC 2 / HIPAA / EU AI Act** compliance readiness scorecards.

<p align="center">
  <img src="docs/assets/screenshots/dashboard.png" alt="ShadowGuard AI Executive Governance Dashboard" width="100%" />
</p>

### Core Security Workflows

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/interceptor-blocked.png" alt="Real-Time Leak Blocking on Engineering Leak Preset" width="100%" />
      <p align="center"><strong>Real-Time Leak Blocking (BLOCKED · 4ms)</strong><br /><sub>Stops AWS keys, Stripe secrets, DB URIs, and proprietary Node.js code before 1 byte leaves the perimeter.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/interceptor-redacted.png" alt="Auto-Redaction Side-by-Side Diff on HR PII Leak Preset" width="100%" />
      <p align="center"><strong>Auto-Redaction &amp; Safe AI Enablement (REDACTED)</strong><br /><sub>Masks SSNs, PANs, emails, phones, and salaries with a side-by-side diff so teams keep working safely.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/tools-registry.png" alt="Shadow AI Discovery and Tool Registry" width="100%" />
      <p align="center"><strong>Shadow AI Discovery &amp; Tool Registry</strong><br /><sub>Catalogs Approved, Restricted, and Shadow AI tools with telemetry sync and instant inline status enforcement.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/screenshots/audit-logs.png" alt="Security Alerts and Tamper-Evident Audit Log" width="100%" />
      <p align="center"><strong>Forensic Audit Logs &amp; SOC Triage</strong><br /><sub>Masks raw secrets by default with role-gated Reveal, OPEN → INVESTIGATING → RESOLVED workflow, and CSV export.</sub></p>
    </td>
  </tr>
</table>

---

## Live Demo & 1-Click Role Switcher

- **Live Application:** https://shadowguard-ai-5noz.onrender.com
- **API Health Probe:** https://shadowguard-ai-5noz.onrender.com/api/health

> [!NOTE]
> **Render Free-Tier Cold Start:** The live deployment runs on Render's free tier. After a period of inactivity, the first request may take ~30–50 seconds while the container spins up. On boot, ShadowGuard AI automatically executes `prisma db push` and an idempotent seed (`3` RBAC roles, `8` AI tools, `6` governance policies, `68` historical scan events across 30 days) so the platform always loads fully populated.

### Instant Evaluator Access (No Typing Required)

Use the **1-Click Evaluator Demo Switcher** directly on `/login` (or switch roles anytime from the sidebar). All seeded accounts share the password **`ShadowGuard@2026`**:

| Demo Role | Work Email | Password | Scope & RBAC Permissions |
| :--- | :--- | :--- | :--- |
| **CISO / Admin** | `ciso@enterprise.local` | `ShadowGuard@2026` | Full platform control: Executive Dashboard, Live Interceptor, Tool Registry status updates, Policies CRUD, Audit Logs + Forensic Reveal + Triage + CSV Export |
| **Security Analyst** | `analyst@enterprise.local` | `ShadowGuard@2026` | SOC Operations: Executive Dashboard, Live Interceptor, Tool Registry + Telemetry Sync, **Read-Only Policies** (`403` on writes), Audit Logs + Forensic Reveal + Triage |
| **Employee** | `employee@enterprise.local` | `ShadowGuard@2026` | Safe AI Workspace: Live Prompt Interceptor and **personal usage history only** (`403 Forbidden` enforced on Executive Dashboard, Policies, and Forensic Reveal APIs) |

---

## Multi-Layer DLP Engine & Core Capabilities

ShadowGuard AI replaces ineffective blanket domain bans with sub-50ms inline inspection and safe enablement:

| Capability | Implementation Details |
| :--- | :--- |
| **Layer 1 · Pattern, Regex & Luhn Engine** | Detects AWS Access Keys, Stripe/OpenAI/GitHub/Google API keys, JWTs, PEM Private Keys, DB connection URIs, Emails, Phones, SSNs, Indian PAN/Aadhaar, IBAN/bank references, financial figures, and **Luhn-validated** credit card numbers + multi-signature **Source Code heuristics**. |
| **Layer 2 · Shannon Entropy Scanner** | Computes bit entropy (`>= 4.25 bits/char`, mixed-class tokens `>= 20 chars`) to catch unknown proprietary API tokens or leaked credentials missed by static regexes. |
| **Layer 3 · Semantic Context Classifier** | Optional `GEMINI_API_KEY` semantic classification (`gemini-2.0-flash` with 3s fail-safe timeout) backed by a deterministic local classifier for M&A targets, unannounced revenue forecasts, and legal NDAs so the app runs 100% reliably offline. |
| **3 Real-Time Enforcement Verdicts** | **BLOCKED** (critical leak to Shadow AI — 0 bytes sent), **REDACTED & ALLOWED** (entities tokenized into `[REDACTED_API_KEY]`, `[REDACTED_SSN]`, etc. with side-by-side diff + simulated safe AI response), or **ALLOWED** (clean business prompt). |
| **Shadow AI Discovery & Tool Registry** | Tracks `Approved`, `Restricted`, and `Shadow` AI endpoints with employee counts, risk scores, exposure volume, **Simulate Telemetry Sync**, and live inline Admin status changes that immediately alter interceptor behavior. |
| **Dynamic Policy Engine (CRUD)** | Admin CRUD rules scoped by Target AI Tools (`ALL_UNAUTHORIZED`, `ALL`, or named tools), Data Categories, Department, Action (`BLOCK`, `REDACT`, `WARN`, `ALLOW`), Severity, and Compliance Tag — enforced live on the next prompt scan. |
| **Compliance Readiness Mapping** | Dynamically computes **GDPR**, **SOC 2**, **HIPAA**, and **EU AI Act** readiness scores from active governance policies, mitigated leaks, and open SOC incidents. |

---

## System Architecture

```mermaid
flowchart LR
    User["Employee / AI Prompt"] --> Gateway["Safe AI Gateway (JWT + RBAC)"]
    Gateway --> DLP["Multi-Layer DLP Engine (Regex + Luhn + Entropy + Semantic)"]
    DLP --> Policy["Dynamic Policy Evaluator (Active Rules + Tool Registry)"]
    Policy --> Block["BLOCKED (0 Bytes Transmitted)"]
    Policy --> Redact["REDACTED & ALLOWED (Safe Tokens + AI Response)"]
    Policy --> Allow["ALLOWED (Clean Prompt Forwarded)"]
    Block --> Audit["Tamper-Evident Audit Log (Prisma DB)"]
    Redact --> Audit
    Allow --> Audit
    Audit --> Dash["Live Executive Governance Dashboard & Compliance Scorecards"]
```

For full technical specifications, sequence diagrams, and entity relationships, see:
- [**System Architecture & DLP Sequence Diagrams**](docs/ARCHITECTURE.md)
- [**Database Schema & ER Diagram**](docs/DATABASE_SCHEMA.md)
- [**Executive Business Case Study & ROI Analysis**](docs/BUSINESS_CASE_STUDY.md)

---

## Answering the 4 Challenge Questions

| Official *Shadow AI Risk Scanner '26* Question | How ShadowGuard AI Solves It |
| :--- | :--- |
| **1. How can organizations identify which AI tools employees are using?** | The **Shadow AI Discovery & Tool Registry (`/tools`)** ingests browser extension and Secure Web Gateway proxy telemetry (**Simulate Telemetry Sync**), continuously discovering unmanaged AI domains (`ChatGPT`, `Perplexity`, `DeepSeek Web`, `Poe AI Hub`, etc.) alongside active employee counts, risk scores, and exposure volumes. |
| **2. How can sensitive business data be detected before it is shared?** | The **Live Prompt Interceptor (`/interceptor`)** scans every outbound prompt inline in `< 15ms` across three layers — **Regex + Luhn + Source Code heuristics**, **Shannon Entropy token scanning**, and **Semantic Context classification** — catching secrets, PII, financials, and confidential M&A language prior to transmission. |
| **3. How can AI usage policies be monitored and enforced?** | The **Policy Engine (`/policies`)** evaluates active rules in real time against each target tool's live Registry status (`APPROVED`, `RESTRICTED`, `SHADOW`), department scope, and detected data categories, enforcing `BLOCK`, `REDACT`, `WARN`, or `ALLOW` deterministically while persisting every decision to `/audit-logs`. |
| **4. How can leaders measure enterprise AI risks while encouraging responsible AI adoption?** | The **Executive Governance Dashboard (`/dashboard`)** tracks an **Enterprise AI Risk Score (0–100 gauge)** alongside **Safe AI Adoption Rate (%)** (clean + auto-redacted prompts safely completed), 30-day trends, department risk breakdowns, and live **GDPR / SOC 2 / HIPAA / EU AI Act** compliance scorecards. |

---

## Tech Stack, Testing & Local Quick Start

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, TypeScript, Tailwind CSS v3.4.17, Recharts, Lucide React, React Router v6 |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM v5.22, Zod, Helmet, Morgan, CORS |
| **Security & Auth** | Stateless JWT (`jsonwebtoken`), `bcryptjs` salted password hashing, Role-Based Access Control (`ADMIN`, `ANALYST`, `EMPLOYEE`) |
| **Database** | SQLite (`prisma/dev.db`) with self-healing `prisma db push` + idempotent seed on startup; PostgreSQL-ready via `DATABASE_URL` |
| **Testing & Deploy** | Vitest (`6/6` DLP unit tests passing), single-service Express + compiled SPA serving, Render Blueprint ([`render.yaml`](render.yaml)) |

### Run Locally in 60 Seconds

```bash
# 1. Clone the repository
git clone https://github.com/Tiku57/shadowguard-ai.git
cd shadowguard-ai

# 2. Install root, server, and client dependencies
npm run install:all

# 3. Configure environment variables
cp .env.example server/.env

# 4. Push Prisma schema and run idempotent seed (also runs automatically on boot)
npm run db:push && npm run db:seed

# 5. Start both API (http://localhost:4000) and Web UI (http://localhost:5173)
npm run dev
```

### Verify Unit Tests & Production Build

```bash
# Execute multi-layer DLP unit test suite (AWS/Stripe/DB URI, PII/Luhn, Financial/IBAN, Entropy, Clean)
npm test

# Compile TypeScript server and production React SPA bundle
npm run build

# Start single-service production server (serves API + SPA on PORT 4000)
npm start
```

<details>
<summary><strong>Project Directory Tree</strong></summary>

```text
shadowguard-ai/
├── client/                         # React + Vite + TypeScript + Tailwind CSS v3.4.17 SPA
│   ├── index.html                  # FOUC-free color-scheme bootstrap
│   └── src/
│       ├── components/             # Layout (RBAC sidebar + switcher), RiskBadge
│       ├── context/                # AuthContext (JWT), ThemeContext (Light/Dark sync)
│       ├── lib/                    # Typed apiFetch + CSV download helper
│       ├── pages/                  # Login, Dashboard, Interceptor, ToolsRegistry, Policies, AuditLogs
│       └── types/                  # Shared frontend TypeScript contracts
├── server/                         # Node.js + Express + TypeScript + Prisma API
│   ├── prisma/
│   │   ├── schema.prisma           # 5 models: User, AiTool, GovernancePolicy, PromptScanEvent, TelemetrySyncLog
│   │   └── seed.ts                 # CLI entrypoint for idempotent seed
│   └── src/
│       ├── db/                     # prisma client, idempotent seedService, self-healing bootstrap
│       ├── middleware/             # JWT authenticate + requireRole RBAC guard
│       ├── routes/                 # auth, interceptor, dashboard, tools, policies, auditLogs
│       ├── services/               # Multi-layer dlpEngine, dlpEngine.test.ts, policyEngine
│       └── index.ts                # Express API + /api/health + production SPA static server
├── docs/
│   ├── assets/                     # Custom banner.svg, logo.svg, and live Dark Mode screenshots
│   ├── ARCHITECTURE.md             # System architecture & DLP sequence diagrams
│   ├── DATABASE_SCHEMA.md          # ER diagram & PostgreSQL migration guide
│   └── BUSINESS_CASE_STUDY.md      # Breach cost, ROI vs blanket bans, 90-day rollout roadmap
├── render.yaml                     # Zero-friction single-service Render deployment blueprint
├── .env.example                    # Environment template (optional GEMINI_API_KEY)
└── package.json                    # Monorepo scripts (install:all, dev, build, start, test)
```

</details>

<details>
<summary><strong>REST API Endpoint Reference</strong></summary>

| Method | Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Readiness check returning DB status, Entry ID `SA-FYVGX`, and seeded counts |
| `POST` | `/api/auth/login` | Public | Email & `bcrypt` password login returning signed JWT |
| `POST` | `/api/auth/demo-login` | Public | 1-Click Demo Role Switcher (`ADMIN`, `ANALYST`, `EMPLOYEE`) |
| `GET` | `/api/auth/me` | Authenticated | Retrieve current authenticated session profile |
| `GET` | `/api/interceptor/presets` | Authenticated | Fetch the 4 anonymous 1-Click Demo Presets |
| `POST` | `/api/interceptor/analyze` | Authenticated | Run multi-layer DLP + live Policy evaluation, persist event, return verdict & diff |
| `GET` | `/api/dashboard/metrics` | `ADMIN`, `ANALYST` | Executive KPIs, 30-day time series, department risk, categories, compliance scorecards |
| `GET` | `/api/tools` | Authenticated | List discovered AI tools & telemetry sync logs |
| `PATCH` | `/api/tools/:id/status` | `ADMIN` | Change tool status (`APPROVED`, `RESTRICTED`, `SHADOW`) with instant live effect |
| `POST` | `/api/tools/telemetry-sync` | `ADMIN`, `ANALYST` | Simulate SWG proxy & browser extension discovery ingestion |
| `GET` | `/api/policies` | `ADMIN`, `ANALYST` | List all governance policies |
| `POST` / `PUT` / `DELETE` | `/api/policies[/:id]` | `ADMIN` | Full CRUD management for governance policies |
| `PATCH` | `/api/policies/:id/toggle` | `ADMIN` | Enable or pause a policy immediately |
| `GET` | `/api/audit-logs` | Authenticated | Searchable, filterable audit trail (masked by default; `EMPLOYEE` scoped to own history) |
| `GET` | `/api/audit-logs/:id/reveal` | `ADMIN`, `ANALYST` | Role-gated forensic reveal of raw original prompt & detailed findings |
| `PATCH` | `/api/audit-logs/:id/status` | `ADMIN`, `ANALYST` | SOC incident triage (`OPEN` → `INVESTIGATING` → `RESOLVED`) |
| `GET` | `/api/audit-logs/export` | Authenticated | Download filtered masked audit log as RFC 4180 CSV |

</details>

---

## Submission Deliverables Checklist

| Deliverable | Status | Link |
| :--- | :--- | :--- |
| **Working Enterprise Web Application** | Live & Verified | [https://shadowguard-ai-5noz.onrender.com](https://shadowguard-ai-5noz.onrender.com) |
| **GitHub Repository** | Public & Synced | [https://github.com/Tiku57/shadowguard-ai](https://github.com/Tiku57/shadowguard-ai) |
| **Technical Documentation & Quick Start** | Complete | [`README.md`](README.md) |
| **Architecture & DLP Sequence Diagrams** | Complete | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| **Database Schema & ER Diagram** | Complete | [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) |
| **Executive Business Case Study** | Complete | [`docs/BUSINESS_CASE_STUDY.md`](docs/BUSINESS_CASE_STUDY.md) |
| **Production Deployment Blueprint** | Verified on Render | [`render.yaml`](render.yaml) |

---

<div align="center">
  <img src="docs/assets/logo.svg" alt="ShadowGuard AI Emblem" width="44" height="44" />
  <br />
  <sub><strong>ShadowGuard AI</strong> · Built for <strong>Shadow AI Risk Scanner '26</strong> · Submission Entry ID: <code>SA-FYVGX</code></sub>
</div>
