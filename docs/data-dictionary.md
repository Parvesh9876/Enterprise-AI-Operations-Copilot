# Data Dictionary (Synthetic Demo Dataset)

- **Currency:** `INR`
- **Money unit:** `BIGINT` integer paise (`1 INR = 100 paise`; `INR 50,000 = 5000000`)
- **Fixed demo as-of date:** `2026-12-24`

## Analytics Views (`analytics` schema — read-only)

### `analytics.supplier_balances`
| Column | Type | Description |
| :--- | :--- | :--- |
| `supplier_id` | `TEXT` | Supplier identifier (`SUP-001` .. `SUP-004`) |
| `supplier_name` | `TEXT` | Supplier name |
| `currency` | `TEXT` | Always `INR` |
| `outstanding_paise` | `BIGINT` | `SUM(amount_paise - paid_paise)` across `OPEN` and `PARTIAL` invoices only (`PAID` and `VOID` excluded) |

### `analytics.invoice_summary`
| Column | Type | Description |
| :--- | :--- | :--- |
| `invoice_id` | `TEXT` | Invoice identifier (`INV-001` .. `INV-005`) |
| `supplier_id` | `TEXT` | Supplier ID |
| `supplier_name` | `TEXT` | Supplier name |
| `po_id` | `TEXT` | Related PO ID |
| `amount_paise` | `BIGINT` | Invoice total in paise |
| `paid_paise` | `BIGINT` | Amount paid in paise |
| `outstanding_paise` | `BIGINT` | Remaining balance (0 for `PAID`/`VOID`) |
| `invoice_date` | `DATE` | Invoice date |
| `due_date` | `DATE` | Payment due date |
| `status` | `TEXT` | `OPEN`, `PARTIAL`, `PAID`, or `VOID` |

### `analytics.po_summary`
| Column | Type | Description |
| :--- | :--- | :--- |
| `po_id` | `TEXT` | Purchase order identifier (`PO-1001` .. `PO-1005`) |
| `supplier_id` | `TEXT` | Supplier ID |
| `supplier_name` | `TEXT` | Supplier name |
| `total_paise` | `BIGINT` | PO total in paise |
| `status` | `TEXT` | `PROCESSING`, `DISPATCHED`, `RECEIVED`, or `CANCELLED` |
| `order_date` | `DATE` | Order date |
| `expected_delivery` | `DATE` | Expected delivery date |

## Expected Seed Checkpoints
- **Suppliers with outstanding > INR 50,000:**
  - `ABC Technologies` (`SUP-001`): INR 85,000 (`8500000` paise)
  - `Global Supplies` (`SUP-002`): INR 72,000 (`7200000` paise)
  - `XYZ Industries` (`SUP-003`): INR 65,000 (`6500000` paise)
  - **Total:** INR 2,22,000 (`22200000` paise)
- **Overdue OPEN/PARTIAL invoices as of `2026-12-24`:**
  - `INV-001` (INR 85,000) and `INV-003` (INR 65,000) — **Total:** INR 1,50,000 (`15000000` paise)
