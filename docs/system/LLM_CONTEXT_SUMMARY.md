# SmartLedgerAI v2 LLM Context Summary

## Purpose

SmartLedgerAI v2 is a connected personal finance intelligence app. It tracks ledger transactions, builds deterministic monthly financial snapshots, manages mutual fund portfolio holdings and sales, recommends investments, plans SIPs, estimates tax, parses receipts with Gemini, and falls back to deterministic logic whenever AI is unavailable.

This file is optimized as compact context for future AI-assisted development.

## Stack

Backend:

- Django + Django REST Framework
- Djoser + Simple JWT for auth
- SQLite locally via `dj-database-url`; Postgres-compatible through `DATABASE_URL`
- `django-filter` for transaction filtering
- `google-genai` for Gemini
- `pandas`, `numpy`, `scipy` for fund data processing and optimization

Frontend:

- React + Vite
- React Router
- Axios
- TanStack Query, partially adopted
- Tailwind CSS and local component libraries
- `lucide-react` icons

Key entry points:

- Backend settings: `backend/autofinance/settings.py`
- Backend routes: `backend/autofinance/urls.py`, `backend/core/urls.py`
- Backend models: `backend/core/models.py`
- Main backend endpoint implementation: `backend/core/views/legacy.py`
- Backend services: `backend/core/services/`
- Frontend routes: `frontend/src/App.jsx`
- Frontend API client: `frontend/src/services/apiClient.js`
- Query config: `frontend/src/queryClient.js`

## Architecture Shape

```text
React/Vite frontend
  -> Axios apiClient with JWT bearer token
  -> /auth/* Djoser + Simple JWT
  -> /api/* DRF endpoints
  -> serializers + services
  -> Django models
  -> optional Gemini
  -> deterministic fallback on AI/provider failure
```

Most backend view logic still lives in `core/views/legacy.py`. The named files under `core/views/` mostly re-export classes from `legacy.py`, except `meta.py`, which implements metadata and Gemini status endpoints. This is important technical debt: the architecture is domain-oriented in routes and services, but not yet fully separated in views.

## Data Model Summary

Core models:

- `Transaction`: user ledger row with `category`, `date`, `description`, `amount`, `is_recurring`.
- `TransactionImage`: legacy upload image model.
- `MutualFund`: fund metadata and derived performance/risk fields.
- `Portfolio`: user holding linked to a fund and optionally to a purchase transaction.
- `PortfolioSale`: realized sale record with sold units, sale value, cost basis, realized gain, and optional linked transaction.
- `SIPPlan`: saved monthly SIP commitment with status `active`, `paused`, or `completed`.
- `RecommendationSession`: saved recommendation input/output JSON.

Important relationships:

```text
User -> Transaction / Portfolio / PortfolioSale / SIPPlan / RecommendationSession
MutualFund -> Portfolio
Portfolio.purchase_transaction -> Transaction SET_NULL
PortfolioSale.portfolio -> Portfolio SET_NULL
PortfolioSale.linked_transaction -> Transaction SET_NULL
```

## Backend Services

- `financial_snapshot.py`: central deterministic monthly finance facts.
- `transaction_engine.py`: category-grouped amount summing.
- `portfolio_lifecycle.py`: unrealized gain and sale gain formulas.
- `recommendation_engine.py`: user risk score and fund scoring.
- `portfolio_optimizer.py`: Sharpe-ratio allocation optimization.
- `data_processor.py`: mutual fund CSV merge, cleaning, feature engineering.
- `gemini_client.py`: Gemini client, timeouts, retries, JSON parsing, fallback payloads.
- `llm_integration.py`: prompts and deterministic fallback logic for SIP and explanations.
- `receipt_engine.py`: receipt image validation.
- `tax.py`: capital gains tax calculator.

## Auth And Security Flow

Frontend stores `access_token` and `refresh_token` in `localStorage`.

```text
POST /auth/jwt/create/
  -> store tokens
  -> GET /auth/users/me/
  -> AuthContext user state
```

