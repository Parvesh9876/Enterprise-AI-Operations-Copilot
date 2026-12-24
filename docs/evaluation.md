# Evaluation & Test Status

## Automated Unit Tests (Executed & Passing)
Run with:
```bash
npm --prefix server test
```
Current result: **14 / 14 passing** across:
- `server/tests/sql-validation.test.js` (8 tests): parameterized query compilation, PAID/VOID exclusion, invalid report/limit/status/extra SQL rejection, INR paise formatting.
- `server/tests/rag.test.js` (3 tests): section-aware chunking, embedding vector validation & pgvector literal encoding, hallucinated citation ID filtering.
- `server/tests/agent.test.js` (3 tests): allowlisted tool registry, bounded tool execution + citation filtering, denied unauthorized tool call.

## Pending Live Integration Tests (Require Running PostgreSQL + pgvector & Groq Key)
Once Docker Desktop is running and `GROQ_API_KEY` is set in `server/.env`:
1. `docker compose up -d`
2. `npm --prefix server run migrate`
3. `npm --prefix server run seed`
4. `npm --prefix server run verify:db` (verifies `pgvector`, INR 2,22,000 total, INR 1,50,000 overdue, and read-only write block)
5. Upload `samples/finance-policy.txt` and `samples/inventory-policy.txt` in Knowledge Base
6. Evaluate labeled questions in `samples/questions.json` and record actual tool routing accuracy, retrieval hit@K, latency, and failures here.

No live LLM accuracy numbers are claimed until measured against the running stack.
