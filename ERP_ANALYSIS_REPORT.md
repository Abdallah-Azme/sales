# ERP System — Full Analysis Report & Improvement Plan

> **Generated:** 2026-02-18 | **Analyst:** Antigravity AI (Full Codebase Audit)
> **Stack:** Payload CMS 3.76 · MongoDB · Next.js 15 · TypeScript

---

## 1. SYSTEM OVERVIEW

This is a **full-featured Arabic/English ERP system** built on Payload CMS. It covers the complete business lifecycle: procurement → inventory → sales → finance → HR → CRM. The system is bilingual (RTL/LTR), has role-based access control, and runs automated business logic through Payload hooks.

**Total Collections:** 29  
**Total Globals:** 1 (Settings)  
**Custom Endpoints:** 4  
**Automation Hooks:** 15+ `afterChange` / `beforeValidate` hooks

---

## 2. COMPLETE MODULE INVENTORY

### 2.1 Core Data Collections (Schema Only — No Business Logic)

| Collection   | Slug           | Status       | Notes                                             |
| ------------ | -------------- | ------------ | ------------------------------------------------- |
| Users        | `users`        | ✅ Schema OK | Linked to Roles for RBAC                          |
| Roles        | `roles`        | ✅ Full RBAC | 23 resources defined, CRUD actions                |
| Media        | `media`        | ✅ OK        | Upload collection                                 |
| Categories   | `categories`   | ✅ OK        | Product categorization                            |
| Brands       | `brands`       | ✅ OK        | Product brands                                    |
| Units        | `units`        | ✅ OK        | Product units of measure                          |
| Repositories | `repositories` | ✅ OK        | Warehouse/storage locations                       |
| Currencies   | `currencies`   | ✅ OK        | Multi-currency with `exchangeRate`, `isBase` flag |
| Treasuries   | `treasuries`   | ✅ OK        | Balance auto-updated by TreasuryTransactions hook |
| Activities   | `activities`   | ✅ Schema OK | CRM activity log — **no RBAC** (open read)        |
| Tasks        | `tasks`        | ✅ Schema OK | Task management — **no RBAC** (open read)         |

---

### 2.2 Inventory Module

| Collection          | Slug                   | Automation                                                | Status      |
| ------------------- | ---------------------- | --------------------------------------------------------- | ----------- |
| Products            | `products`             | `afterRead` → virtual `totalStock` field                  | ✅ Complete |
| InventoryActivities | `inventory-activities` | Written to by other hooks                                 | ✅ Complete |
| StockAdjustments    | `stock-adjustments`    | `afterChange` → updates product inventory + logs activity | ✅ Complete |

**Product Features:**

- Multi-repository inventory (array of `{repository, quantity, expiryDate, wastage}`)
- `minStockLevel` per product for dynamic low-stock alerts
- `isArchived` soft-delete field (filters non-admins via RBAC)
- `totalStock` virtual field shown in admin list
- `pricing` object: `purchasePrice`, `salePrice`, `wholesalePrice`

**Stock Adjustment Types:** `absolute` (stocktake), `increase`, `decrease`, `waste`

---

### 2.3 Procurement Module

| Collection      | Slug               | Automation                                                               | Status      |
| --------------- | ------------------ | ------------------------------------------------------------------------ | ----------- |
| Suppliers       | `suppliers`        | Balance updated on credit PO                                             | ✅ Complete |
| PurchaseOrders  | `purchase-orders`  | `afterChange` → stock in + treasury out on `received`                    | ✅ Complete |
| PurchaseReturns | `purchase-returns` | `afterChange` → stock deduction on `approved`, treasury in on `refunded` | ✅ Complete |

**PO Logic Details:**

- `beforeValidate`: Calculates line totals and grand total
- `afterChange` (on `received`): Adds stock to first repository (or fetches default repo if none exists)
- If `safe` is set → immediate payment → `TreasuryTransaction (out)`
- If no `safe` → credit purchase → `Supplier.balance` increases

**Known Gap:** PO items don't have a `repository` selector — stock always goes to repo index 0 or the first repo in DB. This is a simplification.

---

### 2.4 Sales Module

