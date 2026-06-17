# Backend Architecture

## Django Project Structure

```text
backend/
  autofinance/
    settings.py
    urls.py
    asgi.py
    wsgi.py
  core/
    models.py
    serializers.py
    views.py
    urls.py
    filters.py
    pagination.py
    constants.py
    analysis.py
    image_to_transaction.py
    transaction_to_pdf.py
    services/
      data_processor.py
      recommendation_engine.py
      portfolio_optimizer.py
      llm_integration.py
      tax.py
      tax_planning.py
    data/
      mutual_fund_performance.csv
      mutual_fund_metadata.csv
```

There is one local Django app, `core`.

## Installed Backend Systems

- Django
- Django REST Framework
- Djoser
- Simple JWT
- django-filter
- django-cors-headers
- django-environ
- dj-database-url
- pandas, NumPy, scikit-learn, SciPy
- google-genai
- Groq
- fpdf2

## Models

### Transaction

Represents a user-owned ledger item.

Fields:

- `user`
- `category`
- `date`
- `description`
- `amount`
- `is_recurring`

Ordering: newest date first.

Categories are defined in `constants.py`. Typo note: variable is named `catagory_choices`.

### TransactionImage

Stores uploaded image path only.

Current problem: the custom receipt extraction view reads the uploaded file and creates transactions but does not persist `TransactionImage`.

### MutualFund

Represents a fund entity with performance/risk fields.

Fields include:

- `scheme_name`
- `category`
- `sub_category`
- `risk_level`
- returns
- expense ratio
- Sharpe
- alpha/beta/sd
- min SIP/lumpsum

Current issue: portfolio creation by `scheme_name` may create placeholder fund records with default metrics.

### Portfolio

Represents a user holding.

Fields:

- `user`
- `fund`
- `invested_amount`
- `units`
- `current_value`
- `purchase_date`

Current issue: `current_value` is static unless updated manually.

## Serializers

Main serializer groups:

- Auth/user serializers
- Transaction view/create/update serializers
- Transaction image serializer
- Mutual fund serializer
- Portfolio read/create serializers
- Request validation serializers for recommendation, optimization, SIP, capital gains

Strength: request serializers validate investment/tax inputs.

Weakness: serializer-level portfolio creation now contains business behavior for placeholder fund creation and amount derivation. That should move to a service.

## URL Structure

Root:

- `/` backend health JSON
- `/admin/`
- `/api/` core APIs
- `/auth/` Djoser auth
- `/auth/` Djoser JWT

Core API:

- `/api/transactions/`
- `/api/image-to-transaction/`
- `/api/analysis/`
- `/api/user/update/`
- `/api/transactions/pdf/download/`
- `/api/mutual-funds/recommend/`
- `/api/recommendations/`
- `/api/portfolio/optimize/`
- `/api/sip/recommend/`
- `/api/capital-gains/`
- `/api/portfolio/`
- `/api/portfolio/<id>/`

## Views

`core/views.py` currently contains all API controller logic.

Classes/functions:

- `TransactionViewSet`
- `ImageToTransactionViewSet`
- `AnalysisView`
- `user_update`
- `TransactionPDFView`
- `RecommendationAPIView`
- `PortfolioOptimizationAPIView`
- `SIPRecommendationAPIView`
- `CapitalGainsAPIView`
- `PortfolioAPIView`
- `recommend_funds_view`

Problem: this file is too large. It should be split by domain or backed by service classes.

## Transaction Flow

`TransactionViewSet`:

- Uses JWT auth.
- Filters to `request.user`, unless staff.
- Supports list/create/patch/delete.
- Adds totals to list response.
- Uses django-filter, search, ordering, pagination.

Totals logic:

- `total_income`: category is `income`
- `total_expenses`: category is not `income`
- `net_amount`: income minus non-income

This is cash-flow oriented. It does not distinguish spending from investment transfers.

## Receipt Extraction Flow

`ImageToTransactionViewSet.create`:

1. Reads `image` from request files.
2. Validates MIME type and size.
3. Checks Gemini API key.
4. Calls `image_to_transaction`.
5. Validates extracted amount/category/date.
6. Bulk creates `Transaction` rows.
7. Returns serialized saved transactions.

AI service:

- `image_to_transaction.py` uses `google.genai`.
- Prompt asks for strict JSON.

Weaknesses:

- No review stage before save.
- No image persistence.
- No idempotency/duplicate detection.
- JSON parsing can fail if model response is malformed.

## Analysis Flow

`AnalysisView`:

1. Validates month/year.
2. Loads current month user transactions.
3. Loads previous month user transactions.
4. Formats transaction dates.
5. Calls `transaction_analysis`.
6. Returns AI JSON.

`analysis.py`:

