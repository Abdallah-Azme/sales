# Implementation Plan: Advanced ERP Features

Based on the analysis of the user's requirements and the provided screenshots, we will implement the following features to bring the system closer to a full-fledged ERP.

## Phase 1: Core Configuration & Branding (Completed)

- [x] **General Settings**: Added "Field of Work" (مجال العمل), "Tax Number" (الرقم الضريبي), and "Website" to the Global Settings.
- [x] **Coupon System**: Enhanced the `Discounts` collection to include `Coupon Code` and `Expiration Date`, enabling a functional coupon system.

## Phase 2: Advanced Reporting System (Next Steps)

We need to build a dedicated **Reports Dashboard** to replicate the functionality seen in Image 2.

### 1. New Client Page: `ReportsDashboard`

**Location**: `src/components/ReportsDashboard.tsx`
**Features**:

- **Filters Bar**:
  - Date Range Picker (From - To)
  - Dropdown: Filter by Client (Source: `Clients` collection)
  - Dropdown: Filter by Warehouse (Source: `Repositories` collection)
  - Dropdown: Filter by Employee (Source: `Employees` collection)
- **Report Types**:
  - **Sales Report**: Aggregated invoices by date/client.
  - **Inventory Report**: Current stock levels per warehouse.
  - **Financial Report**: Purchase Orders vs Invoices (Profit/Loss estimation).
- **Profit Analysis Breakdown**:
  - Profit per Item (Retail vs Wholesale vs Cost).
  - Profit per Category (Which categories are most lucrative).
  - Profit per Invoice (Net gain after discounts).
  - Total Store Profit calculation.

### 2. UI & User Experience (New from Notes)

- **Keyboard Shortcuts (POS)**:
  - `F1`: Quick Product/Barcode Search.
  - `F2`: Save & Print Invoice.
  - `F3`: Open New Transaction/Invoice.
- **Enhanced Product Profiles**:
  - Display Product Image in grids and forms.
  - Expiry Date alerts for specific warehouses.

## Phase 6: Installments, Assets & Advanced Financials (New Request)

Comprehensive financial management for long-term growth and debt tracking.

### 1. Installment System (Buy Now Pay Later)

- **Installment Invoices**: Ability to split an invoice total into a payment plan.
- **Due Date Tracking**: Automated list of installments sorted by expiration date.
- **Client Notifications**: System to send messages (WhatsApp/SMS/Email) to clients regarding upcoming installment dates.

### 2. Waste & Expiry Management (الهالك)

- **Expired Stocks**: Dedicated log for items that passed their expiry date.
- **Damaged Goods/Wastage**: Record for items broken or lost, impacting the inventory without a sale.

### 3. Expense & Asset Management

- **Advanced Categories**: Differentiating between "General Expenses" and "Foundational/Startup Expenses".
- **Asset Tracking**: Registering and tracking "Organization Assets" (أصول المنظمة) such as machinery, computers, or furniture.
- **Full Accounting Cycle**: Integration of all collections into a unified P&L and Balance Sheet report.

- We will mount this dashboard in the Admin Panel similar to the current `StatsDashboard`.
- We can create a dedicated route or render it on the main Dashboard below the stats.

## Phase 3: Inventory Grid & Value (Next Steps)

To match Image 3, we will enhance the Inventory Report in the new Dashboard.

### Data Grid Features:

- **Columns**:
  - Item Code (SKU)
  - Item Name
  - Unit
  - Quantity (Stock Balance)
  - Unit Price (Retail/Cost)
  - **Total Value** (Calculated: Quantity \* Price)
- **Footer**:
  - Sum of Total Value (Total Inventory Worth).

## Implementation Strategy

1.  **Create the Component**: Build `src/components/ReportsDashboardClient.tsx` using Payload UI components and standard HTML/CSS.
2.  **Server Wrapper**: Build `src/components/ReportsDashboard.tsx` to handle data fetching (Server Component).
3.  **Permissions**: Ensure only Admins or specific Roles can access sensitive financial reports.

## Phase 4: Treasury & Financial Operations (New Request)

Based on the "Sales Manager" image provided, we need a robust system to track cash flow (Safes/Banks).

### 1. New Collection: `Treasuries` (الخزائن)

- **Purpose**: Define where money is stored (e.g., Main Safe, Cashier Drawer, Bank Account).
- **Fields**:
  - Name (localized)
  - Type (Cash / Bank)
  - Balance (Read-only, calculated or updated via hooks)
  - Currency

### 2. New Collection: `TreasuryTransactions` (حركات الخزنة)

- **Purpose**: Immutable log of every penny in/out.
- **Fields**:
  - Treasury (Relationship)
  - Type (Deposit / Withdrawal)
  - Amount
  - Source (Polymorphic Relationship: Invoice, Expense, Purchase Order, or Manual Adjustment)
  - Date
  - Description

### 3. Treasury Dashboard

- **Features**:
  - **Balance Widget**: Real-time balance for each treasury (Main: 4423.24, Cashier: 438.05).
  - **Transaction Ledger**: Table showing ID, Type, Description, Amount, Date, User.
  - **Filters**: Date Range, Treasury Selector.
