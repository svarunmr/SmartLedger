# Database Relationships

## Models

### Transaction

Fields: `user`, `category`, `date`, `description`, `amount`, `is_recurring`.

- Belongs to `User`.
- Ordered by descending date.
- Used as ledger source for snapshots, analysis, dashboard, PDF export, and linked portfolio events.

### TransactionImage

Fields: `image`.

Used by the legacy receipt upload viewset. Preview/commit flow does not require persisting an image row.

### MutualFund

Fields include scheme metadata, risk level, returns, expense ratio, Sharpe, alpha, beta, standard deviation, minimum SIP/lumpsum.

Custom portfolio funds can be created through `get_or_create(scheme_name=...)`.

### Portfolio

Fields: `user`, `fund`, optional `purchase_transaction`, `invested_amount`, `units`, `current_value`, `purchase_date`.

Important relationship:

```text
Portfolio.purchase_transaction -> Transaction(on_delete=SET_NULL)
```

This is an audit link from holding to ledger entry.

### PortfolioSale

Fields: `user`, optional `portfolio`, `sell_units`, `sell_price`, `sale_value`, `cost_basis`, `realized_gain`, `sell_date`, optional `linked_transaction`.

Important relationships:

```text
PortfolioSale.portfolio -> Portfolio(on_delete=SET_NULL)
PortfolioSale.linked_transaction -> Transaction(on_delete=SET_NULL)
```

Closed holdings can disappear while sale history remains.

### SIPPlan

Fields: `user`, `monthly_amount`, `goal`, `risk_level`, `investment_horizon`, `start_date`, `status`, timestamps.

Statuses: `active`, `paused`, `completed`.

Only active plans affect snapshot investable surplus.

### RecommendationSession

Fields: `user`, `input_profile`, `output_recommendations`, `score_version`, `dataset_timestamp`, `created_at`.

Stores recommendation output snapshots for user recall. It does not enforce uniqueness, so duplicate sessions are possible.

## Deletion Safety

- Deleting a user cascades all user-owned finance data.
- Deleting a `MutualFund` cascades portfolio holdings.
- Deleting a linked purchase transaction directly is blocked by `TransactionViewSet.destroy()`.
- Deleting a holding optionally deletes only its linked purchase transaction when `delete_linked_transaction=true`.
- Deleting a holding does not delete unrelated transactions.
- Portfolio sale records survive holding deletion through `SET_NULL`.

## Consistency Protections

- User-scoped queries prevent cross-account access.
- `PortfolioPurchaseAPIView.post()` is atomic.
- `PortfolioSellAPIView.post()` is atomic and uses `select_for_update()`.
- Receipt commit is atomic.
- Partial sell cost basis is proportional, keeping remaining holding invested amount consistent.

