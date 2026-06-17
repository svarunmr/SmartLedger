# Backend Architecture Deep Dive

## Stack

- Django project: `backend/autofinance/`.
- App: `backend/core/`.
- API layer: Django REST Framework.
- Auth: Djoser plus `rest_framework_simplejwt`.
- Filtering: `django-filter`.
- Database: `dj-database-url`, local default `backend/db.sqlite3`.
- AI SDK: `google-genai`.

## App Structure

```text
backend/
  autofinance/
    settings.py
    urls.py
  core/
    models.py
    serializers.py
    urls.py
    views/
      legacy.py       # main implementation
      meta.py         # metadata and Gemini status
      *.py            # re-export wrappers
    services/
      financial_snapshot.py
      portfolio_lifecycle.py
      recommendation_engine.py
      portfolio_optimizer.py
      llm_integration.py
      gemini_client.py
      receipt_engine.py
      tax.py
      transaction_engine.py
```

## Request Lifecycle

```text
Browser
  -> Axios apiClient
  -> Authorization: Bearer <access_token>
  -> Django URL resolver
  -> DRF view / viewset
  -> serializer validation
  -> service/model operations
  -> JSON response
```

For protected endpoints, DRF uses `JWTAuthentication` and `IsAuthenticated` from `backend/autofinance/settings.py`.

## Auth Flow

- `POST /auth/users/` creates users through Djoser and `CustomUserCreateSerializer`.
- `POST /auth/jwt/create/` returns access and refresh tokens.
- `POST /auth/jwt/refresh/` returns a new access token.
- `GET /auth/users/me/` is used by the frontend to hydrate `AuthContext`.
- Token lifetimes are configured as 7 days for access and 30 days for refresh.

## Model Relationships

```text
User
  -> Transaction                 (CASCADE)
  -> Portfolio                   (CASCADE)
  -> PortfolioSale               (CASCADE)
  -> SIPPlan                     (CASCADE)
  -> RecommendationSession       (CASCADE)

MutualFund
  -> Portfolio                   (CASCADE)

Portfolio
  -> purchase_transaction        (Transaction, SET_NULL)
  -> sales                       (PortfolioSale, SET_NULL from sale side)

PortfolioSale
  -> linked_transaction          (Transaction, SET_NULL)
```

## Service Layer

- `FinancialSnapshotService` builds deterministic monthly facts from transactions, holdings, sales, and active SIP plans.
- `portfolio_lifecycle.py` owns unrealized and realized gain formulas.
- `recommendation_engine.py` scores mutual funds from CSV data and risk profile.
- `portfolio_optimizer.py` optimizes allocation via Sharpe-ratio maximization using SciPy.
- `llm_integration.py` builds Gemini prompts and deterministic fallbacks.
- `gemini_client.py` centralizes Gemini calls, timeout handling, retries, JSON extraction, and fallback payloads.
- `tax.py` calculates capital gains and tax estimates.
- `receipt_engine.py` validates image type and size.
- `transaction_engine.py` sums grouped categories.

## Core Business Formulas

Monthly net cash flow:

```text
income + investment_returns
- spending - investments - savings - tax - transfers
```

Investable surplus:

```text
max(income - spending - tax - transfers - active_sip_amount, 0)
```

Savings rate:

```text
((savings + investments + max(net_cash_flow, 0)) / income) * 100
```

Unrealized gain:

```text
current_value - invested_amount
```

Sale cost basis:

```text
holding_invested_amount * sold_units / total_holding_units
```

Realized gain:

```text
sold_units * sell_price - cost_basis
```

## Transaction Lifecycle

`TransactionViewSet` supports list, create, patch, and delete. List responses include paginated data plus aggregate totals by category group. Deletion is blocked when the transaction is linked as a portfolio purchase.

## Portfolio Lifecycle

Portfolio purchase can create:

- A `Transaction` with category `investment`.
- A `Portfolio` holding linked through `purchase_transaction`.

Portfolio sale can create:

- A `Transaction` with category `investment_return`.
- A `PortfolioSale` record.
- Either an updated remaining holding or a closed holding deletion.

## Error Handling And Logging

The backend uses DRF validation responses for serializer errors and a mix of `logger.info`, `logger.warning`, and `print()` for operational events. Strong logging exists around linked transaction deletion, receipt commits, portfolio purchases, sales, SIP plans, and recommendation sessions. Some legacy endpoints still print exceptions instead of structured logging.

## Critical Validation Rules

- Transactions require positive amount.
- Portfolio purchase/sell dates cannot be in the future.
- Sell units cannot exceed current holding units.
- SIP monthly amount must be positive and horizon at least 1.
- Recommendation monthly expenses cannot exceed monthly income.
- Receipt images must be JPEG, PNG, JPG, or WEBP and under 5MB.
- Financial snapshot month must be 1-12; year must be 2000 through current year.

