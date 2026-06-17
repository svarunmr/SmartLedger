# SmartLedgerAI Project State

## Project Overview

SmartLedgerAI is an AI-powered personal finance and investment intelligence platform. The current codebase combines a Django REST backend with a React/Vite frontend. The product direction is stronger than a simple CRUD expense tracker: the intended system should connect cash flow, transaction behavior, investment capacity, recommendations, portfolio allocation, tax effects, and AI explanations into one financial operating system.

The current implementation has many of the necessary backend pieces, but the frontend still behaves partly like a collection of feature pages. Some cross-module wiring has been started through `useFinancialSnapshot`, portfolio-to-transaction recording, and portfolio-aware tax planning, but there is not yet a single domain model or orchestrated financial intelligence layer.

## Architecture Summary

SmartLedgerAI currently uses:

| Layer | Technology | Current Role |
| --- | --- | --- |
| Backend API | Django, Django REST Framework | Authenticated REST APIs, transactions, analysis, portfolio, recommendations, tax |
| Auth | Djoser, Simple JWT | Registration, JWT login, current user, token auth |
| Database | SQLite | Development persistence |
| Data Science | pandas, NumPy, scikit-learn | Mutual fund preprocessing, feature engineering, scoring |
| Optimization | SciPy | Sharpe ratio allocation optimization |
| AI | Google Gemini, Groq fallback code | Receipt extraction, transaction analysis, SIP advice fallback |
| Frontend | React, Vite, Tailwind, axios | SPA UI, protected routes, dashboard, planning pages |
| Charts/UI | Recharts, Chart.js, MUI packages, lucide-react | Mixed chart/component ecosystem |

## Frontend Stack

Active frontend runtime:

- `src/App.jsx` owns the actual route tree.
- `src/AuthContext.jsx` owns auth state and JWT lifecycle.
- `src/services/apiClient.js` owns axios configuration and JWT injection.
- `src/services/*` wrap backend endpoints.
- `src/pages/*` are active page-level screens.
- `src/components/*` contain dashboard, transaction, auth, common UI components.
- `src/hooks/useTransactions.js` handles transaction table state.
- `src/hooks/useFinancialSnapshot.js` is the first cross-module money-flow hook.

There are also legacy or parallel files:

- `src/routes/AppRoutes.jsx`, `src/layouts/Navigation.jsx`, `src/layouts/Sidebar.jsx`, `src/Home.jsx`, `src/Login.jsx`, and `src/Signup.jsx` appear older or inactive relative to the current `App.jsx` routing.
- Multiple common component styles coexist: inline styles, Tailwind cards, older CSS files, MUI dependencies, and shadcn/radix dependencies.

## Backend Stack

Backend structure:

- Django project: `backend/autofinance`
- Main app: `backend/core`
- Models: `Transaction`, `TransactionImage`, `MutualFund`, `Portfolio`
- API wiring: `core/urls.py`, `autofinance/urls.py`
- Business logic: `core/services/*`, `analysis.py`, `image_to_transaction.py`, `transaction_to_pdf.py`
- Auth: Djoser + JWT endpoints under `/auth/`

The backend has a good foundation but currently mixes controller logic and business logic in `views.py`. There are no domain service boundaries for financial state, no event/signal system for keeping portfolio and transactions synchronized, and no central user financial profile model.

## AI/ML Systems

Current AI/ML subsystems:

- Mutual fund preprocessing: `services/data_processor.py`
- Recommendation scoring: `services/recommendation_engine.py`
- Portfolio optimization: `services/portfolio_optimizer.py`
- SIP advisory: `services/llm_integration.py`
- Transaction analysis: `analysis.py`
- Receipt extraction: `image_to_transaction.py`
- Tax calculations: `services/tax.py`

The strongest implemented intelligence layer is the mutual fund recommender and optimizer. The weakest integration is that AI outputs are not persisted, versioned, explained deeply, or linked into a longitudinal user financial profile.

## Feature Overview

Implemented or partially implemented:

- Authentication
- Transactions CRUD
- Transaction filtering, sorting, pagination, totals
- Receipt image extraction through Gemini
- Monthly AI analysis through Gemini
- PDF transaction export
- Mutual fund recommendation
- Portfolio optimization
- SIP recommendation
- Capital gains calculator
- Portfolio list/add/delete
- Some cross-module cash-flow usage through `useFinancialSnapshot`

## Current Status

The project is functional enough for a portfolio demo, but it is not yet a cohesive financial operating system. The backend has real financial/intelligence services. The frontend can call most APIs. The missing layer is orchestration: a user should not have to manually move from transactions to SIP to portfolio to tax and re-enter financial facts.

## Communication Flow

Current high-level flow:

1. User logs in with JWT.
2. Frontend stores access/refresh tokens in `localStorage`.
3. axios interceptor adds `Authorization: Bearer <token>`.
4. Pages call service wrappers.
5. Backend validates authenticated user and returns user-scoped data.
6. UI renders page-local state.

Early integrated flow:

1. Transactions totals feed `useFinancialSnapshot`.
2. `useFinancialSnapshot` feeds SIP and investment pages.
3. Investment and portfolio pages can create `investment` transactions.
4. Tax planning can load portfolio holdings into capital gains calculations.
5. Dashboard combines transactions and portfolio summary.

## Major Strengths

