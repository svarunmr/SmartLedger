# API Flow

Base URLs:

- Backend root: `http://127.0.0.1:8000/`
- API root: `http://127.0.0.1:8000/api/`
- Auth root: `http://127.0.0.1:8000/auth/`
- Frontend default API base: `http://127.0.0.1:8000`

All protected endpoints use:

```http
Authorization: Bearer <access_token>
```

The frontend adds this header in `src/services/apiClient.js`.

## Authentication

### Register User

| Item | Detail |
| --- | --- |
| Endpoint | `POST /auth/users/` |
| Frontend service | `registerUser` in `authService.js` |
| Frontend usage | `AuthContext.register`, signup page/form |
| Backend | Djoser user creation with `CustomUserCreateSerializer` |
| Auth required | No |

Flow:

Frontend signup form -> `authService.registerUser` -> Djoser `/auth/users/` -> creates Django `User` -> frontend navigates/login prompt.

### Login

| Item | Detail |
| --- | --- |
| Endpoint | `POST /auth/jwt/create/` |
| Frontend service | `loginUser` / `login` |
| Frontend usage | `AuthContext.login` |
| Backend | Djoser JWT |
| Auth required | No |

Flow:

Login form -> `AuthContext.login` -> `authService.login` -> JWT pair returned -> tokens saved in `localStorage` -> `/auth/users/me/` -> user state set.

### Current User

| Item | Detail |
| --- | --- |
| Endpoint | `GET /auth/users/me/` |
| Frontend service | `getCurrentUser` |
| Backend serializer | `UserViewSerializer` |
| Auth required | Yes |

Flow:

App load -> `AuthProvider.checkAuthStatus` -> token exists -> current user API -> authenticated route state.

### Refresh Token

| Item | Detail |
| --- | --- |
| Endpoint | `POST /auth/jwt/refresh/` |
| Frontend service | Not currently wrapped |
| Working | Backend yes, frontend no automatic refresh |

Problem: `apiClient` clears tokens on `401` but does not attempt refresh.

## Transactions

### List Transactions

| Item | Detail |
| --- | --- |
| Endpoint | `GET /api/transactions/` |
| Query params | `page`, `page_size`, `search`, `ordering`, `category`, `date_after`, `date_before`, `amount__gte`, `amount__lte` |
| Frontend service | `getTransactions` |
| Frontend usage | `useTransactions`, `HomePage`, `useFinancialSnapshot` |
| Backend | `TransactionViewSet.list` |
| Auth required | Yes |

Response:

```json
{
  "count": 10,
  "total_pages": 1,
  "current_page": 1,
  "page_size": 20,
  "next": null,
  "previous": null,
  "results": [],
  "totals": {
    "total_income": 0,
    "total_expenses": 0,
    "net_amount": 0,
    "total_transactions": 0
  }
}
```

Flow:

Transactions page filters/search -> `useTransactions` -> `GET /api/transactions/` -> backend filters user transactions -> totals calculated from filtered queryset -> rows and totals rendered.

Dependent systems:

- Dashboard stats
- Spending chart
- Financial snapshot
- SIP planner autofill
- Investment capacity
- Tax analysis
- PDF export

Important caveat: `total_expenses` is every non-income category, so `investment` and `savings` reduce cash balance.

### Create Transaction

| Item | Detail |
| --- | --- |
| Endpoint | `POST /api/transactions/` |
| Frontend service | `createTransaction` |
| Frontend usage | Add transaction form, portfolio purchase, investment add-to-portfolio |
| Backend serializer | `TransactionCreateSerializer` |
| Auth required | Yes |

Flow:

Add transaction form -> `createTransaction` -> serializer assigns `request.user` -> transaction saved -> frontend refresh or redirects.

### Update Transaction

| Item | Detail |
| --- | --- |
| Endpoint | `PATCH /api/transactions/{id}/` |
| Frontend service | `updateTransaction` |
| Frontend usage | Transaction detail modal |
| Backend serializer | `TransactionUpdateSerializer` |
| Auth required | Yes |

### Delete Transaction

