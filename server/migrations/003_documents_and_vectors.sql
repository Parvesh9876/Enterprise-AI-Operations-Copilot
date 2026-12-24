-- 003_documents_and_vectors.sql
-- Requires pgvector extension and migration-time embedding dimension substitution.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  source_name TEXT NOT NULL,
  content_hash TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL CHECK (content_type IN ('text/plain', 'application/pdf')),
  status TEXT NOT NULL CHECK (status IN ('QUEUED', 'PROCESSING', 'READY', 'FAILED')),
  embedding_model TEXT NOT NULL,
  embedding_dimension INT NOT NULL CHECK (embedding_dimension > 0),
  chunk_count INT NOT NULL DEFAULT 0 CHECK (chunk_count >= 0),
  error_message TEXT,
  uploaded_by TEXT NOT NULL DEFAULT 'demo-user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS document_chunks (
  id UUID PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chunk_index INT NOT NULL CHECK (chunk_index >= 0),
  page_number INT,
  section_label TEXT,
  content TEXT NOT NULL,
  embedding vector({{EMBEDDING_DIMENSION}}) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_document_chunks_doc_id ON document_chunks(document_id);
