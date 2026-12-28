# ShadowGuard AI — Enterprise AI Governance & Real-Time DLP Platform

> **Challenge:** Shadow AI Risk Scanner '26  
> **Submission Entry ID:** `SA-FYVGX`  
> **Repository:** https://github.com/Tiku57/shadowguard-ai  
> **Live Demo URL:** https://shadowguard-ai-5noz.onrender.com  
> **Health Endpoint:** https://shadowguard-ai-5noz.onrender.com/api/health  
> **Hosting Note (Render Free Tier):** The live demo runs on Render's free tier; after a period of inactivity, the very first request may take ~30–50 seconds for cold-start spin-up. On boot, the server automatically runs `prisma db push` and an idempotent seed so the platform always loads populated with rich demo telemetry.

---

## Core Interception Statement

> ***"The moment my platform prevents confidential business data from reaching an unauthorised AI tool is when an employee submits a prompt containing credentials, PII, financial forecasts, or proprietary source code and ShadowGuard AI's sub-50ms multi-layer DLP gateway (Regex/Luhn, Shannon entropy, and semantic classification) intercepts the payload inline, evaluates active governance policies against the target tool's registry status, and either halts transmission with zero bytes leaving the perimeter or automatically redacts sensitive entities into neutral tokens while logging an immutable SOC audit alert."***

---

## Problem Statement

Enterprise employees are adopting consumer generative AI tools (`ChatGPT`, `Perplexity`, `DeepSeek`, `Claude`, browser extensions) far faster than security teams can govern them. Blanket bans routinely fail—pushing employees onto unmanaged personal devices—while unrestricted access exposes production API keys, proprietary source code, employee PII, and confidential M&A forecasts to third-party AI training pipelines.

**ShadowGuard AI** replaces binary "allow everything or block everything" approaches with **Safe AI Enablement**: continuous Shadow AI discovery, real-time inline prompt inspection, automatic entity redaction, dynamic policy governance, and regulatory compliance readiness.

### Answering the 4 Challenge Questions

| Challenge Question | How ShadowGuard AI Solves It |
| :--- | :--- |
| **1. How can organizations identify which AI tools employees are using?** | The **Shadow AI Discovery & Tool Registry (`/tools`)** ingests simulated Secure Web Gateway (SWG) and browser extension telemetry (**Simulate Telemetry Sync**), cataloging every detected AI tool (`Approved`, `Restricted`, or `Shadow / Unauthorized`) with active employee counts, risk scores, and exposure volumes. |
| **2. How can sensitive business data be detected before it is shared?** | The **Multi-Layer Real-Time DLP Engine** inspects every outbound prompt inline (< 15ms) across **Layer 1 (Regex + Luhn validation + Source Code heuristics)**, **Layer 2 (Shannon Entropy scanning for unknown secrets)**, and **Layer 3 (Semantic Context classification for M&A/financial/legal IP)** prior to upstream transmission. |
| **3. How can AI usage policies be monitored and enforced?** | The **Policy Engine (`/policies`)** provides live CRUD rules scoped by tool status (`ALL_UNAUTHORIZED`, `ALL`, or named tool), data category, and department. Policy edits, toggles, or tool status updates take effect immediately on the next prompt scan (`BLOCK`, `REDACT`, `WARN`, `ALLOW`) and log immutable alerts in `/audit-logs`. |
| **4. How can leaders measure enterprise AI risks while encouraging responsible AI adoption?** | The **Executive Governance Dashboard (`/dashboard`)** tracks an **Enterprise AI Risk Score (0–100 gauge)**, **Safe AI Adoption Rate (%)** (measuring safely enabled Clean + Auto-Redacted prompts), department risk breakdowns, 30-day trends, and dynamic **GDPR / SOC 2 / HIPAA / EU AI Act** compliance readiness scorecards. |

---

## Key Functional Modules

1. **Live Prompt Interceptor & Safe AI Gateway (`/interceptor`)**
   - Multi-layer DLP engine combining **Pattern/Regex + Luhn validation**, **Shannon Entropy scanning** for unknown high-randomness tokens, and **Semantic Classification** (optional `GEMINI_API_KEY` with deterministic local fallback).
   - **1-Click Demo Presets** (*Engineering Leak*, *Finance Leak*, *HR / PII Leak*, *Safe Marketing Prompt*) for instant evaluation.
   - Real-time enforcement returning **BLOCKED**, **REDACTED & ALLOWED** (side-by-side Original vs. Sanitized diff + simulated safe AI response), or **ALLOWED**.
   - Every scan persists immediately to the database, updates AI tool exposure metrics, and surfaces in the Audit Log and Dashboard.