| Item | Detail |
| --- | --- |
| Endpoint | `DELETE /api/transactions/{id}/` |
| Frontend service | `deleteTransaction` |
| Frontend usage | Transaction detail modal |
| Auth required | Yes |

## Receipt Extraction

| Item | Detail |
| --- | --- |
| Endpoint | `POST /api/image-to-transaction/` |
| Body | Multipart form data, key `image` |
| Frontend service | `parseTransactionsFromImage` |
| Frontend usage | `ReceiptUploader`, `ReceiptScanner` |
| Backend | `ImageToTransactionViewSet.create` -> `image_to_transaction` |
| Auth required | Yes |

Flow:

User uploads image -> frontend validates MIME/size -> multipart POST -> backend validates image and Gemini key -> Gemini extracts transaction JSON -> backend creates `Transaction` rows -> frontend renders saved transactions.

Response:

```json
{
  "success": true,
  "count": 2,
  "transactions": []
}
```

Problem areas:

- Requires `GEMINI_API_KEY`; default `dummy-key` should be treated as not configured.
- AI extraction directly writes transactions; there is no review-before-save mode.
- `TransactionImage` model is not actually used to persist uploaded images in the custom create flow.

## Financial Analysis

| Item | Detail |
| --- | --- |
| Endpoint | `GET /api/analysis/?month=5&year=2026` |
| Frontend services | `getFinancialAnalysis`, `getFinancialInsights`, `getTaxPlanningAnalysis` |
| Frontend usage | Dashboard, analysis page, tax analysis tab |
| Backend | `AnalysisView` -> `transaction_analysis` |
| Auth required | Yes |

Flow:

Frontend selects month/year -> API -> backend loads current and previous month transactions -> Gemini prompt -> JSON response -> dashboard/analysis cards render.

Response target:

```json
{
  "overview": "...",
  "financial_score": {
    "score": 75,
    "status": "Good"
  },
  "quick_tips": [],
  "warnings": [],
  "good_habits": []
}
```

Problems:

- Dashboard tolerates analysis failure, but analysis page treats failures as page errors.
- No deterministic non-AI fallback score.
- Tax page reuses generic transaction analysis, not tax-specific intelligence.

## PDF Export

| Item | Detail |
| --- | --- |
| Endpoint | `GET /api/transactions/pdf/download/?month=5&year=2026` |
| Frontend service | `downloadTransactionsPDF` |
| Frontend usage | Transactions export modal |
| Backend | `TransactionPDFView` -> `create_transaction_pdf` |
| Auth required | Yes |

Flow:

Export modal -> `GET` with month/year -> backend loads user transactions for month -> FPDF report bytes -> frontend creates Blob download.

Problems:

- Export only supports month/year.
- No frontend preview.
- No export history.

## User Profile Update

| Item | Detail |
| --- | --- |
| Endpoint | `PATCH /api/user/update/` |
| Frontend usage | Not visibly integrated in active UI |
| Backend serializer | `CustomUserUpdateSerializer` |
| Auth required | Yes |

## Mutual Fund Recommendations

### Advanced Recommendation

| Item | Detail |
| --- | --- |
| Endpoint | `POST /api/recommendations/` |
| Frontend service | `getRecommendations`, `getAIRecommendations` |
| Frontend usage | `InvestmentPlanner` |
| Backend | `RecommendationAPIView` |
| Services | `calculate_user_risk_score`, `load_and_process_data`, `recommend_funds` |
| Auth required | Yes |

Flow:

Investment form -> ledger values prefilled by `useFinancialSnapshot` -> POST profile -> backend calculates risk level -> loads/merges datasets -> scores funds -> returns diversified recommendations -> frontend renders fund cards.

Request:

```json
{
  "user_age": 25,
  "monthly_income": 80000,
  "monthly_expenses": 30000,
  "investment_horizon": 10,
  "investment_goal": "Wealth Creation",
  "investment_type": "SIP"
}
```

Response:

Array of fund dictionaries including `scheme_name`, `category`, `sub_category`, returns, `risk_level`, `sd`, `sharpe`, `min_sip`, `recommendation_reason`.

### Basic Recommendation

