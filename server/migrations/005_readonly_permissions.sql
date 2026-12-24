-- 005_readonly_permissions.sql
-- Least-privilege DB roles for local dev (replace passwords in any non-local environment).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user LOGIN PASSWORD 'app_dev_password';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'report_user') THEN
    CREATE ROLE report_user LOGIN PASSWORD 'report_dev_password';
  END IF;
END
$$;

-- app_user: manages app tables, document ingestion, and audit logs
GRANT CONNECT ON DATABASE enterpriseflow TO app_user;
GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;

-- report_user: SELECT ONLY on approved analytics views (no public tables, no writes)
GRANT CONNECT ON DATABASE enterpriseflow TO report_user;
REVOKE ALL ON SCHEMA public FROM report_user;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM report_user;
GRANT USAGE ON SCHEMA analytics TO report_user;
GRANT SELECT ON analytics.supplier_balances TO report_user;
GRANT SELECT ON analytics.invoice_summary TO report_user;
GRANT SELECT ON analytics.po_summary TO report_user;
ALTER ROLE report_user SET search_path = analytics;
ALTER ROLE report_user SET default_transaction_read_only = on;
ALTER ROLE report_user SET statement_timeout = '5000ms';