`apiClient.js` attaches `Authorization: Bearer <access_token>`. On `401`, it refreshes once via `/auth/jwt/refresh/`, stores the new access token, retries the original request, and redirects to `/login?session=expired` if refresh fails.

Finance APIs are user-scoped by filtering with `request.user`. Staff users do not get cross-user ledger visibility through APIs.

## Frontend State And Query Flow

Global state:

- `AuthContext.jsx` owns user/auth/loading and login/logout/register.
- `ToastProvider` owns toast notifications.
- `queryClient.js` owns TanStack Query defaults and invalidation.

TanStack Query keys:

```text
financial-snapshot(month, year)
portfolio
transactions(params)
sip-plans
recommendation-sessions
```

`invalidateFinancialQueries()` invalidates all financial keys by first key segment. It is intentionally broad because transactions, portfolio actions, SIP plans, and recommendation sessions can affect multiple screens.

Important caveat: transaction table state still uses the older local-state `useTransactions` hook. TanStack invalidation alone does not refresh that page unless the page calls `fetchTransactions()` or remounts.

`useFinancialSnapshot()` is the main shared finance hook. It fetches:

- `/api/financial-snapshot/`
- month-bounded `/api/transactions/`
- `/api/portfolio/`

It normalizes dashboard/planner/tax facts for Home, Investment Planner, SIP Planner, and Tax Planning.

## Financial Snapshot Logic

`FinancialSnapshotService` is the central source for deterministic finance calculations. It filters monthly transactions by user, year, and month, then computes grouped facts.

Category groups come from `backend/core/constants.py`:

- income: `income`
- spending: `food`, `transport`, `utilities`, `entertainment`, `health`, `education`, `clothing`, `housing`, `miscellaneous`
- investments: `investment`
- investment returns: `investment_return`
- savings: `savings`
- tax: `tax`
- transfers: `transfer`

Core formulas:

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
savings_rate =
  ((savings + investments + max(net_cash_flow, 0)) / income) * 100
```

Only active SIP plans reduce investable surplus. Paused and completed plans are retained but ignored for surplus.

Snapshot also includes:

- portfolio invested/current/unrealized gain
- realized sale totals from `PortfolioSale`
- financial health score, flags, positive signals
- next best actions

## Transaction Consistency Rules

Critical business rule: investments and savings are wealth-building outflows, not consumption spending.

Other rules:

- Transaction amounts must be positive.
- Transaction APIs are user-scoped.
- Portfolio purchase transactions are protected from direct transaction deletion.
- Receipt commit is atomic: one invalid row rejects the whole batch.
- Sale proceeds are category `investment_return`, not `income`.
- `investment_return` improves cash flow but does not count as normal salary/income.
- Mutations should invalidate financial queries or manually refresh local state.

## Portfolio Lifecycle

Preferred purchase endpoint:

```text
POST /api/portfolio/purchase/
```

Flow:

```text
validate payload
  -> get/create MutualFund
  -> optional Transaction(category=investment)
  -> create Portfolio holding
  -> link purchase_transaction if created
```

Sell endpoint:

```text
POST /api/portfolio/{id}/sell/
```

Flow:

```text
select_for_update holding
  -> validate sell units/price/date
  -> reject oversell
  -> calculate proportional cost basis
  -> optional Transaction(category=investment_return)
  -> create PortfolioSale
  -> reduce holding or delete if fully sold
```

Sale formulas:

```text
cost_basis = invested_amount * sell_units / holding_units
sale_value = sell_units * sell_price
realized_gain = sale_value - cost_basis
```

Partial sells reduce:

```text
remaining_units = original_units - sell_units
remaining_invested = original_invested - cost_basis
remaining_current = original_current * remaining_units / original_units
```

Unrealized gains are active holding valuation differences. Realized gains are stored in `PortfolioSale`.

## Recommendation Engine

Advanced recommendations:

```text
POST /api/recommendations/
```

Flow:

```text
validate profile
  -> calculate_user_risk_score()
  -> load_and_process_data()
  -> recommend_funds()
  -> Gemini explanations if available
  -> deterministic recommendation_reason fallback
