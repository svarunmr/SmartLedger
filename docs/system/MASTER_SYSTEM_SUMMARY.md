# Master System Summary

SmartLedgerAI v2 is a Django REST Framework plus React/Vite personal finance app. Its core idea is that the transaction ledger is the monthly cash-flow source of truth, while portfolio holdings, portfolio sales, SIP plans, and recommendations enrich that ledger into planning and analysis workflows.

## Architecture

```text
React pages and components
  -> frontend services/apiClient.js
  -> JWT-protected DRF endpoints
  -> serializers and domain services
  -> Django models
  -> Gemini where configured, deterministic fallback otherwise
```

Most backend endpoint behavior currently lives in `backend/core/views/legacy.py`. Domain calculations live in `backend/core/services/`, especially `financial_snapshot.py`, `portfolio_lifecycle.py`, `recommendation_engine.py`, `portfolio_optimizer.py`, `llm_integration.py`, and `gemini_client.py`.

## Most Important Flows

Transactions drive monthly dashboard facts:

```text
Transaction -> FinancialSnapshotService -> Dashboard / Planner / SIP / Tax
```

Portfolio purchase connects holdings to the ledger:

```text
purchase -> optional investment Transaction -> Portfolio
```

Portfolio sale records realized gain:

```text
sell -> optional investment_return Transaction -> PortfolioSale -> update/delete holding
```

Recommendations are deterministic-first:

```text
profile -> risk score -> CSV fund scoring -> Gemini explanation fallback
```

AI is additive, not required:

```text
Gemini success -> AI content
Gemini failure / invalid JSON / timeout -> deterministic response
```

## Critical Formulas

```text
net_cash_flow =
  income + investment_returns
  - spending - investments - savings - tax - transfers
```

```text
investable_surplus =
  max(income - spending - tax - transfers - active_sip_amount, 0)
```

```text
cost_basis_for_sold_units =
  holding_invested_amount * sell_units / holding_units
```

```text
realized_gain =
  sell_units * sell_price - cost_basis_for_sold_units
```

## Consistency Guarantees

- Finance APIs are user-scoped.
- Linked portfolio purchase transactions cannot be directly deleted.
- Portfolio purchase and sale endpoints are atomic.
- Portfolio sale uses row locking with `select_for_update()`.
- Receipt commit is atomic.
- Active SIP plans reduce investable surplus; paused/completed plans do not.
- Realized and unrealized gains are kept separate.

## Frontend Interaction

`AuthContext` owns authentication state. `apiClient` owns bearer-token injection and refresh. `useFinancialSnapshot` is the main shared financial context hook for dashboard, planner, SIP, and tax pages. Mutations call `invalidateFinancialQueries()`, although transaction table state still uses an older local hook.

## Known Limits

- Legacy backend view concentration.
- Local CSV fund data, no live NAV.
- Manual current portfolio values.
- Simplified tax calculations.
- Mixed frontend state patterns.
- Synchronous Gemini calls.
- No scheduler or background task queue.

## Deployment Overview

Backend defaults to SQLite and localhost CORS. Configure production `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, CORS, database, and `GEMINI_API_KEY`. Frontend uses `VITE_API_URL` or defaults to `http://127.0.0.1:8000`.