- Backend has real APIs, not just mock frontend state.
- JWT/Djoser auth is in place.
- Mutual fund recommender has feature engineering, scoring, and explainability fields.
- Portfolio optimizer uses SciPy rather than hand-written allocation guesses.
- Receipt extraction and analysis use AI services.
- Frontend has a service layer and protected routes.
- Recent work introduced cross-module financial snapshot logic.

## Current Weaknesses

- `views.py` is too large and mixes validation, orchestration, and response logic.
- Frontend pages still duplicate financial calculations and UI patterns.
- Transaction totals treat all non-income categories as expenses, including `investment` and `savings`; this may be correct for cash flow but not for financial health/net worth.
- Portfolio entries do not track live NAV updates; `current_value` is static unless manually changed.
- SIP planning uses ledger values but does not create a recurring plan or transaction schedule.
- Tax planning uses portfolio holdings but does not calculate tax-loss harvesting from actual holdings.
- Gemini and Groq integrations are inconsistent: settings exposes Gemini, SIP uses `GROQ_API_KEY`.
- API constants in `utils/constants.js` are stale and differ from real endpoints.
- Legacy route/hash files remain and can confuse future development.

## Scalability Concerns

- SQLite is suitable for development only.
- Dataset processing is done per recommendation request; no caching layer.
- No background tasks for NAV updates, AI analysis, scheduled recurring transactions, or portfolio valuation.
- No service layer for user financial profile aggregation.
- No tests for recommendation outputs, tax calculations, receipt parsing, or API contracts.
- No API versioning.
- No explicit audit trail for financial decisions or generated AI advice.

## Upgrade Opportunities

Recommended phased direction:

1. Stabilize contracts: document and enforce API schemas.
2. Create a backend `FinancialSnapshotService` to compute cash flow, investable surplus, net worth, savings rate, portfolio value, and tax exposure.
3. Replace frontend-only snapshot calculations with backend-calculated financial intelligence.
4. Add portfolio valuation updates from NAV data.
5. Add recurring transaction/planned SIP model.
6. Add recommendation sessions and persist explanations.
7. Create a single financial command center that tells the user's money story rather than showing disconnected cards.

## System Communication Analysis

| Relationship | Current State | Missing Work |
| --- | --- | --- |
| Transactions -> Portfolio | Portfolio and investment pages can create `investment` transactions from frontend actions | Backend should own the relationship and store a reference between holding and ledger transaction |
| Transactions -> SIP | SIP Planner reads ledger income/expense through `useFinancialSnapshot` | No SIP plan model, no recurring transaction generation, no automatic affordability updates |
| Transactions -> Tax | Tax analysis reuses transaction analysis; capital gains can use portfolio holdings | No tax categorization report, no realized gains, no transaction-linked sale events |
| Transactions -> Insights | Analysis endpoint uses monthly transactions and previous month comparison | No deterministic fallback, no stored insight history, no portfolio context |
| Portfolio -> Risk Analysis | Holdings expose fund metrics through nested fund object | Existing portfolio is not scored against user risk or diversification targets |
| Portfolio -> Recommendations | Investment Planner can add recommended funds to portfolio | Recommendations do not consider existing holdings deeply enough to avoid overlap |
| Spending -> Financial Health | Dashboard score can come from AI analysis; totals are rendered | Score is AI-only and not backed by deterministic financial ratios |
| Savings -> Investment Capacity | `useFinancialSnapshot` computes available cash and suggested SIP | Should be backend-owned and distinguish savings, investments, expenses, and obligations |

## UX Problem Analysis

- Dashboard should become a financial brief: current cash position, what changed, what needs attention, and the next best action.
- Navigation is route-based and functional, but the product workflow is still page-based rather than journey-based.
- Financial hierarchy needs improvement: net worth, cash flow, obligations, investments, and tax exposure should be visually separated.
- AI explainability is present but shallow. Users need to know which data drove an insight.
- Empty states should guide next action: add salary, upload receipt, add portfolio, generate recommendation.
- Loading/error states exist but are inconsistent across pages.
- Mobile and desktop responsiveness are partially handled but not governed by one layout system.
- Several labels contain mojibake currency symbols from previous encoding issues.

## Phased Upgrade Roadmap

### Phase 1: Stabilize Existing Product

- Remove inactive legacy frontend files.
- Consolidate duplicate service wrappers.
- Fix stale endpoint constants.
- Normalize UI components and financial labels.
- Add refresh-token handling or explicit session-expired flow.

### Phase 2: Backend Financial Intelligence Layer

- Add `FinancialSnapshotService`.
- Add `/api/financial-snapshot/`.
- Return income, spending, savings, investable surplus, portfolio value, net worth, tax exposure, risk indicators.
- Move frontend financial calculations into backend.

### Phase 3: Connected Investment Workflow

- Persist recommendation sessions.
- Add SIP plan model.
- Add planned/recurring investment transactions.
- Connect portfolio creation to ledger entries in backend.
- Compare recommended allocation with current portfolio allocation.

### Phase 4: Tax and Portfolio Intelligence

- Add realized/unrealized gains reporting.
- Expose tax harvesting recommendations.
- Add ELSS/tax-saving fund recommendations.
- Add NAV update process.

### Phase 5: Product-Quality AI Layer

- Persist AI analysis runs.
- Store prompt/model/version/source-data metadata.
- Add deterministic fallback insights.
- Make AI explanations cite user data points.