| Item | Detail |
| --- | --- |
| Endpoint | `POST /api/mutual-funds/recommend/` |
| Frontend service | `getBasicFundRecommendations` |
| Backend | `recommend_funds_view` |
| Auth required | Yes |

Problem: uses only `mutual_fund_performance.csv`, not the full merged feature pipeline.

## Portfolio Optimization

| Item | Detail |
| --- | --- |
| Endpoint | `POST /api/portfolio/optimize/` |
| Frontend service | `optimizePortfolio` |
| Frontend usage | `InvestmentPlanner` |
| Backend | `PortfolioOptimizationAPIView` -> `optimize_portfolio` |
| Auth required | Yes |

Flow:

Recommended funds -> frontend maps to `scheme_name`, `returns_3yr`, `sd` -> backend validates -> SciPy SLSQP optimizer -> allocation metrics -> frontend allocation bars.

Response:

```json
{
  "allocation": [
    {
      "fund_name": "Axis Bluechip Fund",
      "allocation_percent": 50
    }
  ],
  "expected_return": 12.5,
  "portfolio_risk": 7.4,
  "sharpe_ratio": 1.1
}
```

## SIP Recommendation

| Item | Detail |
| --- | --- |
| Endpoint | `POST /api/sip/recommend/` |
| Frontend service | `getSipRecommendations` |
| Frontend usage | `SIPPlanner` |
| Backend | `SIPRecommendationAPIView` -> `get_sip_recommendation` |
| Auth required | Yes |

Flow:

SIP form -> ledger income/expenses prefilled -> backend serializer validates -> Groq LLM attempted -> fallback rule-based amount if no Groq key -> frontend renders amount and reasoning.

Problems:

- Product says Gemini, but code uses Groq for SIP.
- SIP output is not connected to actual portfolio plan or recurring transactions.
- No persisted SIP plan.

## Capital Gains Tax

| Item | Detail |
| --- | --- |
| Endpoint | `POST /api/capital-gains/` |
| Frontend service | `calculateCapitalGains` |
| Frontend usage | `TaxPlanning` |
| Backend | `CapitalGainsAPIView` -> `TaxPlanner.calculate_capital_gains` |
| Auth required | Yes |

Flow:

Tax form or portfolio holding selection -> POST asset inputs -> backend computes STCG/LTCG tax -> frontend result cards.

Problems:

- No automatic tax harvesting from portfolio API.
- Debt taxation is simplified.
- Does not use real sale events.

## Portfolio CRUD

| Item | Detail |
| --- | --- |
| List | `GET /api/portfolio/` |
| Create | `POST /api/portfolio/` |
| Update | `PATCH /api/portfolio/{id}/` |
| Delete | `DELETE /api/portfolio/{id}/` |
| Frontend service | `portfolioService.js` |
| Frontend usage | `PortfolioPage`, `InvestmentPlanner`, `TaxPlanning`, `HomePage`, `useFinancialSnapshot` |
| Auth required | Yes |

Flow:

Portfolio page/add recommended fund -> portfolio API creates holding -> frontend optionally creates investment transaction -> dashboard and snapshot update.

Problems:

- Frontend manually creates companion transaction; backend does not guarantee consistency.
- Portfolio holdings have static `current_value`.
- Creating by `scheme_name` creates placeholder `MutualFund` records with default metrics.
# SmartLedgerAI v2 Stable API Flow

The active API flow is now backend-owned for financial consistency:

- `/api/financial-snapshot/` is the read model for dashboard, planner, SIP, and tax summaries.
- `/api/portfolio/purchase/` creates holdings and optional linked `investment` transactions.
- `/api/portfolio/<id>/sell/` records realized gains and optional `investment_return` transactions.
- `/api/portfolio/sales/` exposes realized sale history for tax planning.
- `/api/transactions/<id>/` blocks deletion when the transaction is linked to an active portfolio holding.
- `/api/image-to-transaction/preview/` returns receipt drafts without saving.
- `/api/image-to-transaction/commit/` validates and saves reviewed receipt rows atomically.
- `/api/meta/transaction-categories/` exposes backend category metadata and groups.

Legacy endpoints remain available for backward compatibility unless explicitly noted.