| Collection   | Slug            | Automation                                                        | Status      |
| ------------ | --------------- | ----------------------------------------------------------------- | ----------- |
| Clients      | `clients`       | Balance updated by invoices/installments                          | ✅ Complete |
| Quotes       | `quotes`        | `beforeValidate` → total calc; `afterChange` → convert to invoice | ✅ Complete |
| Invoices     | `invoices`      | Full automation (see below)                                       | ✅ Complete |
| SalesReturns | `sales-returns` | `afterChange` → restock on `approved`, refund on `refunded`       | ✅ Complete |
| Installments | `installments`  | `afterChange` → treasury in + client balance + auto-close invoice | ✅ Complete |
| Discounts    | `discounts`     | Applied in Invoice `beforeValidate`                               | ✅ Complete |

**Invoice Automation (most complex module):**

1. `beforeValidate`:
   - Sequential invoice numbering (`INV-1001`, `INV-1002`…) from global Settings
   - Auto-fetches exchange rate from selected Currency
   - Calculates `subtotal` from items
   - Applies coupon discount (percentage or fixed, with expiry check)
   - Applies manual `discountAmount`
   - Validates loyalty points balance before redemption
   - Applies loyalty point discount (`pointsToRedeem × loyaltyPointValue`)
   - Applies tax (`taxRate` from settings or manual override)
   - Calculates `total`, `totalBase` (in base currency), `profit`
   - **Stock guard:** Validates available quantity before creation (throws error if insufficient)

2. `afterChange`:
   - Creates `TreasuryTransaction (in)` when `paymentStatus` → `paid`
   - Deducts inventory from repo[0] on create
   - Logs `InventoryActivity (out)`
   - Updates `Client.currentBalance` (adds on create-unpaid, subtracts on paid)
   - Accrues loyalty points (1 point per 10 currency units)
   - Deducts redeemed loyalty points from client

**Custom Endpoints:**

- `GET /api/invoices/print/:id` → Returns professional HTML print template
- `GET /api/invoices/report/sales-summary` → Returns `{totalSales, totalProfit, totalTax, count}` in base currency

**Quote Features:**

- `beforeValidate`: Calculates total
- `afterChange`: When `convertToInvoice` checkbox is checked + status is `accepted` → creates Invoice with current product costs, then resets quote to `converted`
- `GET /api/quotes/print/:id` → Returns professional HTML print template

**Installment Features:**

- `afterChange` on `paid`: Creates treasury transaction, reduces client balance
- Auto-closes parent invoice when ALL installments are paid
- `GET /api/installments/sync-overdue` → Marks all past-due unpaid installments as `overdue`

---

### 2.5 Finance Module

| Collection           | Slug                    | Automation                                          | Status      |
| -------------------- | ----------------------- | --------------------------------------------------- | ----------- |
| TreasuryTransactions | `treasury-transactions` | `afterChange` → updates Treasury balance            | ✅ Complete |
| TreasuryTransfers    | `treasury-transfers`    | `afterChange` → creates 2 transactions (out + in)   | ✅ Complete |
| Expenses             | `expenses`              | `afterChange` → creates `TreasuryTransaction (out)` | ✅ Complete |

**Financial Integrity Rules:**

- `TreasuryTransactions.update` is locked (`() => false`) — immutable audit log
- `TreasuryTransfers.update` is locked — immutable
- `StockAdjustments.update` is locked — immutable audit record

---

### 2.6 HR Module

| Collection  | Slug           | Automation                                                                                       | Status                 |
| ----------- | -------------- | ------------------------------------------------------------------------------------------------ | ---------------------- |
| Employees   | `employees`    | None (data store)                                                                                | ⚠️ No RBAC (open read) |
| PayrollRuns | `payroll-runs` | `beforeValidate` → auto-calculates all employee salaries; `afterChange` → treasury out on `paid` | ✅ Complete            |

**Payroll Logic:**

- On create/draft: Fetches ALL employees, calculates base + bonuses - deductions for the selected month/year
- Auto-populates `details` array with per-employee breakdown
- On status → `paid`: Creates `TreasuryTransaction (out)` for total payroll amount

---

### 2.7 CRM Module

| Collection | Slug         | Status     | Notes                           |
| ---------- | ------------ | ---------- | ------------------------------- |
| Leads      | `leads`      | ⚠️ No RBAC | Open read access — security gap |
| Activities | `activities` | ⚠️ No RBAC | Open read access — security gap |
| Tasks      | `tasks`      | ⚠️ No RBAC | Open read access — security gap |

