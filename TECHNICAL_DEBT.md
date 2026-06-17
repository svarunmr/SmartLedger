# Technical Debt

## v2 Stable Update

Addressed:

- `views.py` is now a `views/` package with domain import modules.
- Financial snapshot logic is backend-owned.
- Portfolio purchase/sell workflows are backend-owned.
- Linked ledger transactions are protected from stale portfolio drift.
- Receipt extraction has preview and atomic commit paths.
- Financial category groups are centralized in backend constants.

Remaining:

- `views/legacy.py` still contains the original large implementations and
  should be thinned gradually into the new domain modules.
- TanStack Query migration is incremental; most page-level mutations still call
  local refresh functions.
- Category metadata endpoint exists, but most frontend forms still use local
  constants as a compatibility fallback.
- AI-backed endpoints still depend on external provider availability.

## Architecture Debt

### Large `views.py`

`backend/core/views.py` contains too many responsibilities:

- transaction CRUD orchestration
- receipt extraction orchestration
- analysis orchestration
- PDF generation
- recommendations
- optimization
- SIP
- tax
- portfolio CRUD

Recommended action: split by domain or introduce service classes.

### Business Logic Split Across Layers

Business logic currently lives in:

- backend services
- serializers
- views
- frontend hooks
- frontend pages

Example: portfolio purchase creates the holding through the backend but creates the matching investment transaction in the frontend. This is fragile.

Recommended action: move financial workflows into backend services.

### No Backend Financial Snapshot

`useFinancialSnapshot` calculates:

- monthly income
- monthly expenses
- available cash
- SIP capacity
- portfolio summary

This should become a backend endpoint because it is core domain logic.

## API Debt

### Duplicate Service Wrappers

Duplicated wrappers exist:

- `analyticsService.getFinancialAnalysis`
- `aiService.getFinancialInsights`
- `recommendationService.getRecommendations`
- `aiService.getAIRecommendations`
- `recommendationService.calculateCapitalGains`
- `taxPlanningService.calculateCapitalGains`

Recommended action: consolidate service files by domain.

### Stale API Constants

`utils/constants.js` includes endpoints like:

- `/api/auth/login/`
- `/api/recommendations/sip/`
- `/api/tax/capital-gains/`

These do not match active backend routes.

Recommended action: update or remove `API_ENDPOINTS`.

### No Refresh Token Handling

`apiClient` clears tokens on 401 but does not call `/auth/jwt/refresh/`.

Recommended action: add refresh flow or intentionally require login with better messaging.

## Frontend Debt

### Legacy Files

Likely inactive files remain:

- `src/routes/AppRoutes.jsx`
- `src/layouts/Navigation.jsx`
- `src/layouts/Sidebar.jsx`
- `src/layouts/Topbar.jsx`
- `src/Home.jsx`
- `src/Login.jsx`
- `src/Signup.jsx`

Recommended action: confirm usage, then delete or archive.

### Mixed Styling Systems

The codebase uses:

- Tailwind
- inline styles
- CSS files
- MUI packages
- radix/shadcn dependencies

Recommended action: standardize around Tailwind plus a small internal component system.

### Inconsistent Components

Examples:

- `Button` uses inline styles.
- `PremiumButton` uses Tailwind.
- `TransactionDetailModal` uses old inline styles and BDT labels.
- `DashboardCard` uses Tailwind.

Recommended action: migrate legacy inline forms/modals to common Tailwind components.

### Weak Empty and Loading States

Some screens have loading states, but they are inconsistent. AI feature failures often appear as generic errors.

Recommended action: define reusable empty/error/loading states for fintech workflows.

## Financial Logic Debt

### Expenses vs Investments

Backend totals treat all non-income categories as expenses. This is useful for cash flow but misleading for wealth-building categories like:

- investment
- savings

Recommended action: split:

- spending
- transfers
- investments
- savings
- tax
- net cash flow
- net worth

### No Domain Link Between Holdings and Transactions

Portfolio purchases can create investment transactions from the frontend, but there is no database relation.

Recommended action: add a relationship or transaction reference in portfolio/scheduled investment models.

### Static Portfolio Values

`Portfolio.current_value` is static.

Recommended action: update from NAV data or compute current value dynamically.

### Recommendation Sessions Not Persisted

Recommendation results are transient.

Recommended action: persist recommendation sessions with inputs, outputs, score version, dataset timestamp, and explanation.

### SIP Is Not a Plan

SIP recommendation returns an amount and reasoning but does not create:

- SIP plan
- recurring transaction
- target allocation
- goal tracking

Recommended action: model SIP plans.

### Tax Planning Is Isolated

Capital gains calculator works but is not a complete tax-planning system.

Recommended action: portfolio tax exposure, ELSS suggestions, tax harvesting, realized/unrealized gains.

## AI/ML Debt

### Dataset Processing Per Request

`load_and_process_data` reads CSVs and processes features each recommendation request.

Recommended action: cache processed dataset or load at startup with invalidation.

### RandomForest Usage Is Not a Persisted Model

Random forest is trained per request on generated labels. This is ML-assisted scoring, not a trained production model.

Recommended action: clarify this in docs/UI or create an offline model training pipeline.

### Gemini/Groq Inconsistency

Product architecture says Gemini, but SIP LLM integration uses Groq.

Recommended action: standardize provider strategy or abstract LLM provider.

### No AI Output Auditing

AI outputs are not saved with prompt, model, timestamp, or source data.

Recommended action: persist analysis/recommendation runs for explainability and debugging.

## UX Debt

### Dashboard Lacks Storytelling

Dashboard shows cards and charts but does not yet answer:

- What changed?
- Why did it change?
- What should I do next?
- How does this affect investments/tax?

Recommended action: build a "Financial Brief" component from unified snapshot.

### Planning Pages Feel Isolated

SIP, investments, portfolio, and tax share some data but still feel separate.

Recommended action: create guided workflow:

Cash Flow -> Risk Profile -> Recommended SIP -> Fund Allocation -> Portfolio Impact -> Tax Impact

### Receipt Upload Trust Gap

Receipt extraction immediately saves transactions.

Recommended action: add review/edit before committing extracted rows.

## Scalability Debt

- SQLite only for development.
- No background jobs.
- No async AI processing.
- No NAV update scheduler.
- No API versioning.
- No test suite coverage for core financial behavior.
- No type contracts between frontend and backend.
- No telemetry/logging strategy for failed AI calls.

## Suggested Cleanup Order

1. Remove or archive inactive frontend files.
2. Consolidate frontend API services.
3. Create backend `FinancialSnapshotService`.
4. Add tests for transactions, tax, recommendation, optimizer.
5. Move portfolio-purchase transaction creation to backend.
6. Normalize UI components.
7. Add recommendation session persistence.
8. Add SIP plan and portfolio valuation models.
