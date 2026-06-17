# Financial Data Flow

## End-To-End Flow

```text
Transaction
  -> FinancialSnapshotService
  -> Dashboard / Planner / SIP / Tax
  -> Recommendation profile inputs
  -> SIP plans and portfolio purchases
  -> Portfolio holdings and sales
  -> Realized and unrealized gain summaries
  -> Analytics and tax views
```

## Ledger Categories

The backend category groups are defined in `backend/core/constants.py`:

- Income: `income`
- Spending: `food`, `transport`, `utilities`, `entertainment`, `health`, `education`, `clothing`, `housing`, `miscellaneous`
- Wealth-building: `investment`, `savings`
- Investment returns: `investment_return`
- Tax: `tax`
- Transfer: `transfer`

This grouping is critical: investments and savings are not consumption spending.

## Mutation Propagation

### Manual Transaction

```text
POST /api/transactions/
  -> Transaction row
  -> frontend invalidateFinancialQueries()
  -> snapshot, transactions, portfolio, SIP, sessions queries stale
  -> dashboard/planner/tax reload derived facts
```

### Receipt Commit

```text
POST /api/image-to-transaction/commit/
  -> atomic bulk Transaction create
  -> frontend invalidates financial queries
```

Preview does not save rows. Commit saves only reviewed drafts.

### Portfolio Purchase

```text
POST /api/portfolio/purchase/
  -> optional Transaction(category=investment)
  -> Portfolio holding
  -> invalidate financial queries
  -> snapshot includes investment outflow and portfolio value
```

### Portfolio Sale

```text
POST /api/portfolio/{id}/sell/
  -> select_for_update holding
  -> calculate proportional cost basis
  -> optional Transaction(category=investment_return)
  -> PortfolioSale realized gain record
  -> update remaining holding or delete closed holding
  -> invalidate financial queries
```

## Snapshot Calculation

`FinancialSnapshotService.build(month, year)` filters transactions by user, year, and month. It then computes:

```text
net_cash_flow =
  income + investment_returns
  - spending - investments - savings - tax - transfers
```

```text
investable_surplus =
  max(income - spending - tax - transfers - active_sip_amount, 0)
```

```text
savings_rate =
  ((savings + investments + max(net_cash_flow, 0)) / income) * 100
```

It also aggregates all user portfolio holdings and all portfolio sales, not only the selected month.

## Realized Vs Unrealized Gains

- Unrealized gain comes from current active holdings: `current_value - invested_amount`.
- Realized gain comes from `PortfolioSale`.
- Sale proceeds can enter the ledger as `investment_return`, which affects cash flow but not normal income.
- Tax planning displays both, but realized gains are the sale history that should drive tax audit logic.

## SIP Surplus Impact

Only active SIP plans are counted:

```text
active_sip_amount = sum(monthly_amount where status = active)
```

Paused and completed plans remain visible but do not reduce investable surplus.

## Recommendation Inputs

Investment and SIP planners pull:

- monthly income from snapshot cash flow
- monthly expenses from consumption spending
- investable surplus and suggested SIP from snapshot

Users can override these page-local values before requesting AI/deterministic recommendations.