---

### 2.8 Global Settings

| Field                              | Purpose                                 | Status |
| ---------------------------------- | --------------------------------------- | ------ |
| `businessName`                     | Company name (localized)                | ✅     |
| `fieldOfWork`                      | Business type                           | ✅     |
| `taxNumber`                        | VAT/Tax registration                    | ✅     |
| `logo`                             | Company logo for print templates        | ✅     |
| `email`, `phoneNumbers`, `address` | Contact info                            | ✅     |
| `invoicePrefix`                    | e.g. "INV"                              | ✅     |
| `lastInvoiceNumber`                | Sequential counter                      | ✅     |
| `termsAndConditions`               | Printed on invoices                     | ✅     |
| `defaultTaxRate`                   | Default VAT % (default: 15%)            | ✅     |
| `loyaltyPointValue`                | Monetary value per point (default: 0.1) | ✅     |
| `baseCurrency`                     | System base currency (relationship)     | ✅     |
| `footerGreeting`                   | Print template footer                   | ✅     |

---

### 2.9 Security & Access Control

| Feature            | Implementation                                                | Status                          |
| ------------------ | ------------------------------------------------------------- | ------------------------------- |
| RBAC               | `checkPermission(resource, action)`                           | ✅ All major collections        |
| Super Admin Bypass | Role name = "Admin" or "Super Admin"                          | ✅                              |
| Permission Cache   | In-memory Map, 60s TTL                                        | ✅                              |
| Soft Delete Filter | `archivedSupport` option in `checkPermission`                 | ✅ Products, Clients, Suppliers |
| Global RBAC        | `checkGlobalPermission` for Settings                          | ✅                              |
| Immutable Records  | `update: () => false` on Transactions, Transfers, Adjustments | ✅                              |

---

### 2.10 Print Templates & POS

| Feature         | Path                          | Status                                       |
| --------------- | ----------------------------- | -------------------------------------------- |
| Invoice Print   | `GET /api/invoices/print/:id` | ✅ RTL HTML template                         |
| Quote Print     | `GET /api/quotes/print/:id`   | ✅ RTL HTML template                         |
| POS Interface   | `/[locale]/pos`               | ✅ Dark mode, bilingual                      |
| Dashboard Stats | Admin dashboard component     | ✅ Revenue, profit, low stock, expiry alerts |

---

## 3. KNOWN BUGS & ISSUES

### 🔴 Critical

| ID     | Issue                                                                                                                                                                                                                                                                                                                           | Location                                | Impact                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------- |
| BUG-01 | **Loyalty points race condition**: Points are accrued AND deducted in separate `afterChange` calls on the same document. If a client redeems points, they also earn points on the discounted total. The net result may be incorrect.                                                                                            | `Invoices.ts` lines 542–583             | Points balance inaccuracy                                |
| BUG-02 | **Invoice stock guard uses only repo[0]**: The stock availability check (`ARCH-02`) only checks `product.inventory[0].quantity`. If a product has stock in repo[1] but not repo[0], the invoice will be blocked even though stock exists.                                                                                       | `Invoices.ts` line 418                  | False "insufficient stock" errors                        |
| BUG-03 | **PO stock addition always goes to repo[0]**: When a PO is received, stock is always added to the first repository. There is no way to specify which warehouse receives the goods.                                                                                                                                              | `PurchaseOrders.ts` line 162            | Incorrect multi-warehouse stock                          |
| BUG-04 | **`checkPermission` cache returns `boolean` but archive filter returns `object`**: When `archivedSupport` is true, the function returns a Payload `Where` query object. However, the cache stores only `boolean`. On the second request (cache hit), it returns `true` instead of the filter object, exposing archived records. | `checkPermission.ts` lines 19–20, 47–53 | **Security: Archived records visible after cache warms** |

### 🟡 Medium