2. **Executive Governance Dashboard (`/dashboard`)**
   - Enterprise AI Risk Score (0–100 gauge), Total Prompts Monitored, Sensitive Leaks Prevented, Shadow AI Tools Detected, and Safe AI Adoption Rate (%).
   - Interactive Recharts visualizations: 30-day Safe/Redacted/Blocked time series, Department Risk Breakdown (`Engineering`, `Finance`, `Marketing`, `HR`, `Sales`), and Top Sensitive Data Categories donut chart.
   - Dynamic **Compliance Readiness Panel** mapped to **GDPR**, **SOC 2**, **HIPAA**, and **EU AI Act**.

3. **Shadow AI Discovery & Tool Registry (`/tools`)**
   - Live inventory of discovered enterprise AI tools categorized as `Approved`, `Restricted`, or `Shadow / Unauthorized`.
   - Admins can change tool approval status inline and immediately alter Live Prompt Interceptor enforcement.
   - **Simulate Telemetry Sync** ingests realistic SWG proxy and browser extension logs to demonstrate continuous Shadow AI discovery.

4. **Policy Engine & Governance Rules (`/policies`)**
   - Full CRUD policy management for `ADMIN` users (read-only for `ANALYST`) with target AI tools, sensitive data categories, department scope, enforcement action (`BLOCK`, `REDACT`, `WARN`, `ALLOW`), severity, and compliance tag.
   - Policy edits and enable/disable toggles take effect immediately on the next prompt scan.

5. **Security Alerts & Audit Log (`/audit-logs`)**
   - Searchable, multi-filter audit trail displaying masked/redacted evidence snippets by default (raw secrets are never exposed in list views).
   - Role-gated **Reveal Details** forensic modal (`ADMIN` and `ANALYST` only), SOC triage workflow (`OPEN` → `INVESTIGATING` → `RESOLVED`), and **Filtered CSV Export**.

6. **Authentication & Role-Based Access Control (`/login`)**
   - JWT authentication with `bcryptjs` password hashing and strict RBAC (`ADMIN`, `ANALYST`, `EMPLOYEE`).
   - **1-Click Demo Role Switcher** on the login page and sidebar for effortless evaluation.

---

## Demo Credentials & RBAC Matrix

All seeded demo accounts use the password **`ShadowGuard@2026`** (or click any role button in the **1-Click Demo Role Switcher**):

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **CISO / Admin** | `ciso@enterprise.local` | `ShadowGuard@2026` | Full access: Executive Dashboard, Live Interceptor, Tool Registry status management, Policies CRUD, Audit Logs + Forensic Reveal + Triage |
| **Security Analyst** | `analyst@enterprise.local` | `ShadowGuard@2026` | Executive Dashboard, Live Interceptor, Tool Registry (read + telemetry sync), Read-only Policies, Audit Logs + Forensic Reveal + Triage |
| **Employee** | `employee@enterprise.local` | `ShadowGuard@2026` | Safe AI Gateway (Live Prompt Interceptor) and personal usage history only (`403` enforced on executive & admin endpoints) |

---

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS v3.4.17, Recharts, Lucide React, React Router v6
- **Backend:** Node.js, Express, TypeScript, Prisma ORM v5, Zod, Helmet, JWT, `bcryptjs`
- **Database:** SQLite (`prisma/dev.db`) with automatic self-healing `prisma db push` + idempotent seed on startup (cleanly swappable to PostgreSQL via `DATABASE_URL`)
- **Testing:** Vitest unit test suite covering the multi-layer DLP scanner

---

## Local Setup & Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/Tiku57/shadowguard-ai.git
cd shadowguard-ai

# 2. Install all workspace dependencies (root, server, client)
npm run install:all

# 3. Copy environment configuration
cp .env.example server/.env

# 4. Push database schema and run idempotent seed (also runs automatically on server boot)
npm run db:push
npm run db:seed

# 5. Start both API (http://localhost:4000) and Web UI (http://localhost:5173)
npm run dev
```

### Run Automated Tests & Production Build

```bash
# Run DLP Engine unit tests (Regex, Luhn, Shannon Entropy, Financial, Source Code)
npm test

# Build compiled server and React SPA bundle
npm run build

# Start single-service production server (serves API + compiled SPA on PORT 4000)
npm start
```

---

## Architecture & Submission Documentation

- [System Architecture & DLP Sequence Diagrams](./docs/ARCHITECTURE.md)
- [Database Schema & ER Diagram](./docs/DATABASE_SCHEMA.md)
- [Executive Business Case Study & ROI Analysis](./docs/BUSINESS_CASE_STUDY.md)

---

*Built for Shadow AI Risk Scanner '26 — Entry ID: `SA-FYVGX`.*
