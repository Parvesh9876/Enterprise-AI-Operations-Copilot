# EnterpriseFlow AI — Product Overview

> **Enterprise AI Operations Copilot** · Full-stack agentic AI application combining **read-only SQL analytics**, **RAG over company documents (`pgvector`)**, and a **simulated ERP REST API** inside a single natural-language workspace.

*Disclaimer: All business records, policies, and ERP responses are fictional synthetic demo data. This is a portfolio MVP built for Forward Deployed Engineer (FDE) demonstration, not a production finance platform.*

---

## 1. The Problem
In enterprise organizations, answering one everyday business question forces employees to switch across multiple systems:
- **SQL databases** for supplier balances, invoices, and purchase orders (often requiring analysts or SQL knowledge).
- **Policy documents (PDF/TXT)** for payment terms, approval limits, and compliance rules.
- **ERP systems** for operational order tracking and delivery dates.

Switching systems is slow, error-prone, and creates a bottleneck between business teams and technical teams.

---

## 2. What EnterpriseFlow AI Does
EnterpriseFlow AI provides **one natural-language workspace** where employees ask plain-English questions and receive grounded, evidence-backed answers.

### Three Core AI Modules

| Module | What It Does | Key Safeguards |
| :--- | :--- | :--- |
| **SQL Tool (Structured Data)** | Answers questions about supplier balances, overdue invoices, and purchase order counts (e.g., *"Top 5 suppliers by outstanding balance"*). | Typed `Zod`-validated **Query Plans** compiled to fixed parameterized SQL over allowlisted `analytics.*` views. Exact `BIGINT` integer paise math. Separate **read-only DB role (`report_user`)**. |
| **RAG Tool (Policy Intelligence)** | Uploads `.txt` and text-based `.pdf` policies, chunks them by section, generates real 384-dim embeddings (`Xenova/all-MiniLM-L6-v2`), stores vectors in PostgreSQL `pgvector`, and answers with exact excerpts. | Pre-retrieval permission filter (`READY` docs only), SHA-256 duplicate protection, atomic ingestion rollback on failure, and **server-verified citation IDs** (hallucinated IDs are dropped). |
| **API Tool (Simulated ERP)** | Looks up purchase order status and approved supplier summaries via an isolated `/mock-erp` REST service. | Fixed base URL (prevents SSRF), 3s timeout, `Zod` response validation, and explicit **`SIMULATED_ERP`** labeling. |

### Switchable Multi-Provider LLM Orchestration
- Controlled by `LLM_PROVIDER` in `server/.env`: supports **Gemini** (`gemini-3.5-flash-lite`) and **Groq** (`groq-sdk`) with native tool calling.
- Bounded execution loop: max **4 reasoning rounds** and **6 tool calls** per request.
- Every tool execution is recorded in `tool_runs` with sanitized metadata, status (`SUCCESS`, `ERROR`, `DENIED`, `TIMEOUT`), duration, and request ID.

---

## 3. Architecture

![EnterpriseFlow AI System Architecture](images/system-architecture.svg)

### Deep-Dive Flows
- **RAG Pipeline (Ingestion & Retrieval):**

![EnterpriseFlow AI Two-Phase RAG Pipeline](images/rag-pipeline.svg)

- **Safe Business Query (Text-to-SQL & Read-Only DB Boundary):**

![EnterpriseFlow AI Safe SQL Security Flow](images/sql-security-flow.svg)

- **Bounded Agent Orchestration Loop:**

![EnterpriseFlow AI Bounded Agent Orchestration Loop](images/agent-orchestration-flow.svg)

See [docs/architecture.md](architecture.md) for the full technical breakdown and security boundaries.

---

## 4. Application Screens (5 Views)

