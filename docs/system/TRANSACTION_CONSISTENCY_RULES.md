# Transaction Consistency Rules

## User Scoping

Transaction APIs always filter by `request.user`. Staff users do not receive other users' ledger data through the API.

## Category Semantics

- `income` increases cash flow.
- Spending categories are consumption only.
- `investment` and `savings` are outflows but wealth-building, not consumption.
- `investment_return` increases cash flow but is not normal income.
- `tax` and `transfer` are separate outflow groups.

## Linked Portfolio Purchase Guard

Direct deletion of a transaction linked to `Portfolio.purchase_transaction` is blocked. This prevents a holding from losing its audit transaction while still influencing portfolio and tax screens.

## Portfolio-Driven Ledger Rows

Purchases can create `investment` transactions. Sales can create `investment_return` transactions. These rows affect snapshot and dashboard totals.

## Atomicity

- Receipt commit is atomic, so one invalid row prevents partial save.
- Portfolio purchase is atomic.
- Portfolio sale is atomic and locks the holding row with `select_for_update()`.

## Validation

- Amounts must be positive.
- Dates for portfolio purchases and sales cannot be future dates.
- Sell units cannot exceed owned units.
- Unknown receipt categories are normalized to `miscellaneous` during preview; commit still validates rows.

## Frontend Consistency

Finance mutations call `invalidateFinancialQueries()`. Some older local-state pages still need explicit reloads after mutation.

