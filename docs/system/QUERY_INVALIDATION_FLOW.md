# Query Invalidation Flow

## Query Client

`frontend/src/queryClient.js` defines:

```js
staleTime: 30_000
refetchOnWindowFocus: false
retry: 1
```

## Query Keys

```text
financial-snapshot(month, year)
portfolio
transactions(params)
sip-plans
recommendation-sessions
```

## Broad Invalidation Helper

`invalidateFinancialQueries()` invalidates any query whose first key is:

```text
financial-snapshot
portfolio
transactions
sip-plans
recommendation-sessions
```

This is intentionally broad because finance mutations often affect multiple screens.

## Mutation Sources

- `transactionService.createTransaction`
- `transactionService.updateTransaction`
- `transactionService.deleteTransaction`
- `transactionService.previewTransactionsFromImage` currently invalidates even though preview does not save data.
- `transactionService.commitReceiptTransactions`
- `portfolioService.addPortfolioEntry`
- `portfolioService.purchasePortfolioFund`
- `portfolioService.updatePortfolioEntry`
- `portfolioService.sellPortfolioEntry`
- `portfolioService.deletePortfolioEntry`
- `investmentService.saveSIPPlan`
- `investmentService.updateSIPPlan`
- `investmentService.deleteSIPPlan`
- `investmentService.saveRecommendationSession`
- `investmentService.deleteRecommendationSession`

## Page-Level Refreshes

Some pages also reload local data manually after mutations:

- `PortfolioPage` calls `loadPortfolio()` after add/sell.
- `SIPPlanner` calls `loadSipPlans()` and `financialSnapshot.refresh()`.
- `InvestmentPlanner` calls `financialSnapshot.refresh()` after adding a recommendation to portfolio.
- `Transactions.jsx` uses local `useTransactions.fetchTransactions()` after modal updates/deletes.

## Important Caveat

The transaction list uses older local state in `useTransactions`, not TanStack Query. Service invalidation does not automatically refresh that local list unless the page calls `fetchTransactions()` or remounts. The dashboard and planner snapshot flow use TanStack Query and benefit more directly from invalidation.

