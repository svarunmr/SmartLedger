# Component Dependency Map

## App Shell

```text
main.jsx
  -> App.jsx
    -> QueryClientProvider
    -> AuthProvider
    -> ToastProvider
    -> Navbar
    -> lazy pages
```

## Dashboard

```text
HomePage
  -> useFinancialSnapshot
  -> getFinancialInsights
  -> DashboardHeader
  -> FinancialBrief
  -> StatsCards
  -> SpendingChart
  -> AIInsights
  -> ExpenseBreakdown
  -> RecentTransactions
  -> ReceiptScanner
  -> QuickActions
```

## Transactions

```text
TransactionsPage
  -> Transactions.jsx
    -> useTransactions
    -> SearchBar
    -> FiltersSidebar
    -> FilterSummary
    -> TotalsSummary
    -> TransactionTable
    -> PaginationInfo
    -> PaginationControls
    -> TransactionDetailModal
    -> DownloadModal
```

## Add Transactions

```text
AddTransactionsPage
  -> MultiTransactionForm
  -> createTransaction
```

## Portfolio

```text
PortfolioPage
  -> getPortfolio
  -> purchasePortfolioFund
  -> sellPortfolioEntry
  -> deletePortfolioEntry
```

## Investment Planner

```text
InvestmentPlanner
  -> useFinancialSnapshot
  -> getRecommendations
  -> optimizePortfolio
  -> purchasePortfolioFund
  -> createRecommendationSession
  -> getRecommendationSessions
  -> deleteRecommendationSession
  -> ToastProvider
```

## SIP Planner

```text
SIPPlanner
  -> useFinancialSnapshot
  -> getSipRecommendations
  -> getSIPPlans
  -> createSipPlan
  -> updateSIPPlan
  -> deleteSIPPlan
  -> ToastProvider
```

## Tax Planning

```text
TaxPlanning
  -> useFinancialSnapshot
  -> calculateCapitalGains
  -> getTaxPlanningAnalysis
  -> getPortfolioSales
```

## Analysis

```text
AnalysisPage
  -> getFinancialAnalysis
```

