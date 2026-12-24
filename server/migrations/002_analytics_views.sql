-- 002_analytics_views.sql
-- Allowlisted read-only analytics views exposed to report_user.

CREATE SCHEMA IF NOT EXISTS analytics;

CREATE OR REPLACE VIEW analytics.supplier_balances AS
SELECT
  s.id AS supplier_id,
  s.name AS supplier_name,
  'INR'::TEXT AS currency,
  COALESCE(
    SUM(
      CASE
        WHEN i.status IN ('OPEN', 'PARTIAL') THEN (i.amount_paise - i.paid_paise)
        ELSE 0
      END
    ),
    0
  )::BIGINT AS outstanding_paise
FROM suppliers s
LEFT JOIN invoices i ON i.supplier_id = s.id
GROUP BY s.id, s.name;

CREATE OR REPLACE VIEW analytics.invoice_summary AS
SELECT
  i.id AS invoice_id,
  i.supplier_id,
  s.name AS supplier_name,
  i.po_id,
  i.currency,
  i.amount_paise,
  i.paid_paise,
  CASE
    WHEN i.status IN ('OPEN', 'PARTIAL') THEN (i.amount_paise - i.paid_paise)
    ELSE 0
  END::BIGINT AS outstanding_paise,
  i.invoice_date,
  i.due_date,
  i.status
FROM invoices i
JOIN suppliers s ON s.id = i.supplier_id;

CREATE OR REPLACE VIEW analytics.po_summary AS
SELECT
  po.id AS po_id,
  po.supplier_id,
  s.name AS supplier_name,
  po.amount_paise AS total_paise,
  po.currency,
  po.status,
  po.order_date,
  po.expected_delivery
FROM purchase_orders po
JOIN suppliers s ON s.id = po.supplier_id;