- Uses Gemini.
- Prompts for overview, financial score, tips, warnings, good habits.

Weaknesses:

- No deterministic fallback score.
- No persisted analysis history.
- No portfolio context.
- No explicit schema enforcement beyond JSON parse.

## Recommendation Engine Flow

`RecommendationAPIView`:

1. Validates request profile.
2. Calculates user risk score.
3. Loads and processes mutual fund datasets.
4. Calls `recommend_funds`.
5. Cleans NaN values.
6. Returns array of fund recommendations.

`data_processor.py`:

- Loads performance and metadata CSVs.
- Cleans scheme names.
- Merges datasets.
- Generates risk level.
- Engineers expense ratio, standard deviation, Sharpe, min SIP, risk adjusted return, return consistency, expense score, composite score.

`recommendation_engine.py`:

- Calculates user risk score from age, savings capacity, horizon, goal.
- Filters funds by horizon, goal, risk level, SIP/lumpsum.
- Scales features with `StandardScaler`.
- Computes Euclidean similarity.
- Uses `RandomForestClassifier` if label variation is available.
- Combines weighted scores.
- Applies diversification by category.
- Adds `recommendation_reason`.

Strength: real feature/scoring logic exists.

Weakness: model is trained per request on generated labels, not a persisted trained model. Data processing is done on demand.

## Portfolio Optimization Flow

`PortfolioOptimizationAPIView`:

1. Validates list of recommended funds.
2. Calls `optimize_portfolio`.
3. Returns allocation and metrics.

`portfolio_optimizer.py`:

- Extracts 3-year returns and standard deviation.
- Assumes 0.5 correlation between different funds.
- Builds covariance matrix.
- Maximizes Sharpe ratio using SciPy SLSQP.
- Rounds allocation to nearest 5%.

Weakness:

- Correlation matrix is simplified.
- Uses historical returns as expected returns.
- No user risk constraints in optimizer request.

## SIP Recommendation Flow

`SIPRecommendationAPIView`:

1. Validates profile.
2. Calls `get_sip_recommendation`.
3. Returns amount and reasoning.

`llm_integration.py`:

- Uses Groq if `GROQ_API_KEY` exists.
- Falls back to 50/30/20 rule adjusted by age.

Weaknesses:

- Product architecture says Gemini but code uses Groq.
- SIP plans are not persisted.
- SIP amount is not connected to recurring transactions or portfolio allocation.

## Tax Flow

`CapitalGainsAPIView`:

1. Validates prices, units, date, asset type, tax rate.
2. Calls `TaxPlanner.calculate_capital_gains`.
3. Returns investment value, gains, tax, net gain, holding period.

`TaxPlanner`:

- Handles equity STCG/LTCG.
- Handles debt using income tax rate.
- Has ELSS and harvesting helper methods not exposed through APIs.

Weakness:

- No real sale transaction model.
- No portfolio-level tax report endpoint.
- ELSS recommendation/tax harvesting are not integrated.

## Signals

No Django signals are currently implemented.

Impact:

- Portfolio creation does not automatically create transactions unless frontend does it.
- Transaction deletion does not know whether it was tied to a portfolio buy.
- No automatic portfolio/current value updates.

## Business Logic Architecture

Current pattern:

- Some logic lives in services.
- Some logic lives in serializers.
- Some orchestration lives directly in views.
- Some financial aggregation exists only in frontend hooks.

Target pattern:

- Views should validate and delegate.
- Services should own financial business logic.
- A backend financial snapshot service should own cash flow, net worth, risk, investable surplus, and tax exposure.
- Frontend should render returned financial intelligence rather than recomputing domain facts.
# SmartLedgerAI v2 Backend Architecture

The backend is organized around domain endpoints and deterministic services.

## View Modules

`backend/core/views/` now provides domain import surfaces:

- `transactions.py`
- `receipt.py`
- `portfolio.py`
- `snapshot.py`
- `analysis.py`
- `tax.py`
- `recommendations.py`
- `sip.py`
- `meta.py`

`legacy.py` preserves existing endpoint behavior during the split. New logic
should move into domain services before views are thinned further.

## Financial Services

- `financial_snapshot.py`: monthly cash flow, portfolio summary, health, actions
- `portfolio_lifecycle.py`: unrealized and realized gain formulas
- `transaction_engine.py`: category aggregation helpers
- `receipt_engine.py`: receipt upload validation helpers
- `tax_engine.py`: tax-oriented gain helper functions

## Consistency Rules

- Consumption spending excludes investments, savings, tax, transfers, and investment returns.
- `investment_return` is separate from ordinary income.
- Portfolio purchase transactions are protected from direct ledger deletion.
- Realized gains come from `PortfolioSale`, not current portfolio valuation.