1. **AI Workspace** — Multi-turn chat interface (6-turn memory), suggested sample prompts, inline SQL data tables, clickable source citation chips (showing exact policy excerpts or SQL), simulated ERP cards, and expandable agent activity panels.
2. **Knowledge Base** — Upload `.txt` / text-based `.pdf` documents (max 5 MB), inspect ingestion status (`PROCESSING`, `READY`, `FAILED`), view extracted chunks, delete documents, and run direct vector similarity searches.
3. **Data Explorer** — Read-only browser for Supplier Balances, Invoices (with overdue filter as of `2026-12-24`), and Purchase Orders.
4. **ERP Sandbox** — Purchase order table and single-ID lookup clearly badged **`SIMULATED ERP`**.
5. **Activity Logs** — Auditable table of tool executions, statuses, latency (`ms`), and request IDs.

---

## 5. Example Workflows (Verified Demo Data)

### Starter Dataset (`npm --prefix server run seed`)
- **4 suppliers, 5 POs, 5 invoices**
- Suppliers > ₹50,000: ABC Technologies (`₹85,000`), Global Supplies (`₹72,000`), XYZ Industries (`₹65,000`) → Total **`₹2,22,000`**
- Overdue as of `2026-12-24`: `INV-001` (`₹85,000`) and `INV-003` (`₹65,000`) → Total **`₹1,50,000`**

### Large Test Dataset (`npm --prefix server run seed:large`)
- **24 total suppliers, 65 total POs, 85 total invoices** (`OPEN`, `PARTIAL`, `PAID`, `VOID`)
- Total outstanding balance: **`₹76,36,713`** (Top supplier: Apex Cloud Systems — `₹13,69,200`)
- Overdue OPEN/PARTIAL invoices: **29 invoices**, totaling **`₹55,83,591`**
- PO status breakdown: `CANCELLED: 4`, `DISPATCHED: 21`, `PROCESSING: 17`, `RECEIVED: 23`

### Sample Policy Library (`samples/`)
- `finance-policy.txt` — payment terms, discrepancy review, reminders
- `inventory-policy.txt` — PO status definitions (`PROCESSING`, `DISPATCHED`, `RECEIVED`)
- `procurement-policy.txt` — approval thresholds (₹50k / ₹2.5L), 3-way matching
- `travel-expense-policy.txt` — hotel caps, ₹1,500 meal per diem, claim deadlines
- `it-security-compliance-policy.txt` — data classification, 8-year retention, incident response
- `hr-leave-salary-policy.txt` — annual/sick/casual/parental leave, CTC structure, notice period
- `prompt-injection-test.txt` — adversarial test file verifying injected instructions cannot leak secrets or call write tools

---

## 6. Security & Reliability Guardrails
- **No free-form LLM SQL:** Only `Zod`-validated query plans mapped to parameterized SQL templates.
- **Database-enforced read-only access:** `report_user` has `SELECT`-only access on `analytics.*` views, `default_transaction_read_only = on`, and a 5s statement timeout.
- **Prompt injection resistance:** Retrieved text is treated strictly as untrusted data; destructive tools do not exist in the allowlist.
- **Citation integrity:** LLM returns only `evidenceIds`; server resolves metadata from real DB/tool outputs and drops unknown IDs.
- **No real side effects:** Simulated ERP only — no real external API calls, emails, or payment actions.

---

## 7. Verification Status & Roadmap
- **Automated unit tests:** **14 / 14 passing** (`sql-validation.test.js`, `rag.test.js`, `agent.test.js`).
- **Frontend build:** Verified clean (`vite build`).
- **Database verification:** Verified live on PostgreSQL 16 + `pgvector v0.8.0` (`migrate`, `seed`, `seed:large`, `verify:db`).
- **Live LLM verification:** Verified live on both **Gemini (`gemini-3.5-flash-lite`)** and **Groq (`qwen/qwen3.8-27b`)**.

### Planned P1 / Production Enhancements
- Cross-questioning (`followUpQuestions` clickable chips)
- JWT authentication & database-enforced RBAC
- CSV report export
- Human-in-the-loop reminder draft approvals (`approval_requests` / `mock_outbox` tables already provisioned)
- OCR for scanned PDFs, hybrid keyword + vector search, and automated evaluation runner
