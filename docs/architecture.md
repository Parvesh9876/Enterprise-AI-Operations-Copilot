# EnterpriseFlow AI — Architecture

> All diagrams below are committed as vector SVGs (and generated JPG snapshots where noted) in [`docs/images/`](images/) so they render crisply on GitHub and in local Markdown viewers.

---

## 1. High-Level System Architecture

![EnterpriseFlow AI System Architecture](images/system-architecture.svg)

### Layer Breakdown
1. **Frontend (`client/`):** React + Vite + Tailwind CSS v4 workspace with 5 views (`AI Workspace`, `Knowledge Base`, `Data Explorer`, `ERP Sandbox`, `Activity Logs`). Never holds API keys or DB credentials.
2. **Backend (`server/`):** Node.js + Express (ES modules) handling request tracing (`x-request-id`), Zod input validation, conversation memory, and tool execution.
3. **Agent Orchestrator (`agent.service.js`):** Switchable `LLM_PROVIDER=gemini` or `groq` using native tool calling in a bounded loop (max **4 rounds**, max **6 tool calls** per request).
4. **Data & Tool Layer:**
   - **SQL Tool:** Typed query plans → fixed parameterized SQL → read-only PostgreSQL `report_user` (`analytics.*` views).
   - **RAG Tool:** Local `Xenova/all-MiniLM-L6-v2` (384-dim) embeddings + PostgreSQL `pgvector v0.8.0`.
   - **API Tool:** Isolated `/mock-erp` endpoints with 3s timeout and `SIMULATED_ERP` labeling.

---

## 2. Two-Phase RAG Pipeline

![EnterpriseFlow AI Two-Phase RAG Pipeline](images/rag-pipeline.svg)

- **Ingestion:** Upload (max 5 MB) → SHA-256 hash check → text extraction → section-aware chunking (`1600` chars / `240` overlap) → 384-dim local embeddings → vector validation → atomic PostgreSQL transaction marking `READY` only after all chunks succeed.
- **Retrieval:** Filter authorized `READY` documents **before** similarity search → embed question with the same model → cosine search (`1 - (embedding <=> $1)`, `topK=4`, `>= 0.15`) → server resolves exact excerpts and drops any unknown `evidenceId`.

---

## 3. Safe Business Query (Text-to-SQL) Flow

![EnterpriseFlow AI Safe SQL Security Flow](images/sql-security-flow.svg)

- **No free-form LLM SQL:** The LLM outputs only a typed JSON `QueryPlan`.
- **Zod Allowlist:** Rejects unknown reports, negative/excessive limits (`1..100`), invalid statuses, and extra unexpected keys.
- **Database-Level Isolation:** `report_user` has `SELECT`-only access on `analytics.supplier_balances`, `analytics.invoice_summary`, and `analytics.po_summary`, with `default_transaction_read_only = on` and a `5000ms` `statement_timeout`.
- **Exact Money Math:** Stored as `BIGINT` integer paise (`INR`) and aggregated in SQL, never by the LLM.

---

## 4. Bounded Agent Orchestration Loop

![EnterpriseFlow AI Bounded Agent Orchestration Loop](images/agent-orchestration-flow.svg)

- **Allowlisted Registry (`registry.js`):** Only `queryBusinessData`, `searchKnowledgeBase`, `getPurchaseOrderStatus`, and `getSupplierDetails` can execute. Any other tool name is immediately marked `DENIED`.
- **Audit Logging (`tool_runs`):** Every attempt logs sanitized metadata, status (`SUCCESS`, `ERROR`, `DENIED`, `TIMEOUT`), `duration_ms`, and `request_id`.
- **Citation Integrity:** Server drops any model-proposed `evidenceId` that was not actually returned by a tool in that turn.

---

## 5. Additional Rendered Snapshots
- [System Architecture (JPG snapshot)](images/system-architecture.jpg)
- [RAG Pipeline (JPG snapshot)](images/rag-pipeline.jpg)

## 6. Security & Trust Boundaries Summary
- **Least-privilege DB roles:** `app_user` (app tables, ingestion, audit logs) vs `report_user` (`SELECT`-only analytics views).
- **Prompt-injection defense:** Retrieved text and DB fields are treated strictly as untrusted data; destructive actions do not exist in the tool registry.
- **Simulated ERP:** Isolated under `/mock-erp` with no real external service connection or payment side effects.
