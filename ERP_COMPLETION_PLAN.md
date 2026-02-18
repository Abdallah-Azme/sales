# ERP System Completion Plan

This plan outlines the remaining modules required to transform the current database into a fully functional, automated ERP system.

## Phase 1: Core Operational Logic (The "Safety Nets")

These modules ensure data integrity when things go wrong (returns, mistakes, theft).

### 1. Sales Returns & Refunds (`SalesReturns`)

- **Objective:** Handle customer returns, refunds, and restocking.
- **Schema:** `SalesReturns` Collection.
  - `originalInvoice` (Relationship to `Invoices`)
  - `returnDate`
  - `items` Array: `product`, `quantity`, `refundAmount`
  - `totalRefund`
  - `status` (Pending, Approved, Refunded)
  - `restockItems` (Boolean - should items go back to inventory?)
- **Automation (Hooks):**
  - **Inventory:** If `restockItems` is true -> Increase `Products.inventory`.
  - **Treasury:** If `status` is 'Refunded' -> Create Outbound `TreasuryTransaction`.
  - **Client:** Update `Clients.currentBalance` if applicable.

### 2. Stock Reconciliation (`StockAdjustments`)

- **Objective:** Correct inventory counts based on physical stocktaking.
- **Schema:** `StockAdjustments` Collection.
  - `product` (Relationship)
  - `repository` (Relationship)
  - `adjustmentType` (Increase / Decrease / Set Absolute)
  - `quantity`
  - `reason` (Damaged, Theft, Found, Admin Correction)
  - `date`
- **Automation (Hooks):**
  - **Inventory:** Update `Products.inventory` immediately.
  - **Logging:** Record in `InventoryActivities` for audit trail.

## Phase 2: Financial Automation

These modules automate recurring financial tasks.

### 3. Payroll Engine (`PayrollRuns`)

- **Objective:** Automate monthly salary payments.
- **Schema:** `PayrollRuns` Collection.
  - `month` / `year`
  - `totalAmount`
  - `status` (Draft, Processed)
  - `details` Array (Snapshots of calculated salaries per employee)
- **Logic:**
  - Button/Endpoint to "Generate Payroll" -> Fetches all active employees -> Calculates `Base + Bonuses - Deductions` -> Creates Draft.
  - "Process" Action -> Creates single bulk Outbound `TreasuryTransaction` OR individual transactions per employee.

## Phase 3: Business Intelligence (The "Brain")

These are API endpoints or Virtual Collections to serve the Dashboard.

### 4. Reporting Endpoints

- **Low Stock:** Query `Products` where `inventory.quantity < minStock`.
- **Expiry Risk:** Query `Products` where `inventory.expiryDate < (Today + 30 days)`.
- **Profit & Loss:** Aggregate `Invoices` (Revenue) - `PurchaseOrders` (COGS) - `Expenses` (OpEx).

## Phase 4: Frontend Experience (The "Face")

- **POS UI:** React-based full-screen sales interface.
- **Dashboard:** Graphs and widgets consuming Phase 3 data.

---

**Implementation Strategy:**
We will start by building **Phase 1 (Sales Returns & Stock Adjustments)** immediately to close the loop on inventory logic.
