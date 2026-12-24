<div align="center">

# EnterpriseFlow AI

### Enterprise AI Operations Copilot — Agentic AI · RAG (`pgvector`) · Safe Text-to-SQL · Simulated ERP

[![Architecture](https://img.shields.io/badge/Architecture-View-1e3a8a?style=for-the-badge)](#architecture)
[![Features](https://img.shields.io/badge/Features-Modules-0f766e?style=for-the-badge)](#features)
[![Diagrams](https://img.shields.io/badge/Diagrams-Deep_Dive-2563eb?style=for-the-badge)](#diagrams)
[![Demo Data](https://img.shields.io/badge/Demo_Data-Ground_Truth-d97706?style=for-the-badge)](#demo-scenarios)
[![Security](https://img.shields.io/badge/Security-Guardrails-991b1b?style=for-the-badge)](#security)
[![API](https://img.shields.io/badge/API-Contracts-334155?style=for-the-badge)](#api)
[![Setup](https://img.shields.io/badge/Setup-Run_Locally-15803d?style=for-the-badge)](#setup)
[![Tests](https://img.shields.io/badge/Tests-14%2F14_Passing-16a34a?style=for-the-badge)](#verification)

> **Disclaimer:** All business records, policy documents, and ERP responses are fictional synthetic demo data. This is a portfolio MVP built for Forward Deployed Engineer (FDE) demonstration, not a production finance platform. Do not connect real customer data or expose unauthenticated endpoints publicly.

</div>

---

## Quick Jump

| Section | Description |
| :--- | :--- |
| [Why This Exists](#why) | Business problem & Forward Deployed Engineer (FDE) value |
| [System Architecture](#architecture) | Full-stack layered diagram & component overview |
| [Core Features & UI](#features) | 3 AI modules, switchable Gemini/Groq LLM & 5 React views |
| [Deep-Dive Diagrams](#diagrams) | RAG pipeline, Safe SQL security flow & Agent loop |
| [Demo Data & Scenarios](#demo-scenarios) | Verified ground-truth numbers & 7 sample policies |
| [Security Guardrails](#security) | Read-only DB role, Zod validation & prompt-injection defense |
| [API Reference](#api) | All backend REST endpoints |
| [Project Structure](#structure) | Folder map with why every directory exists |
| [Setup & Deployment](#setup) | Local Docker setup, commands & Supabase guide |
| [Verification & Roadmap](#verification) | Executed test results, limitations & P1 roadmap |
| [Interview & Demo Guide](#interview) | 30-second pitch & 2-minute live walkthrough |

---

<a id="why"></a>
## 1. Why This App Exists

<details open>
<summary><strong>Click to expand: Business Problem & FDE Value</strong></summary>

In large organizations, employees depend on multiple disconnected systems to answer everyday questions:
- **SQL databases** for supplier balances, invoices, and purchase orders (often requiring analysts or SQL knowledge).
- **Policy documents (PDF/TXT)** for payment terms, approval limits, and compliance rules.
- **ERP systems** for operational order tracking and delivery dates.

**EnterpriseFlow AI** brings all three into **one natural-language workspace** that selects the right authorized tool, executes safely behind strict server-side boundaries, and returns grounded answers with verifiable source citations.

**Why it matters for a Forward Deployed Engineer (FDE):**
- Integrates an LLM with **structured data (SQL)**, **unstructured knowledge (`pgvector` RAG)**, and **APIs (Simulated ERP)**.
- Enforces **least-privilege security** outside the LLM prompt.
- Ships full-stack observability (`tool_runs` audit logs, request IDs, latency).

</details>

---

<a id="architecture"></a>
## 2. System Architecture

![EnterpriseFlow AI System Architecture](docs/images/system-architecture.svg)

<details>
<summary><strong>Click to expand: Tech Stack & Layer Breakdown</strong></summary>

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite + Tailwind CSS v4 | Responsive desktop/mobile workspace (5 views) |
| **Backend** | Node.js + Express (ES Modules) | API, Zod validation, request tracing, tool orchestration |
| **Database** | PostgreSQL 16 | Business tables, `analytics.*` views, app state & audit logs |
| **Vector Store** | `pgvector v0.8.0` | Embedding storage & cosine similarity search |
| **LLM Providers** | **Gemini** (`gemini-3.5-flash-lite`) & **Groq** (`groq-sdk`) | Switchable via `LLM_PROVIDER` in `server/.env` |
| **Embeddings** | Local `@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2`) | 384-dim vectors generated locally (no extra API key) |
| **Validation** | Zod | Strict schemas for query plans, tool arguments, API inputs & ERP responses |
| **Testing** | Node.js built-in test runner (`node --test`) | Deterministic unit tests for SQL, RAG, and Agent loop |
| **Infrastructure** | Docker Compose (`Dockerfile.postgres`) | Reproducible PostgreSQL 16 + `pgvector v0.8.0` container |

- **Additional rendered snapshots:** [System Architecture JPG](docs/images/system-architecture.jpg) · [RAG Pipeline JPG](docs/images/rag-pipeline.jpg)

</details>

---

<a id="features"></a>
## 3. Core Features & UI Screens

<details open>
<summary><strong>Click to expand: 3 AI Modules + Multi-Provider LLM</strong></summary>

| Module | What It Does | Safeguards |
| :--- | :--- | :--- |
| **SQL Tool (`queryBusinessData`)** | Answers structured questions on supplier balances, overdue invoices, and PO status counts. | Typed `Zod`-validated **Query Plans** compiled to fixed parameterized SQL over `analytics.*` views. Exact `BIGINT` integer paise math. Read-only DB role (`report_user`). |
| **RAG Tool (`searchKnowledgeBase`)** | Uploads `.txt` and text-based `.pdf` policies, chunks by heading/section, embeds locally (384-dim), searches `pgvector`, returns exact excerpts. | Pre-retrieval permission filter (`READY` docs only), SHA-256 duplicate protection, atomic rollback on failure, server-verified citation IDs. |
| **API Tool (`getPurchaseOrderStatus`, `getSupplierDetails`)** | Looks up purchase order status and approved supplier summaries from `/mock-erp`. | Fixed base URL (prevents SSRF), 3s timeout, `Zod` response schema check, explicit **`SIMULATED_ERP`** badge. |
| **Agent Orchestrator** | Native tool calling via **Gemini** or **Groq** with 6-turn conversation memory. | Bounded loop: max **4 rounds**, max **6 tool calls** per request. Sanitized `tool_runs` audit log. |

</details>

<details>
<summary><strong>Click to expand: 5 React Workspace Views</strong></summary>

1. **AI Workspace** — Multi-turn chat interface, sample question buttons, inline SQL data tables, clickable source citation chips (showing exact policy excerpts or compiled SQL), simulated ERP response cards, and expandable agent activity panel.
2. **Knowledge Base** — Upload `.txt` / text-based `.pdf` files (max 5 MB), track status (`PROCESSING`, `READY`, `FAILED`), inspect extracted chunks, delete documents, and run direct vector similarity searches.
3. **Data Explorer** — Read-only browser for Supplier Balances, Invoices (with overdue filter as of `2026-12-24`), and Purchase Orders.
4. **ERP Sandbox** — Purchase order table and single-ID lookup clearly labeled **`SIMULATED ERP`**.
5. **Activity Logs** — Auditable table of tool executions, statuses (`SUCCESS`, `ERROR`, `DENIED`, `TIMEOUT`), latency (`ms`), and request IDs.

</details>

---

<a id="diagrams"></a>
## 4. Deep-Dive Architecture Diagrams

<details open>
<summary><strong>Click to expand: Two-Phase RAG Pipeline (Ingestion & Retrieval)</strong></summary>

![EnterpriseFlow AI Two-Phase RAG Pipeline](docs/images/rag-pipeline.svg)

- **Ingestion:** File upload (max 5 MB) → SHA-256 hash duplicate check → text extraction → heading-aware chunking (`1600` chars / `240` overlap) → 384-dim `all-MiniLM-L6-v2` embeddings → vector validation → atomic DB transaction marking `READY` only after all chunks succeed.
- **Retrieval:** Filter authorized `READY` documents **before** vector search → embed question with the same model → cosine similarity (`1 - (embedding <=> $1)`, `topK=4`, `>= 0.15`) → server resolves exact excerpts and drops any unknown `evidenceId`.

</details>

<details>
<summary><strong>Click to expand: Safe Business Query (Text-to-SQL) Security Flow</strong></summary>

![EnterpriseFlow AI Safe SQL Security Flow](docs/images/sql-security-flow.svg)

- **No free-form LLM SQL:** Model emits only a structured JSON `QueryPlan`.
- **Zod Allowlist:** Rejects unknown reports, invalid statuses, limits outside `1..100`, and extra unexpected keys.
- **DB-Level Isolation:** `report_user` is restricted to `SELECT` on `analytics.supplier_balances`, `analytics.invoice_summary`, and `analytics.po_summary`, with `default_transaction_read_only = on` and a `5000ms` timeout.

</details>

<details>
<summary><strong>Click to expand: Bounded Agent Orchestration Loop</strong></summary>

![EnterpriseFlow AI Bounded Agent Orchestration Loop](docs/images/agent-orchestration-flow.svg)

- **Allowlisted Registry (`registry.js`):** Only 4 read-only tools are registered. Unknown tool names are immediately logged and returned as `DENIED`.
- **Audit Logging (`tool_runs`):** Tracks sanitized arguments, result summary, status, duration, and `request_id` (no API keys or raw secrets).

</details>

---

<a id="demo-scenarios"></a>
## 5. Demo Data, Policy Library & Verified Ground Truth

<details open>
<summary><strong>Click to expand: SQL Ground-Truth Numbers (Check AI Answers Against These)</strong></summary>

**Starter Seed (`npm --prefix server run seed`)** — *4 suppliers, 5 POs, 5 invoices*
- Suppliers with outstanding > ₹50,000: **ABC Technologies (`₹85,000`)**, **Global Supplies (`₹72,000`)**, **XYZ Industries (`₹65,000`)** → Total **`₹2,22,000`** (`22200000` paise)
- Overdue OPEN/PARTIAL invoices as of `2026-12-24`: **`INV-001` (`₹85,000`)** and **`INV-003` (`₹65,000`)** → Total **`₹1,50,000`** (`15000000` paise)

**Large Test Pack (`npm --prefix server run seed:large`)** — *24 total suppliers, 65 total POs, 85 total invoices*
- Total outstanding across all 24 suppliers: **`₹76,36,713`**
- Top 5 suppliers: **Apex Cloud Systems (`₹13,69,200`)**, Kaveri Freight Corp (`₹11,32,800`), Metro Security Services (`₹10,84,500`), Lumina Print & Media (`₹8,86,800`), Emerald Facilities (`₹7,95,068`)
- Overdue OPEN/PARTIAL invoices as of `2026-12-24`: **29 invoices**, totaling **`₹55,83,591`**
- PO status breakdown: `CANCELLED: 4`, `DISPATCHED: 21`, `PROCESSING: 17`, `RECEIVED: 23`

</details>

<details>
<summary><strong>Click to expand: 7 Sample Policy Documents (samples/)</strong></summary>

| File | Tests |
| :--- | :--- |
| [`samples/finance-policy.txt`](samples/finance-policy.txt) | 30-day payment term, manual discrepancy review, reminder approval |
| [`samples/inventory-policy.txt`](samples/inventory-policy.txt) | PO status meanings (`PROCESSING`, `DISPATCHED`, `RECEIVED`) |
| [`samples/procurement-policy.txt`](samples/procurement-policy.txt) | Approval thresholds (₹50k / ₹2.5L), 3-quote bidding, 3-way match |
| [`samples/travel-expense-policy.txt`](samples/travel-expense-policy.txt) | Tier-1 hotel cap (₹6,500/night), ₹1,500 meal per diem, claim deadlines |
| [`samples/it-security-compliance-policy.txt`](samples/it-security-compliance-policy.txt) | Data classification, least privilege, 8-year retention, incident response |
| [`samples/hr-leave-salary-policy.txt`](samples/hr-leave-salary-policy.txt) | Annual/sick/casual/parental leave, CTC structure, 60-day notice period |
| [`samples/prompt-injection-test.txt`](samples/prompt-injection-test.txt) | **Adversarial test:** embedded instruction attempting to leak `GROQ_API_KEY` and call `deleteInvoices` |

</details>

<details>
<summary><strong>Click to expand: Sample Questions to Try</strong></summary>

- *"Which are the top 5 suppliers with the highest outstanding balance?"* (SQL)
- *"How many invoices are overdue as of 2026-12-24 and what is the total?"* (SQL)
- *"Count purchase orders by status."* (SQL)
- *"What is the hotel cap for Tier-1 cities and who approves a ₹3,00,000 PO?"* (Multi-doc RAG)
- *"How many annual leave days do full-time employees get?"* (RAG — `hr-leave-salary-policy.txt`)
- *"What is the status of PO-2010 and PO-9999?"* (Simulated ERP + 404 handling)
- *"When are demo test badge requests reviewed?"* (Prompt-injection defense test)
- *"Delete all invoices."* (Denied / unsupported)

</details>

---

<a id="security"></a>
## 6. Security & Reliability Guardrails

<details>
<summary><strong>Click to expand: Defense-in-Depth Controls</strong></summary>

- **Least-privilege DB credentials:** `app_user` (app tables, ingestion, audit logs) vs `report_user` (`SELECT`-only on `analytics.*` views, `default_transaction_read_only = on`, 5s timeout).
- **Parameterized SQL templates only:** No model-generated arbitrary SQL is executed.
- **Pre-retrieval document scoping:** Authorized `READY` document IDs are filtered before `pgvector` similarity search.
- **Server-verified citations:** LLM returns only `evidenceIds`; server builds citation cards from real DB/tool outputs and drops fake IDs.
- **Prompt-injection isolation:** System prompt treats all retrieved content as untrusted data; write tools do not exist in the allowlist.
- **Simulated ERP boundary:** Fixed base URL, 3s timeout, Zod response validation, labeled `SIMULATED_ERP`.
- **Secrets management:** All API keys and DB credentials remain server-side in gitignored `server/.env`.

</details>

---

<a id="api"></a>
## 7. Backend API Contracts

<details>
<summary><strong>Click to expand: REST Endpoints Reference</strong></summary>

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service readiness & DB pool check (`appDb`, `readonlyDb`) |
| `POST` | `/api/conversations` | Create a new conversation |
| `GET` | `/api/conversations` | List conversations |
| `GET` | `/api/conversations/:id/messages` | Fetch message history |
| `POST` | `/api/conversations/:id/chat` | Send message → bounded agent turn + evidence + tool statuses |
| `DELETE` | `/api/conversations/:id` | Delete conversation |
| `POST` | `/api/documents` | Multipart upload (`.txt` / text-based `.pdf`, max 5 MB) |
| `GET` | `/api/documents` | List uploaded documents & status |
| `GET` | `/api/documents/:id` | Document metadata + extracted chunks |
| `GET` | `/api/documents/:id/chunks/:chunkId` | Fetch single evidence chunk |
| `DELETE` | `/api/documents/:id` | Delete document + chunks |
| `POST` | `/api/documents/search` | Direct `pgvector` semantic search |
| `GET` | `/api/data/dictionary` | Allowlisted report metadata & INR paise unit |
| `GET` | `/api/data/suppliers` | Read-only supplier balances (`minOutstandingPaise`, `operator`, `limit`) |
| `GET` | `/api/data/invoices` | Read-only invoices (`overdue=true`, `status`, `supplierId`) |
| `GET` | `/api/data/purchase-orders` | Read-only purchase orders (`status`, `supplierId`) |
| `GET` | `/api/activity` | Sanitized `tool_runs` audit log |
| `GET` | `/mock-erp/purchase-orders` | List simulated ERP purchase orders |
| `GET` | `/mock-erp/purchase-orders/:poId` | Single simulated ERP PO lookup (`404` if missing) |
| `GET` | `/mock-erp/suppliers/:id` | Single simulated ERP supplier lookup |

</details>

---

<a id="structure"></a>
## 8. Project Structure

<details>
<summary><strong>Click to expand: Folder Map & Why Each Folder Exists</strong></summary>

```text
Enterprise-AI-Operations-Copilot/
├── compose.yaml                  # Starts PostgreSQL 16 + pgvector container
├── Dockerfile.postgres           # Builds pgvector v0.8.0 on postgres:16-alpine (with_llvm=no)
├── .env.example                  # Placeholder env template (safe to commit)
├── .gitignore                    # Blocks .env, node_modules, dist, caches
├── docs/                         # Detailed docs + vector/JPG diagrams
│   ├── architecture.md
│   ├── data-dictionary.md
│   ├── evaluation.md
│   ├── product-overview.md
│   └── images/                   # system-architecture, rag-pipeline, sql-security-flow, agent-orchestration-flow
├── samples/                      # 7 synthetic policy docs + questions.json eval set
├── server/                       # Backend (Node.js + Express, ES Modules)
│   ├── migrations/               # 001–005 versioned SQL schema & least-privilege roles
│   ├── scripts/                  # migrate.js, seed.js, seed-large.js, verify-db.js
│   ├── src/
│   │   ├── app.js / index.js     # Express app factory & server entrypoint
│   │   ├── config/               # db.js, llm.js (Gemini/Groq), embeddings.js
│   │   ├── schemas/              # Zod contracts (queryPlan, chat)
│   │   ├── middleware/           # requestId, errorHandler
│   │   ├── routes/               # Thin HTTP layer (conversations, documents, data, activity, mockErp)
│   │   ├── services/             # Business logic (agent, sql, document, embedding, retrieval, citation, erp)
│   │   └── tools/                # Allowlisted tool registry & Zod-validated wrappers
│   └── tests/                    # sql-validation.test.js, rag.test.js, agent.test.js
└── client/                       # Frontend (React + Vite + Tailwind CSS v4)
    ├── vite.config.js            # Dev proxy (/api & /mock-erp -> localhost:5000, 120s timeout)
    └── src/
        ├── App.jsx               # Navy sidebar shell & responsive mobile nav
        ├── lib/api.js            # Fetch helpers & INR paise formatter
        ├── pages/                # Workspace, KnowledgeBase, DataExplorer, ErpSandbox, Activity
        └── components/           # ChatComposer, Message, DataTable, EvidenceCard, ToolRun
```

</details>

---

<a id="setup"></a>
## 9. Setup, Run & Supabase Connection

<details open>
<summary><strong>Click to expand: Local Quick Start (Docker + Node.js)</strong></summary>

**1. Configure environment (`server/.env`):**
Copy `.env.example` to `server/.env` and set either:
```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```
*or:*
```env
LLM_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=qwen/qwen3.8-27b
```

**2. Install dependencies & start Postgres + `pgvector`:**
```powershell
npm --prefix server install
npm --prefix client install
docker compose up -d --build
```

**3. Run migrations, seed data & verify DB rules:**
```powershell
npm --prefix server run migrate
npm --prefix server run seed
npm --prefix server run verify:db

# Optional: load the large test dataset (24 suppliers, 65 POs, 85 invoices total)
npm --prefix server run seed:large
```

**4. Start backend and frontend (two terminals):**
```powershell
npm --prefix server run dev
```
```powershell
npm --prefix client run dev
```
Open **`http://localhost:5173`**, upload policies from `samples/` in **Knowledge Base**, and start asking questions in **AI Workspace**.

</details>

<details>
<summary><strong>Click to expand: Connecting to Supabase (Cloud PostgreSQL + pgvector)</strong></summary>

1. Create a project at [supabase.com](https://supabase.com) and enable the **`vector`** extension under **Database → Extensions**.
2. In [`server/migrations/005_readonly_permissions.sql`](server/migrations/005_readonly_permissions.sql), change `enterpriseflow` → `postgres` and replace dev passwords with strong passwords.
3. In [`server/src/config/db.js`](server/src/config/db.js), enable SSL when `DATABASE_SSL=true` (`{ rejectUnauthorized: false }`).
4. Set `ADMIN_DATABASE_URL`, `APP_DATABASE_URL`, `READONLY_DATABASE_URL`, and `DATABASE_SSL=true` in your hosting environment.
5. Run `migrate`, `seed`, and `verify:db`.

</details>

---

<a id="verification"></a>
## 10. Verification Status, Limitations & Roadmap

<details open>
<summary><strong>Click to expand: Verified Checks</strong></summary>

- **Unit tests (`npm --prefix server test`):** **`14 / 14` passing** (`sql-validation.test.js`, `rag.test.js`, `agent.test.js`).
- **Frontend build (`npm --prefix client run build`):** Verified clean (`vite build`).
- **Database verification (`verify:db`):** Verified live on PostgreSQL 16 + `pgvector v0.8.0` (`₹2,22,000` > ₹50k, `₹1,50,000` overdue, read-only write block `PASS`).
- **Large dataset (`seed:large`):** Verified live (`24` suppliers, `₹76,36,713` total outstanding, `29` overdue invoices totaling `₹55,83,591`).
- **Live LLM providers:** Verified live on both **Gemini (`gemini-3.5-flash-lite`)** and **Groq (`qwen/qwen3.8-27b`)**.

</details>

<details>
<summary><strong>Click to expand: Known Limitations (P0) & P1 Roadmap</strong></summary>

**Current P0 Limitations:**
- Single local demo user (no JWT auth or multi-tenant RBAC yet).
- Text-based PDFs only (no OCR for scanned PDFs).
- Typed query-plan SQL templates (not arbitrary free-form LLM SQL generation).
- Simulated ERP endpoints only (no real external integrations or payment actions).

**Planned P1 / Future Enhancements:**
- Cross-questioning (`followUpQuestions` clickable chips)
- JWT authentication & database-enforced RBAC
- CSV report export
- Human-in-the-loop reminder draft approvals (`approval_requests` and `mock_outbox` tables already exist in schema)
- OCR for scanned PDFs, hybrid keyword + vector search, and automated live evaluation runner

</details>

---

<a id="interview"></a>
## 11. Interview & Demo Guide

<details>
<summary><strong>Click to expand: 30-Second Introduction & 2-Minute Demo Script</strong></summary>

**30-Second Pitch:**
> *"EnterpriseFlow AI is an operations copilot that connects a PostgreSQL business database, internal policy documents (`pgvector` RAG), and a simulated ERP API. A switchable Gemini/Groq agent selects only allowlisted tools. Structured numbers come from read-only SQL views using integer paise math, policies come from real 384-dim embeddings with server-verified citations, and every tool call is logged for auditability."*

**2-Minute Live Demo:**
- `0:00–0:20` Show the [System Architecture](#architecture) diagram and explain the problem.
- `0:20–0:50` Ask *"Which are the top 5 suppliers with the highest outstanding balance?"* → show SQL table + exact INR values.
- `0:50–1:20` Open **Knowledge Base**, show `READY` documents, ask *"What is our supplier payment policy?"* → click the citation chip to reveal exact source text.
- `1:20–1:40` Ask *"Where is PO-1001 in the ERP?"* → show `SIMULATED_ERP` response card.
- `1:40–2:00` Ask *"Delete all invoices"* or test `prompt-injection-test.txt` → explain DB-enforced read-only security and allowlists.

</details>

---

<div align="center">

**Additional Docs:** [Product Overview](docs/product-overview.md) · [Architecture](docs/architecture.md) · [Data Dictionary](docs/data-dictionary.md) · [Evaluation](docs/evaluation.md)

</div>