| ID     | Issue                                                                                                                                                                                                                                                                                        | Location                                                | Impact                                |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------- |
| BUG-05 | **Employees & Leads have open read access**: `access: { read: () => true }` — any unauthenticated request can read employee salaries and personal data.                                                                                                                                      | `Employees.ts`, `Leads.ts`, `Activities.ts`, `Tasks.ts` | Data privacy violation                |
| BUG-06 | **Invoice `invoiceNumber` uniqueness race**: Sequential numbering uses `findGlobal` + `updateGlobal` without a transaction/lock. Under concurrent invoice creation, two invoices could get the same number.                                                                                  | `Invoices.ts` lines 313–323                             | Duplicate invoice numbers             |
| BUG-07 | **Quote-to-Invoice conversion passes `invoiceNumber: 'AUTO'`**: The hook passes a literal string `'AUTO'` as the invoice number. The `beforeValidate` hook only generates a number if `!data.invoiceNumber`. Since `'AUTO'` is truthy, the invoice gets `invoiceNumber: 'AUTO'` permanently. | `Quotes.ts` line 188                                    | Invalid invoice numbers on conversion |
| BUG-08 | **Loyalty points accrual is hardcoded**: Points are earned at `1 point per 10 units` (hardcoded). The `loyaltyPointValue` setting controls redemption value but not accrual rate. There is no `loyaltyEarnRate` setting.                                                                     | `Invoices.ts` line 550                                  | Inflexible loyalty program            |
| BUG-09 | **`PayloadRequest` imported but unused in Quotes.ts**: Minor TypeScript warning.                                                                                                                                                                                                             | `Quotes.ts` line 1                                      | Build warning                         |
| BUG-10 | **Sales report endpoint has no authentication**: `GET /api/invoices/report/sales-summary` is accessible without any auth check.                                                                                                                                                              | `Invoices.ts` lines 55–83                               | Financial data exposure               |

### 🟢 Minor / Enhancement

| ID     | Issue                                                                                                                                                                                                                                                   | Location                                        | Impact                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------------------------- |
| BUG-11 | **POS page uses CDN Tailwind**: The POS page loads Tailwind from CDN via a `<script>` tag, which is not production-safe and causes a flash of unstyled content.                                                                                         | `pos/page.tsx`                                  | Performance & CSP issues         |
| BUG-12 | **Dashboard stats use `totalRevenue` but field is not in return**: `dashboardStats.ts` returns `todayRevenue`, `monthRevenue`, etc., but the `StatsDashboard` component references `data.totalRevenue` and `data.clientCount` which are never returned. | `dashboardStats.ts`, `StatsDashboardClient.tsx` | Dashboard shows 0 for some stats |
| BUG-13 | **`Installments.sync-overdue` endpoint has no auth**: The endpoint is publicly accessible.                                                                                                                                                              | `Installments.ts`                               | Minor security concern           |

---

## 4. MISSING FEATURES & IMPROVEMENT PLAN

### Priority 1 — Fix Critical Bugs First

| ID         | Task                                                                                                                                                                          | Effort |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| FIX-BUG-04 | Fix `checkPermission` cache to store the `Where` object, not just `boolean`                                                                                                   | 1h     |
| FIX-BUG-07 | Fix Quote-to-Invoice: pass `invoiceNumber: ''` (empty string) so the hook generates a proper number                                                                           | 30min  |
| FIX-BUG-01 | Fix loyalty points: deduct first, then accrue on `(total - redeemedValue)` in a single pass                                                                                   | 1h     |
| FIX-BUG-05 | Add `checkPermission` to `Employees`, `Leads`, `Activities`, `Tasks`                                                                                                          | 30min  |
| FIX-BUG-12 | Fix dashboard stats: add `totalRevenue`, `clientCount`, `totalStockValue`, `totalStockUnits`, `totalCredit`, `conversionRate`, `convertedLeads` to `dashboardStats.ts` return | 2h     |

### Priority 2 — Architecture Improvements

| ID      | Task                                                                                                                          | Effort |
| ------- | ----------------------------------------------------------------------------------------------------------------------------- | ------ |
| ARCH-01 | **Add `repository` field to Invoice items** so stock deduction targets the correct warehouse                                  | 2h     |
| ARCH-02 | **Add `repository` field to PO items** so stock addition targets the correct warehouse                                        | 1h     |
| ARCH-03 | **Add `loyaltyEarnRate` to Settings** (e.g. "1 point per X currency units") instead of hardcoding                             | 1h     |
| ARCH-04 | **Add authentication check to report endpoints** (`/report/sales-summary`, `/sync-overdue`)                                   | 30min  |
| ARCH-05 | **Fix sequential invoice numbering race condition** using MongoDB atomic `findOneAndUpdate` or a dedicated counter collection | 3h     |

