# Complete API Reference

Base URL is `http://127.0.0.1:8000` locally. App APIs are under `/api/`; auth APIs are under `/auth/`. Unless noted, endpoints require JWT auth.

## Auth

### POST `/auth/users/`

- Auth: public.
- Body: `username`, `password`, optional `email`, `first_name`, `last_name`.
- Response: created user fields.
- Frontend: `authService.registerUser`, signup page.

### POST `/auth/jwt/create/`

- Auth: public.
- Body: `username`, `password`.
- Response: `{ access, refresh }`.
- Frontend: `authService.loginUser`, `AuthContext.login`.

### POST `/auth/jwt/refresh/`

- Auth: public.
- Body: `{ refresh }`.
- Response: `{ access }`.
- Side effect: frontend stores new access token.

### GET `/auth/users/me/`

- Auth: required.
- Response: current user.
- Frontend: `AuthContext.checkAuthStatus`.

### PATCH `/api/user/update/`

- Auth: required.
- Body: optional `email`, `first_name`, `last_name`.
- Validation: unique email; names cannot be blank if provided.
- Response: updated profile fields.

## Transactions

### GET `/api/transactions/`

- Auth: required.
- Query: `page`, `search`, `category`, `ordering`, `date_after`, `date_before`, `amount__gte`, `amount__lte`.
- Response: paginated `results` plus `totals`.
- Side effects: none.
- Frontend: `useTransactions`, `Transactions.jsx`.

### POST `/api/transactions/`

- Auth: required.
- Body: `date`, `description`, `amount`, `category`, `is_recurring`.
- Validation: `amount > 0`; category must match model choices.
- Response: created transaction.
- Side effects: invalidates financial frontend queries.
- Frontend: `AddTransactionsPage`, transaction forms.

### PATCH `/api/transactions/{id}/`

- Auth: required and user-scoped.
- Body: partial transaction fields.
- Validation: positive amount when provided.
- Response: updated transaction.

### DELETE `/api/transactions/{id}/`

- Auth: required and user-scoped.
- Validation: blocked if transaction is linked to a portfolio purchase.
- Response: `204` or `400`.
- Side effects: ledger totals and snapshots change after deletion.

### GET `/api/transactions/pdf/download/`

- Auth: required.
- Query: `month`, `year`.
- Validation: month 1-12; year 2000-current.
- Response: PDF blob.
- Frontend: `downloadTransactionsPDF`, `DownloadModal`.

## Receipt Parsing

### POST `/api/image-to-transaction/`

- Auth: required.
- Body: multipart `image`.
- Validation: JPEG, JPG, PNG, WEBP; max 5MB; Gemini key required.
- Response: extracted and saved transactions for legacy flow.
- Frontend: older compatibility path.

### POST `/api/image-to-transaction/preview/`

- Auth: required.
- Body: multipart `image`.
- Response: `{ success, ai_available, fallback_used, drafts, transactions }`.
- Side effects: does not save transactions.
- Frontend: `ReceiptScanner`, `ReceiptUploader`.

### POST `/api/image-to-transaction/commit/`

- Auth: required.
- Body: `{ transactions: [...] }` or `{ drafts: [...] }`.
- Validation: all rows must pass transaction serializer validation.
- Side effects: atomic bulk create of transactions.
- Response: saved transactions and count.

## Analysis And Snapshot

### GET `/api/analysis/`

- Auth: required.
- Query: `month`, `year`.
- Validation: month 1-12; year 2000-current.
- Response: AI or deterministic analysis with `overview`, `financial_score`, `quick_tips`, `warnings`, `good_habits`.
- Side effects: none.
- Frontend: `HomePage`, `AnalysisPage`, `TaxPlanning`.

### GET `/api/financial-snapshot/`

- Auth: required.
- Query: `month`, `year`.
- Response: `period`, `cash_flow`, `portfolio`, `realized_gains`, `financial_health`, `next_best_actions`.
- Side effects: none.
- Frontend: `useFinancialSnapshot`, dashboard, planner, SIP, tax.

## Recommendations

### POST `/api/recommendations/`

- Auth: required.
- Body: `user_age`, `monthly_income`, `monthly_expenses`, `investment_horizon`, `investment_goal`, `investment_type`.
- Validation: age 18-100, horizon 1-50, expenses cannot exceed income.
- Response: top mutual funds with scoring fields and `ai_explanation`.
- Services: `load_and_process_data`, `recommend_funds`, `explain_recommendations_with_gemini`.
- Frontend: `InvestmentPlanner`.

### POST `/api/mutual-funds/recommend/`

