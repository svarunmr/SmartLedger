# SmartLedgerAI v2 Project Overview

SmartLedgerAI v2 is a personal finance intelligence app with a Django REST Framework backend and a React/Vite frontend. The system connects ledger transactions, monthly financial snapshots, portfolio holdings, realized portfolio sales, SIP plans, tax planning, receipt parsing, and mutual fund recommendations.

## Runtime Shape

```text
React/Vite frontend
  -> Axios apiClient with JWT bearer token
  -> /auth/* Djoser + Simple JWT
  -> /api/* Django REST Framework core app
  -> SQLite/Postgres via dj-database-url
  -> Gemini via google-genai when GEMINI_API_KEY is configured
```

## Primary Source Areas

- Backend settings and top-level routes: `backend/autofinance/settings.py`, `backend/autofinance/urls.py`.
- Backend app routes: `backend/core/urls.py`.
- Models: `backend/core/models.py`.
- Most runtime view behavior: `backend/core/views/legacy.py`; files under `backend/core/views/*.py` mostly re-export classes from `legacy.py`, except metadata endpoints in `meta.py`.
- Domain services: `backend/core/services/`.
- Frontend routes: `frontend/src/App.jsx`.
- Frontend API client: `frontend/src/services/apiClient.js`.
- Query cache: `frontend/src/queryClient.js`.
- Frontend pages: `frontend/src/pages/`.
- Frontend services: `frontend/src/services/`.
- Frontend dashboard snapshot hook: `frontend/src/hooks/useFinancialSnapshot.js`.

## Major Domains

- Ledger: `Transaction` records income, consumption spending, investments, savings, tax, transfers, and investment returns.
- Portfolio: `Portfolio` holdings link to `MutualFund` and optionally to a purchase `Transaction`.
- Sales: `PortfolioSale` stores realized sale values, proportional cost basis, realized gain, and optional linked `investment_return` transaction.
- SIP: `SIPPlan` stores active, paused, or completed monthly commitments.
- Recommendations: `RecommendationSession` stores user profile input and recommendation output snapshots.
- AI: Gemini powers receipt parsing, analysis, SIP text, and recommendation explanations, but deterministic fallbacks are built into services.

## Key Design Decisions

- The backend is source of truth for financial calculations.
- Frontend cache invalidation is broad and domain-oriented through `invalidateFinancialQueries()`.
- Investments and savings are not treated as consumption spending.
- Portfolio purchases and sales can create ledger transactions to keep dashboard cash flow connected.
- Realized gains are recorded through `PortfolioSale`; unrealized gains remain valuation-only.
- User data is scoped by authenticated user in API querysets.

## Known Architecture Reality

This is v2, but the backend still has a legacy concentration point: `core/views/legacy.py` contains most endpoint logic. Wrapper modules give cleaner names but do not yet separate implementation ownership. The frontend also mixes older local state hooks (`useTransactions`, `useDashboard`) with newer TanStack Query usage (`useFinancialSnapshot`).

