# ExpenseIQ — Local Smoke Test

**Date:** 2026-12-09  
**Branch:** `fix/transaction-form-ux`  
**Environment:** Local Windows development environment; Vite frontend and Node.js backend.

## Verified

- Frontend opened in Chrome at `http://localhost:5173`.
- Backend started successfully with `npm run dev` from the `backend` directory.
- Backend startup output confirmed: `ExpenseIQ API listening on http://localhost:5000`.
- The frontend connected to the API after the backend was started; the earlier connection error was no longer displayed.
- Sign-in succeeded for the existing Demo account.
- The Overview dashboard loaded and displayed financial summary cards, weekly spending chart, and saved budget information.

## Values visible during this session

- Total balance: **-₹100.00**
- Monthly income: **₹600.00**
- Monthly expenses: **₹700.00**
- Spending overview (last 4 weeks): **₹700.00**
- Budget shown: **₹500** limit with **₹700** spent

These are the values visible in the local test account at the time of the screenshot; they are not production or benchmark figures.

## Not yet verified in this session

- Creating, editing, and deleting a transaction after this startup.
- All payment-method dropdown options and preservation of legacy custom values.
- Budget create/edit/delete flows.
- Persistence after refresh and a fresh login.
- Automated test suite and production build on this branch after the latest changes.

## Result

**Partial smoke test passed:** backend startup, frontend-to-backend connectivity, sign-in, and dashboard rendering were confirmed. Complete feature QA remains pending.
