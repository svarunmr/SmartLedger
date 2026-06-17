# SmartLedgerAI

SmartLedgerAI v2 is a connected personal finance intelligence app built with
Django REST Framework and React/Vite. The current architecture links ledger
transactions, portfolio holdings, realized sale history, tax planning, SIP
plans, recommendations, and a deterministic financial snapshot.

## Core Stack

- Backend: Django, Django REST Framework, Djoser, Simple JWT
- Frontend: React, Vite, Tailwind, Axios, TanStack Query
- Data: SQLite in local development
- AI integrations: Gemini-only receipt extraction, analysis, and recommendation explanations with deterministic fallbacks

## Environment

Create `backend/.env` for local backend configuration:

```bash
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3-flash-preview
```

If `GEMINI_API_KEY` is missing, SmartLedgerAI returns deterministic fallback
analytics and explanations instead of failing silently.

## Stable v2 Workflows

- Transactions are the ledger source for monthly cash-flow facts.
- Investments and savings are separated from consumption spending.
- Portfolio purchases can create linked investment ledger transactions.
- Linked purchase transactions are protected from direct deletion.
- Portfolio sales create realized sale records and optional
  `investment_return` ledger transactions.
- Tax planning distinguishes unrealized portfolio gains from realized sales.
- FinancialSnapshotService powers Dashboard, SIP, planner, and tax summaries.

## Verification

Backend:

```bash
cd backend
venv\Scripts\python.exe manage.py test
venv\Scripts\python.exe manage.py makemigrations --check --dry-run
```

Frontend:

```bash
cd frontend
npm run build
```
