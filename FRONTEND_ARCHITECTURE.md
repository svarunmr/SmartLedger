# Frontend Architecture

## Runtime Entry

Active entry path:

- `src/main.jsx`
- `src/App.jsx`
- `src/AuthContext.jsx`

`App.jsx` defines the actual active route tree with `BrowserRouter`. The older `src/routes/AppRoutes.jsx` exists but is not currently used by `App.jsx`.

## Routing Structure

Active routes:

| Path | Component | Access |
| --- | --- | --- |
| `/login` | `LoginPage` | Public |
| `/signup` | `SignupPage` | Public |
| `/` | `HomePage` | Protected |
| `/transactions` | `TransactionsPage` -> `Transactions` | Protected |
| `/add-transactions` | `AddTransactionsPage` | Protected |
| `/analysis` | `AnalysisPage` | Protected |
| `/investments` | `InvestmentPlanner` | Protected |
| `/portfolio` | `PortfolioPage` | Protected |
| `/sip-planner` | `SIPPlanner` | Protected |
| `/tax-planning` | `TaxPlanning` | Protected |

Protected routes check `AuthContext.isAuthenticated`. If not authenticated, users are redirected to `/login`.

## Component Hierarchy

High-level hierarchy:

```text
main.jsx
  App
    ErrorBoundary
      BrowserRouter
        AuthProvider
          AppContent
            Navbar
            Routes
              HomePage
                DashboardHeader
                StatsCards
                SpendingChart
                AIInsights
                ExpenseBreakdown
                RecentTransactions
                ReceiptScanner
                QuickActions
              TransactionsPage
                Transactions
                  SearchBar
                  FiltersSidebar
                  TotalsSummary
                  TransactionTable
                  TransactionDetailModal
                  DownloadModal
              AddTransactionsPage
                MultiTransactionForm
                  ReceiptUploader
              AnalysisPage
              InvestmentPlanner
              PortfolioPage
              SIPPlanner
              TaxPlanning
```

## Shared Components

Common components:

- `DashboardCard`
- `PremiumButton`
- `Modal`
- `Button`
- `Input`
- `ErrorMessage`
- `SuccessMessage`
- `LoadingSpinner`
- `ErrorBoundary`

Issue: common components are not stylistically unified. Some use Tailwind, some inline styles, some old CSS assumptions.

## Service Layer

Primary service pattern:

- `apiClient.js` creates axios instance.
- Service files call backend endpoints.
- `api.js` re-exports services for backward compatibility.

Service files:

- `authService.js`
- `transactionService.js`
- `analyticsService.js`
- `aiService.js`
- `recommendationService.js`
- `portfolioService.js`
- `taxPlanningService.js`

Problems:

- `analyticsService.js` and `aiService.js` both wrap `/api/analysis/`.
- `recommendationService.js` and `aiService.js` duplicate recommendation/SIP/capital-gains wrappers.
- `utils/constants.js` has stale `API_ENDPOINTS` that do not match real active endpoints.
- `api.js` backward-compatibility exports encourage mixed import styles.

## State Management

Current state management:

- `AuthContext` handles global auth state.
- Page-level `useState` handles most page data.
- `useTransactions` handles transaction table state.
- `useFinancialSnapshot` aggregates monthly transaction totals and portfolio summary.

There is no global financial domain store, query cache, or event bus. Cross-page synchronization depends on each page refetching.

## Auth Handling

Flow:

1. User logs in.
2. Backend returns JWT pair.
3. Tokens are stored in `localStorage`.
4. `AuthContext` fetches `/auth/users/me/`.
5. axios interceptor attaches access token.
6. On `401`, tokens are removed.

Missing:

- No automatic refresh-token retry.
- No centralized auth error UI.
- Token storage in `localStorage` is simple but has security tradeoffs.

## Chart System

Packages installed:

- `recharts`
- `chart.js`
- `react-chartjs-2`
- `@mui/x-charts`
- `react-circular-progressbar`

Current use:

- Dashboard score uses `react-circular-progressbar`.
- Spending/expense components likely use chart packages locally.

Problem: chart stack is over-provisioned and inconsistent.

## Reusable UI Systems

Current UI is in transition:

- Tailwind is active.
- Some older CSS files remain.
- Several components still use inline styles.
- Cards/buttons have multiple style systems.

Recommendation: define one design system for fintech surfaces: page shell, metric cards, forms, tables, modals, empty states, insight cards.

## Current UX Problems

- Dashboard does not yet tell a unified financial story.
- AI insight empty states are generic.
- Transactions table is card-based, not dense enough for high-volume financial records.
- Transaction detail modal still uses older inline styles and BDT labels.
- SIP and Tax pages contain mojibake currency text in labels.
- Planning pages show calculations but do not guide the user through a financial workflow.
- Receipt scanning saves transactions immediately; this reduces user trust.
- Portfolio page does not show risk, allocation, diversification, or connection to recommended funds beyond add/list.
- Mobile responsiveness exists but is inconsistent across pages.

## Missing Integrations

- No single financial health endpoint.
- No persisted investment plan.
- No recurring SIP schedule.
- No transaction-to-portfolio linkage ID.
- No tax harvesting based on real holdings.
- No saved recommendation sessions.
- No user risk profile persistence.
- No live NAV update pipeline.

## Legacy or Dead Code Candidates

Likely inactive under current `App.jsx`:

- `src/routes/AppRoutes.jsx`
- `src/layouts/Navigation.jsx`
- `src/layouts/Sidebar.jsx`
- `src/layouts/Topbar.jsx`
- `src/Home.jsx`
- `src/Login.jsx`
- `src/Signup.jsx`
- Some CSS files from older UI

These should be confirmed before deletion, then removed or archived.
# SmartLedgerAI v2 Frontend Architecture

The frontend remains React + Vite + Tailwind with a cleaned service layer.

## Data Access

- Domain services live in `frontend/src/services/`.
- `apiClient.js` centralizes JWT attachment and refresh retry handling.
- `useFinancialSnapshot` now uses TanStack Query while preserving its old return shape.
- `queryClient.js` defines shared query keys for incremental cache migration.

## Reliability

- `ToastProvider` provides a lightweight notification surface.
- `utils/apiError.js` normalizes API error messages.
- Dashboard/planner/tax screens should prefer backend snapshot fields over local financial formulas.

## Category Display

Frontend constants include the backend-supported categories, including
`investment_return`. The backend also exposes `/api/meta/transaction-categories/`
for future metadata-driven category UI.

