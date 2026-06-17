# Frontend Architecture Deep Dive

## Stack

- React 19 and Vite.
- React Router routes in `frontend/src/App.jsx`.
- Axios API client in `frontend/src/services/apiClient.js`.
- TanStack Query in `frontend/src/queryClient.js`.
- Tailwind CSS plus local component classes.
- Icons from `lucide-react`.

## Route Structure

```text
/                 HomePage
/transactions     TransactionsPage -> Transactions.jsx
/add-transactions AddTransactionsPage
/analysis         AnalysisPage
/investments      InvestmentPlanner
/portfolio        PortfolioPage
/sip-planner      SIPPlanner
/tax-planning     TaxPlanning
/login            LoginPage
/signup           SignupPage
```

All main app pages are protected by `ProtectedRoute`. Login and signup are public routes that redirect authenticated users to `/`.

## Auth State

`AuthContext.jsx` owns:

- `user`
- `loading`
- `isAuthenticated`
- `login`
- `logout`
- `register`
- `checkAuthStatus`

Tokens live in `localStorage` as `access_token` and `refresh_token`. On login/logout, `queryClient.clear()` prevents cross-user cached data bleed.

## API Client

`services/apiClient.js`:

- Uses `VITE_API_URL` or `http://127.0.0.1:8000`.
- Adds `Authorization: Bearer <access_token>`.
- On 401, attempts one refresh through `/auth/jwt/refresh/`.
- Shares a single `refreshPromise` to avoid duplicate refresh calls.
- Redirects to `/login?session=expired` when refresh fails.

`frontend/src/lib/api.js` is an older unused-looking client that reads `localStorage.access`; the active app uses `services/apiClient.js`.

## State Locations

- Auth state: React context.
- Dashboard/snapshot state: TanStack Query through `useFinancialSnapshot`.
- Transaction table state: local React state in `useTransactions`.
- Portfolio, SIP, recommendation pages: mostly page-local state plus service calls.
- Toasts: `components/common/ToastProvider.jsx`.
- Backend remains source of truth for persisted finance data.

## TanStack Query Usage

`queryClient.js` sets:

- `staleTime: 30_000`
- `refetchOnWindowFocus: false`
- `retry: 1`

Known query keys:

```text
financial-snapshot(month, year)
portfolio
transactions(params)
sip-plans
recommendation-sessions
```

`invalidateFinancialQueries()` invalidates all of those by first query key segment.

## Dashboard Flow

`HomePage` calls:

- `useFinancialSnapshot()` for snapshot, month transactions, portfolio, totals, SIP-aware surplus.
- `getFinancialInsights()` for AI/deterministic analysis.

Dashboard charting is frontend-derived from snapshot transactions and `SPENDING_CATEGORIES`.

## Planner Flow

`InvestmentPlanner`:

- Loads ledger-derived income and spending from `useFinancialSnapshot`.
- Posts profile to `/api/recommendations/`.
- Optimizes returned funds through `/api/portfolio/optimize/`.
- Can save recommendation sessions.
- Can add a recommended fund to portfolio through `/api/portfolio/purchase/`.

## Portfolio Flow

`PortfolioPage`:

- Loads `/api/portfolio/`.
- Adds holdings through `/api/portfolio/purchase/`.
- Sells holdings through `/api/portfolio/<id>/sell/`.
- Deletes holdings through `/api/portfolio/<id>/`, optionally deleting the linked purchase transaction.

## Tax Flow

`TaxPlanning`:

- Uses `useFinancialSnapshot` for unrealized portfolio context.
- Loads realized sales from `/api/portfolio/sales/`.
- Calculates hypothetical gains through `/api/capital-gains/`.
- Reuses `/api/analysis/` for tax analysis content.

## SIP Flow

`SIPPlanner`:

- Uses snapshot income, spending, and suggested SIP capacity.
- Posts to `/api/sip/recommend/`.
- Saves, edits, pauses/resumes, and deletes `/api/sip-plans/`.
- Active SIP plans reduce investable surplus in backend snapshots.

## Loading/Error Handling

Pages use page-local `loading` and `error` state. `useFinancialSnapshot` converts query errors through `getApiErrorMessage`. AI pages explicitly show Gemini fallback status when `fallback_used` is true.

