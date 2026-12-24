# EnterpriseFlow AI — Architecture

```text
React Enterprise Workspace (Vite + Tailwind CSS)
                │
           HTTP / JSON
                │
    Express Backend (ES Modules)
                │
   Agent Orchestrator (Groq SDK)
   max 4 rounds · max 6 tool calls
     /          │           \
SQL Tool     RAG Tool     ERP Tool
   │            │            │
Read-only    Local MiniLM   Mock REST
DB pool      + pgvector     /mock-erp
   │            │
PostgreSQL + pgvector
```

## Security & Trust Boundaries
- **Least-privilege DB roles:** `APP_DATABASE_URL` (`app_user`) manages app tables, document ingestion, and audit logs. `READONLY_DATABASE_URL` (`report_user`) has `SELECT`-only privileges on `analytics.*` views with `default_transaction_read_only = on` and a 5s `statement_timeout`.
- **Typed Query Plans (No free-form SQL):** The LLM proposes a structured `QueryPlan` validated with `Zod`. The server compiles it to fixed, parameterized SQL templates against allowlisted views.
- **Server-resolved citations:** The LLM only proposes `evidenceIds`. The server drops any ID not present in the current turn's authorized tool results.
- **Prompt injection defense:** System prompts treat all retrieved document and tool data as untrusted data; tool permissions and DB boundaries are enforced outside the LLM.
- **Simulated ERP:** Isolated under `/mock-erp` with `SIMULATED_ERP` labels and strict 3s request timeouts. No real external API or payment action exists.