- Auth: required.
- Body: optional `risk_level`, `investment_horizon`, `investment_goal`, `investment_type`, `user_age`.
- Response: basic fund recommendations from performance CSV.
- Frontend: compatibility export in `investmentService`.

### POST `/api/portfolio/optimize/`

- Auth: required.
- Body: `{ recommended_funds: [{ scheme_name, returns_3yr, sd }] }`.
- Validation: list not empty, each fund has required fields, `sd > 0`.
- Response: allocation percentages, expected return, portfolio risk, Sharpe ratio.
- Frontend: `InvestmentPlanner`.

### GET `/api/recommendation-sessions/`

- Auth: required.
- Response: user-scoped saved sessions.

### GET `/api/recommendation-sessions/{id}/`

- Auth: required and user-scoped.
- Response: one saved session.

### POST `/api/recommendation-sessions/`

- Auth: required.
- Body: `input_profile`, `output_recommendations`, optional `score_version`.
- Validation: profile and output cannot be empty.
- Response: saved session.

### DELETE `/api/recommendation-sessions/{id}/`

- Auth: required and user-scoped.
- Response: `204`.

## Portfolio

### GET `/api/portfolio/`

- Auth: required.
- Response: list of holdings or `{ message, data: [] }` when empty.
- Frontend: `PortfolioPage`, `useFinancialSnapshot`.

### POST `/api/portfolio/`

- Auth: required.
- Body: `fund` or `scheme_name`, `invested_amount`, `units`, `current_value`, `purchase_nav`, `purchase_date`.
- Validation: positive numeric fields; purchase date not future.
- Side effects: can create custom `MutualFund` when `scheme_name` is supplied.

### PATCH `/api/portfolio/{id}/`

- Auth: required and user-scoped.
- Body: partial holding fields.
- Response: updated holding.

### DELETE `/api/portfolio/{id}/`

- Auth: required and user-scoped.
- Query/body: `delete_linked_transaction=true|false`.
- Side effects: deletes holding; optionally deletes only its linked purchase transaction.

### POST `/api/portfolio/purchase/`

- Auth: required.
- Body: `fund` or `scheme_name`, `invested_amount`, `units`, `purchase_date`, optional `current_value`, `create_transaction`.
- Side effects: atomic creation of holding and optional `investment` transaction.
- Frontend: `PortfolioPage`, `InvestmentPlanner`.

### GET `/api/portfolio/sales/`

- Auth: required.
- Response: user-scoped realized sale history.
- Frontend: `TaxPlanning`.

### POST `/api/portfolio/{id}/sell/`

- Auth: required and user-scoped.
- Body: `sell_units`, `sell_price`, `sell_date`, `create_transaction`.
- Validation: positive units/price; date not future; cannot oversell.
- Side effects: atomic sale record, optional `investment_return` transaction, holding update or deletion.
- Response: updated holding, sale, realized gain summary.

## SIP

### POST `/api/sip/recommend/`

- Auth: required.
- Body: `age`, `profession`, `monthly_income`, `monthly_expenses`, `risk_tolerance`, `investment_horizon`, `investment_goal`.
- Validation: age 18-100, horizon 1-50, expenses cannot exceed income.
- Response: AI or deterministic SIP recommendation.
- Frontend: `SIPPlanner`.

### GET `/api/sip-plans/`

- Auth: required.
- Response: user-scoped SIP plans.

### POST `/api/sip-plans/`

- Auth: required.
- Body: `monthly_amount`, `goal`, `risk_level`, `investment_horizon`, `start_date`, `status`.
- Validation: amount >= 0.01, horizon >= 1, valid status.
- Side effects: active plans reduce snapshot investable surplus.

### PATCH `/api/sip-plans/{id}/`

- Auth: required and user-scoped.
- Body: partial SIP plan fields.
- Response: updated plan.

### DELETE `/api/sip-plans/{id}/`

- Auth: required and user-scoped.
- Response: `204`.

## Tax

### POST `/api/capital-gains/`

- Auth: required.
- Body: `purchase_price`, `current_price`, `units`, `purchase_date`, `asset_type`, optional `income_tax_rate`.
- Validation: non-negative prices, positive units, purchase date not future, asset type `EQUITY` or `DEBT`.
- Response: total investment, current value, capital gains, tax liability, net gain after tax, gain type, holding period.
- Frontend: `TaxPlanning`.

## Metadata

### GET `/api/meta/transaction-categories/`

- Auth: required.
- Response: transaction category metadata with category groups.

### GET `/api/meta/gemini-status/`

- Auth: required.
- Response: Gemini configured flag, model, SDK import status, simple generation status, sample available models, error details.

