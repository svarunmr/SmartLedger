# Debugging Guide

## Gemini Failures

Check:

```text
GET /api/meta/gemini-status/
```

Look for:

- `configured`
- `sdk_import_ok`
- `text_generation_ok`
- `model`
- `error_type`
- `error_message`

Common causes:

- missing `GEMINI_API_KEY`
- stale `GEMINI_MODEL`
- SDK import failure
- timeout
- malformed JSON from model

## Stale Dashboard

Check:

- Did mutation call `invalidateFinancialQueries()`?
- Is the page using TanStack Query or local state?
- Is `useFinancialSnapshot.refresh()` needed after a page-local mutation?
- Are transaction dates in the selected month/year?

## Query Invalidation

Relevant file: `frontend/src/queryClient.js`.

Confirm first query key is one of:

```text
financial-snapshot
portfolio
transactions
sip-plans
recommendation-sessions
```

## Portfolio Drift

Check:

- `Portfolio.invested_amount`
- `Portfolio.current_value`
- `Portfolio.units`
- `PortfolioSale.cost_basis`
- `PortfolioSale.realized_gain`
- linked `investment` and `investment_return` transactions

Partial sell math is in `backend/core/services/portfolio_lifecycle.py`.

## Recommendation Duplicates

Check:

- CSV duplicate scheme names before/after `load_and_process_data()`.
- `recommend_funds()` dedupe by `scheme_name`.
- `RecommendationSession` has no uniqueness guard.

## Tax Inconsistencies

Separate:

- unrealized gains from active `Portfolio`
- realized gains from `PortfolioSale`
- hypothetical calculator result from `/api/capital-gains/`

These are related but not the same source.

## Receipt Parsing Failures

Check:

- file type is JPEG/JPG/PNG/WEBP
- size <= 5MB
- Gemini status endpoint
- preview response `fallback_used` and `message`
- commit payload categories and positive amounts

Commit is atomic; one bad row rejects all rows.

## Auth Refresh Failures

Check:

- `access_token` and `refresh_token` in localStorage
- `/auth/jwt/refresh/` response
- app redirect to `/login?session=expired`
- whether a request retried once with `_retry`

## Useful Commands

```powershell
cd backend
venv\Scripts\python.exe manage.py test
venv\Scripts\python.exe manage.py shell
venv\Scripts\python.exe manage.py showmigrations

cd frontend
npm run build
npm run lint
```

