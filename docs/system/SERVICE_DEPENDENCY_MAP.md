# Service Dependency Map

## Backend Services

```text
FinancialSnapshotService
  -> Transaction
  -> Portfolio
  -> PortfolioSale
  -> SIPPlan
  -> portfolio_lifecycle.calculate_unrealized_gain

RecommendationAPIView
  -> RecommendationRequestSerializer
  -> data_processor.load_and_process_data
  -> recommendation_engine.calculate_user_risk_score
  -> recommendation_engine.recommend_funds
  -> llm_integration.explain_recommendations_with_gemini

PortfolioSellAPIView
  -> PortfolioSellSerializer
  -> portfolio_lifecycle.calculate_sale_gain
  -> Transaction
  -> PortfolioSale

Receipt preview
  -> receipt_engine.validate_uploaded_image
  -> image_to_transaction.image_to_transaction
  -> gemini_client.analyze_receipt_image

AnalysisView
  -> analysis.transaction_analysis
  -> llm_integration.generate_gemini_response

CapitalGainsAPIView
  -> TaxPlanner.calculate_capital_gains
```

## Frontend Services

```text
apiClient
  -> all active service modules
  -> JWT request and refresh interceptors

transactionService
  -> /api/transactions/
  -> /api/image-to-transaction/*
  -> /api/transactions/pdf/download/
  -> invalidateFinancialQueries

portfolioService
  -> /api/portfolio/*
  -> /api/portfolio/optimize/
  -> invalidateFinancialQueries

investmentService
  -> /api/recommendations/
  -> /api/mutual-funds/recommend/
  -> /api/sip/recommend/
  -> /api/sip-plans/
  -> /api/recommendation-sessions/
  -> invalidateFinancialQueries

snapshotService
  -> /api/financial-snapshot/

analysisService
  -> /api/analysis/

taxService
  -> /api/capital-gains/
```

## Compatibility Layers

- `frontend/src/api.js` re-exports service modules under older names such as `transactionsAPI`.
- `frontend/src/services/recommendationService.js` re-exports investment service functions.
- `frontend/src/services/aiService.js` re-exports analysis, investment, and tax functions.
- Backend `core/views/*.py` modules mostly re-export classes from `legacy.py`.

