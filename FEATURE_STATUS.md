# Feature Status

## v2 Stable Update

The app now has a connected ledger, portfolio, planner, SIP, recommendation,
receipt, and tax flow. The most important old gaps below have been addressed:

- backend-owned `FinancialSnapshotService`
- receipt preview-before-save and atomic commit
- backend-owned portfolio purchase
- protected linked purchase transaction deletion
- portfolio sell lifecycle and realized sale history
- `investment_return` category separated from normal income
- consumption spending separated from investments/savings
- persisted SIP plans and recommendation sessions
- lightweight TanStack Query adoption for financial snapshot data

Rows below are retained as historical context and should be refreshed in a
future documentation-only pass.

| Feature | Backend | Frontend | API Connected | Working | Problems |
| ------- | ------- | -------- | ------------- | ------- | -------- |
| Authentication | Djoser + JWT configured; custom user serializers | Login/signup pages, `AuthContext`, protected routes | Yes | Mostly yes | No automatic refresh-token retry; tokens stored in `localStorage`; auth errors are basic |
| Transactions CRUD | `TransactionViewSet` list/create/patch/delete | Transactions page, add form, detail modal | Yes | Mostly yes | Detail modal uses old inline UI and BDT labels; no bulk create endpoint despite frontend saving multiple one-by-one |
| Transaction totals | Backend list response adds totals | Totals cards, dashboard, financial snapshot | Yes | Yes | Treats all non-income as expenses, including investment/savings; no separation of consumption vs wealth transfer |
| Transaction filters/search | django-filter/search/ordering/pagination | `useTransactions`, filters sidebar/search | Yes | Mostly yes | Filter param naming depends on django-filter internals; page size selector not fully exposed |
| PDF export | `TransactionPDFView`, `create_transaction_pdf` | Download modal and blob save | Yes | Yes | Monthly only; no preview; report styling is basic |
| Receipt extraction | Gemini image parser creates transactions | Receipt uploader and dashboard scanner | Yes | Conditional | Requires `GEMINI_API_KEY`; no review-before-save; no duplicate detection; `TransactionImage` not persisted |
| Monthly AI analysis | Gemini analysis endpoint | Dashboard, analysis page, tax analysis tab | Yes | Conditional | Requires Gemini; no deterministic fallback; tax page uses generic spending analysis |
| Dashboard | Backend data via transactions, analysis, portfolio | HomePage dashboard components | Partial | Partially | It combines data but does not yet provide strong financial storytelling or actionable workflow |
| Mutual fund recommendation | Advanced endpoint with data processing and scorer | Investment Planner | Yes | Mostly yes | Dataset processed per request; no persisted recommendation sessions; basic endpoint bypasses merged metadata |
| Portfolio optimization | SciPy Sharpe optimizer | Investment Planner optimize button | Yes | Yes | Simplified correlation; no user risk constraints; no efficient frontier explanation |
| SIP recommendation | Serializer + Groq/fallback SIP service | SIP Planner | Yes | Mostly yes | Uses Groq, not Gemini; no persisted SIP plan; not connected to recurring transactions |
| Portfolio CRUD | GET/POST/PATCH/DELETE APIs | Portfolio page; Investment Planner add-to-portfolio | Yes | Mostly yes | Frontend manually creates related transaction; `current_value` static; placeholder funds can pollute fund table |
| Capital gains tax | Capital gains endpoint and tax service | Tax Planning | Yes | Mostly yes | No sale model; no full tax report; no tax-loss harvesting API |
| User profile update | `PATCH /api/user/update/` | Not clearly surfaced | Backend only | Backend yes | Missing active frontend UI |
| Financial snapshot | No backend endpoint | `useFinancialSnapshot` frontend hook | Partial | Partially | Domain aggregation is frontend-owned; duplicates requests; should move backend-side |
| AI explainability | Recommendation reasons and analysis tips | Fund cards and AI insight cards | Partial | Basic | Explanations are shallow; not auditable or persisted |
| Portfolio-risk relationship | Fund risk exists, optimizer uses `sd` | Limited rendering | Partial | Basic | Existing portfolio holdings are not scored against user risk |
| Spending-investment relationship | Transactions can record investment category | Investment/portfolio pages create investment transactions | Partial | Partially | No backend guarantee or explicit link between transaction and holding |
| Tax-portfolio relationship | Tax endpoint independent; portfolio endpoint independent | Tax page can preload holdings | Partial | Partially | Portfolio tax exposure not calculated automatically |
| Recurring transactions | Field exists on Transaction | Checkbox exists | Partial | Weak | No scheduler, recurrence generation, or SIP automation |

## Current Working Core

The core user journey that currently works best:

1. Register/login.
2. Add transactions.
3. View transaction totals/dashboard.
4. Generate recommendations from cash-flow-derived profile.
5. Optimize recommended funds.
6. Add fund to portfolio and optionally create investment transaction.
7. Use portfolio holding in capital gains calculator.

## Most Important Missing Product Loop

The system still needs a backend-owned loop:

Transactions -> Financial Snapshot -> Risk Profile -> Recommendation -> Plan -> Portfolio -> Tax Impact -> Updated Financial Snapshot
