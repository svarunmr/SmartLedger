# Portfolio Lifecycle

## Add Holding Directly

`POST /api/portfolio/` creates a holding through `PortfolioCreateSerializer`. It can accept an existing `fund` or create/find a custom `MutualFund` by `scheme_name`. If `purchase_nav` is provided, invested/current values can be inferred from units.

## Purchase Workflow

Preferred purchase endpoint:

```text
POST /api/portfolio/purchase/
```

Flow:

```text
validate purchase payload
  -> get or create fund
  -> optionally create Transaction(category=investment)
  -> create Portfolio with purchase_transaction link
  -> return serialized holding
```

The endpoint is atomic.

## Sell Workflow

```text
POST /api/portfolio/{id}/sell/
```

Flow:

```text
select_for_update holding
  -> validate sell payload
  -> reject oversell
  -> calculate cost basis and realized gain
  -> optionally create Transaction(category=investment_return)
  -> create PortfolioSale
  -> reduce holding or delete if fully sold
  -> return sale and realized gain summary
```

## Partial Sell Math

```text
sold_ratio = sell_units / original_units
cost_basis = original_invested * sold_ratio
sale_value = sell_units * sell_price
realized_gain = sale_value - cost_basis
remaining_invested = original_invested - cost_basis
remaining_current = original_current * (remaining_units / original_units)
```

## Delete Holding

`DELETE /api/portfolio/{id}/` is user-scoped and atomic. It accepts `delete_linked_transaction`. Only truthy values `1`, `true`, or `yes` delete the linked purchase transaction. Invalid flag values return `400`.

## Frontend Owners

- `PortfolioPage`: manual add, sell, delete.
- `InvestmentPlanner`: add recommended fund to portfolio.
- `TaxPlanning`: reads holdings and sales for tax context.
- `useFinancialSnapshot`: reads portfolio for dashboard/planner summary.

