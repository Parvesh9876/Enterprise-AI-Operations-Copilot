# EnterpriseFlow AI — Enterprise AI Operations Copilot

Full-stack AI operations copilot built for querying **PostgreSQL business data**, **internal policy documents (pgvector RAG)**, and a **simulated ERP REST API** through a single natural-language workspace.

> **Disclaimer:** All company records, policy documents, and ERP responses are fictional synthetic demo data. This is a portfolio MVP, not a production finance platform. Do not connect real customer data or expose unauthenticated endpoints publicly.

## Implemented Features (P0 MVP)
- **AI Workspace (`client/`):** React + Vite + Tailwind CSS v4 chat interface with conversation history, sample questions, structured SQL tables, clickable source citation chips, simulated ERP response cards, and expandable agent activity panels.
- **Safe Business Query Tool (`server/src/services/sql.service.js`):** Typed query-plan approach validated with `Zod` and compiled to fixed, parameterized SQL templates over allowlisted `analytics.*` views (`BIGINT` integer paise math, `report_user` read-only DB role).
- **RAG Pipeline (`server/src/services/document.service.js`, `retrieval.service.js`):** TXT and text-based PDF upload (max 5 MB), section-aware chunking, real local embeddings (`Xenova/all-MiniLM-L6-v2`, 384-dim via `@huggingface/transformers`), `pgvector` cosine similarity search filtered by authorized `READY` documents *before* retrieval, duplicate SHA-256 hash protection, and server-resolved citations.
- **Simulated ERP API (`server/src/routes/mockErp.js`):** Isolated `/mock-erp` endpoints clearly labeled `SIMULATED_ERP` with timeout and Zod response validation.
- **Bounded Agent Orchestrator (`server/src/services/agent.service.js`):** Groq SDK native tool calling, allowlisted tool registry, max 4 rounds / 6 tool calls per request, sanitized `tool_runs` audit logging, and strict citation ID validation.
- **Views:** AI Workspace, Knowledge Base, Data Explorer, ERP Sandbox, and Activity Logs.

## Project Structure
```text
Enterprise-AI-Operations-Copilot/
├── compose.yaml              # PostgreSQL 16 + pgvector
├── .env.example
├── docs/                     # Architecture, data dictionary, evaluation status
├── samples/                  # Synthetic policy docs & labeled questions
├── server/                   # Node.js + Express (ES modules)
│   ├── migrations/           # 001–005 SQL migrations + least-privilege roles
│   ├── scripts/              # migrate.js, seed.js, verify-db.js
│   ├── src/                  # routes, services, tools, schemas, config
│   └── tests/                # Node test runner unit tests
└── client/                   # React + Vite + Tailwind CSS v4
```

## Setup & Run Commands
1. **Configure environment:** Copy `.env.example` to `server/.env` and set a valid `GROQ_API_KEY`.
2. **Install dependencies:**
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
3. **Start PostgreSQL + pgvector** (requires Docker Desktop running):
   ```bash
   docker compose up -d
   ```
4. **Run migrations, seed synthetic data, and verify DB rules:**
   ```bash
   npm --prefix server run migrate
   npm --prefix server run seed
   npm --prefix server run verify:db
   ```
5. **Run unit tests:**
   ```bash
   npm --prefix server test
   ```
6. **Start backend and frontend:**
   ```bash
   npm --prefix server run dev
   npm --prefix client run dev
   ```
   Open `http://localhost:5173`. Upload `samples/finance-policy.txt` and `samples/inventory-policy.txt` in the **Knowledge Base** tab to enable policy RAG queries.

## Verified vs Pending
- **Verified:** All 14 backend unit tests pass (`npm --prefix server test`) and frontend builds cleanly (`npm --prefix client run build`).
- **Pending live verification:** Starting Docker Postgres + `pgvector`, running `migrate`/`seed`/`verify:db`, and running live Groq tool-calling tests once `GROQ_API_KEY` is configured. See [docs/evaluation.md](docs/evaluation.md).

## Known Limitations (P0)
- Single local demo user (no JWT auth or multi-tenant RBAC yet).
- Text-based PDFs only (no OCR for scanned PDFs).
- Typed query-plan SQL templates (not arbitrary free-form LLM SQL generation).
- Simulated ERP endpoints only (no real external integrations or payment actions).
