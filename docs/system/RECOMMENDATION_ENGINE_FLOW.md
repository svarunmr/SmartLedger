# Recommendation Engine Flow

## Advanced Recommendation Endpoint

```text
POST /api/recommendations/
```

Flow:

```text
validate profile
  -> calculate_user_risk_score()
  -> load_and_process_data()
  -> recommend_funds()
  -> explain_recommendations_with_gemini()
  -> attach ai_explanation or deterministic reason
  -> return list
```

## Risk Score

`calculate_user_risk_score()` considers:

- younger age
- monthly surplus
- longer investment horizon
- wealth creation or retirement goal

It returns a risk level from 2 to 5.

## Dataset Processing

`load_and_process_data()` reads:

- `core/data/mutual_fund_performance.csv`
- `core/data/mutual_fund_metadata.csv`

It cleans scheme names, merges metadata, fills missing values, creates risk level, expense ratio proxy, standard deviation proxy, Sharpe ratio, SIP suitability, return consistency, expense score, and composite score.

## Fund Scoring

`recommend_funds()` normalizes and combines:

- return performance
- risk fit
- Sharpe
- rating
- expense ratio penalty
- volatility penalty

It deduplicates by scheme name and limits category concentration.

## Gemini Role

Gemini does not select funds. It only explains the deterministic selected set. If Gemini fails, each fund keeps `recommendation_reason`.

## Optimizer

`POST /api/portfolio/optimize/` uses `portfolio_optimizer.py`:

- Inputs: recommended fund returns and standard deviations.
- Assumption: 0.5 correlation between funds, diagonal 1.
- Objective: maximize Sharpe ratio.
- Bounds: each fund 0-100%.
- Constraint: weights sum to 1.
- Output allocation is rounded to nearest 5%.

## Saved Sessions

`RecommendationSession` stores profile and recommendation output. It is user-scoped but does not prevent duplicates.