```

Risk score considers:

- age
- monthly surplus
- investment horizon
- investment goal

Fund scoring considers:

- return performance
- risk fit
- Sharpe
- rating
- expense penalty
- volatility penalty

The fund dataset is local CSV-based, not live market data. Gemini does not choose funds; it only explains the deterministic selected set.

Portfolio optimization:

```text
POST /api/portfolio/optimize/
```

Uses SciPy SLSQP to maximize Sharpe ratio with simplified 0.5 cross-fund correlation and allocations rounded to 5%.

## AI And Gemini Flow

Gemini usage:

- receipt extraction
- financial analysis text/JSON
- SIP recommendation text
- recommendation explanations
- Gemini status diagnostics

Central file: `backend/core/services/gemini_client.py`.

AI call pattern:

```text
build prompt
  -> generate_text()
  -> timeout/retry wrapper
  -> parse text or JSON
  -> return AI response
  -> fallback payload on failure
```

JSON recovery handles:

- plain JSON
- fenced Markdown JSON
- embedded object substring
- embedded array substring

Fallback payloads include:

- `ai_available: false`
- `fallback_used: true`
- `message`
- `error_type`
- `error_message`
- deterministic fields needed by frontend

Gemini status endpoint:

```text
GET /api/meta/gemini-status/
```

It checks key configuration, SDK import, model list sample, and a simple text generation request.

## Important APIs

Auth:

- `POST /auth/users/`
- `POST /auth/jwt/create/`
- `POST /auth/jwt/refresh/`
- `GET /auth/users/me/`

Ledger:

- `GET/POST /api/transactions/`
- `PATCH/DELETE /api/transactions/{id}/`
- `GET /api/transactions/pdf/download/`

Receipt:

- `POST /api/image-to-transaction/preview/`
- `POST /api/image-to-transaction/commit/`
- legacy `POST /api/image-to-transaction/`

Snapshot/analysis:

- `GET /api/financial-snapshot/`
- `GET /api/analysis/`

Portfolio:

- `GET/POST /api/portfolio/`
- `PATCH/DELETE /api/portfolio/{id}/`
- `POST /api/portfolio/purchase/`
- `GET /api/portfolio/sales/`
- `POST /api/portfolio/{id}/sell/`
- `POST /api/portfolio/optimize/`

Recommendations/SIP:

- `POST /api/recommendations/`
- `POST /api/mutual-funds/recommend/`
- `GET/POST /api/recommendation-sessions/`
- `GET/DELETE /api/recommendation-sessions/{id}/`
- `POST /api/sip/recommend/`
- `GET/POST /api/sip-plans/`
- `PATCH/DELETE /api/sip-plans/{id}/`

Tax/meta:

- `POST /api/capital-gains/`
- `GET /api/meta/transaction-categories/`
- `GET /api/meta/gemini-status/`

## Critical Business Rules

- Backend is source of truth for financial calculations.
- Ledger categories determine how money affects cash flow.
- Investments/savings are not spending.
- Sale proceeds are investment returns, not income.
- Realized and unrealized gains must not be merged.
- Active SIP commitments reduce investable surplus.
- Portfolio linked purchase transactions are guarded.
- User data must always remain user-scoped.
- AI failures should never break core finance workflows.

## Known Limitations

- `core/views/legacy.py` is too large and should be split.
- Frontend state is mixed between TanStack Query and local state.
- No live NAV or market data feed.
- Portfolio current values are manual.
- Tax logic is simplified; no full tax-lot or financial-year report engine.
- Recommendation data is local CSV-based.
- Gemini calls are synchronous request/response operations.
- No background scheduler, queue, broker integration, or SIP automation.
- Duplicate recommendation sessions are possible.
- Some old compatibility code remains, such as `frontend/src/lib/api.js`.