### Priority 3 — New Features

| ID      | Feature                         | Description                                                                              | Effort |
| ------- | ------------------------------- | ---------------------------------------------------------------------------------------- | ------ |
| FEAT-01 | **Barcode/SKU Scanner Support** | Add barcode field to Products; POS page listens for barcode scanner input                | 4h     |
| FEAT-02 | **Export to Excel/PDF**         | Add export endpoints for Invoices, Expenses, Payroll reports                             | 6h     |
| FEAT-03 | **Email Notifications**         | Send invoice PDF to client email on creation; overdue installment reminders              | 8h     |
| FEAT-04 | **Customer Portal**             | Public-facing page for clients to view their invoices and loyalty points                 | 12h    |
| FEAT-05 | **Bulk Product Import**         | CSV importer for initial product catalog and stock levels                                | 6h     |
| FEAT-06 | **Scheduled Jobs**              | Cron-based auto-sync for overdue installments (currently manual endpoint)                | 4h     |
| FEAT-07 | **Supplier Portal**             | Allow suppliers to submit quotes/invoices directly                                       | 16h    |
| FEAT-08 | **Advanced P&L Report**         | Monthly profit/loss breakdown by category, product, or employee                          | 8h     |
| FEAT-09 | **Multi-Branch Support**        | Add `branch` field to repositories, invoices, and expenses for multi-location businesses | 16h    |
| FEAT-10 | **WhatsApp Integration**        | Send invoice link via WhatsApp after POS checkout                                        | 4h     |

---

## 5. SCORECARD

| Dimension                     | Score    | Notes                                                                                 |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------- |
| **Data Schema Design**        | 9/10     | Comprehensive, well-structured, bilingual                                             |
| **Business Logic Automation** | 8/10     | Strong, but has race conditions and hardcoded values                                  |
| **Security (RBAC)**           | 7/10     | Good foundation, but CRM collections are open; cache bug exposes archived data        |
| **Financial Integrity**       | 8/10     | Immutable transaction logs, balance tracking; minor race condition on invoice numbers |
| **Inventory Management**      | 7/10     | Works but always uses repo[0]; needs per-item repository selection                    |
| **UI/UX (Admin + POS)**       | 9/10     | Premium POS, bilingual admin, print templates                                         |
| **Code Quality**              | 8/10     | Clean TypeScript, consistent patterns; some `any` types remain                        |
| **Overall**                   | **8/10** | Production-capable with critical bug fixes applied                                    |

---

## 6. QUICK-WIN ACTION LIST

These can be done in a single session and have high impact:

```
1. [ ] Fix BUG-07: Change invoiceNumber: 'AUTO' → invoiceNumber: '' in Quotes.ts
2. [ ] Fix BUG-05: Add checkPermission to Employees, Leads, Activities, Tasks
3. [ ] Fix BUG-04: Store Where object in cache, not boolean
4. [ ] Fix BUG-12: Complete dashboardStats.ts return object
5. [ ] Fix BUG-10: Add user auth check to /report/sales-summary endpoint
6. [ ] Fix BUG-08: Add loyaltyEarnRate to Settings global
7. [ ] Remove unused PayloadRequest import from Quotes.ts
```

---

## 7. API ENDPOINT REFERENCE

| Method | Path                                 | Description                     | Auth                 |
| ------ | ------------------------------------ | ------------------------------- | -------------------- |
| GET    | `/api/invoices/print/:id`            | HTML print template for invoice | ✅ (Payload session) |
| GET    | `/api/invoices/report/sales-summary` | JSON sales summary report       | ❌ **No auth check** |
| GET    | `/api/quotes/print/:id`              | HTML print template for quote   | ✅ (Payload session) |
| GET    | `/api/installments/sync-overdue`     | Mark overdue installments       | ❌ **No auth check** |
| ALL    | `/api/[collection]`                  | Standard Payload REST API       | ✅ RBAC enforced     |

---

_Report generated by full codebase audit — every collection, global, utility, and config file was read and analyzed._
