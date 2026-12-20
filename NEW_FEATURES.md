# አዲስ የተጨመሩ ክፍሎች / New features

## Backend (`/api/trade`)
- `src/controllers/trade.controller.js`, `src/routes/trade.routes.js`, `test/trade.test.js`
- Purchase flow: create PO -> approve -> receive (draft goods receipt) -> supplier invoice + payable
- Sales flow: create SO -> approve -> deliver -> invoice + receivable -> record payment
- Automatic journal entries (posted) when these accounts exist, otherwise skipped with a notice:
  - AR code 1200, Revenue 4000, AP 2000, Purchases/Expense 5000, plus one active cash account
  - Override with env: ACCOUNT_AR_CODE, ACCOUNT_REVENUE_CODE, ACCOUNT_AP_CODE, ACCOUNT_PURCHASES_CODE
- Uses existing permissions (purchases, sales, invoices, supplier_invoices, payments, goods_receiving): no re-seeding needed.
- Every step writes an AuditLog row.

## Frontend
- `src/pages/TradeWorkflowsPage.jsx` (Purchase Orders and Sales Orders pages)
- Menu entries added for Administrator, Procurement Officer and Sales Officer in `src/config/menuConfig.js`; route added in `src/router.jsx`.

## Run
    cd backend && npm install && npm run db:generate && npm run db:migrate && npm run db:seed && npm run dev
    cd frontend && npm install && npm run dev

## Round 2
- **Demo logins:** `cd backend && npm run seed:roles && npm run seed:demo`
  - admin / admin1234 (Administrator) and one account per role: finance, auditor, hr, storekeeper, procurement, sales, employee (same password). Development only; the script refuses to run when NODE_ENV=production.
- **Payroll:** `/api/payroll-runs`, `src/services/payrollTax.js`, `frontend/src/pages/PayrollPage.jsx`
  - Salary structure per employee, monthly run (draft payslips), approval posts a journal entry.
  - Ethiopian income tax brackets (Proclamation 1395/2025) and pension 7% / 11%. Verify with the Ministry of Revenues; edit `payrollTax.js` when rates change.
  - Accounting codes: expense 5100, payroll payable 2100, income tax payable 2200, pension payable 2300 (create them in the Chart of Accounts, or the entry is skipped with a notice).
- **Audit & Activity Logs** menu now opens the existing audit module (Administrator and Auditor).
- Not yet built: approval-workflow settings, recruitment / performance / training, backup & data management, Amharic UI.

## Round 3: modern public site (Tailwind CSS)
- Header (glass bar, pill navigation, Sign in / Get started), Footer (CTA band, columns, contacts)
- Home: new hero, stats strip, "How it works" section, restyled modules, features, benefits and call-to-action
- About and Contact: new gradient heroes and cards
- Login and Registration: split-screen layout (brand panel + form). Validation and sign-in logic are unchanged.
- Tailwind: added `fade-up` and `float` animations in `frontend/tailwind.config.js` (respect reduced-motion via `motion-safe:`)
