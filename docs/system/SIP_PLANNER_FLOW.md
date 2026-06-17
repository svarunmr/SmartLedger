# SIP Planner Flow

## Recommendation Flow

```text
SIPPlanner
  -> useFinancialSnapshot()
  -> prefill monthly income and consumption spending
  -> POST /api/sip/recommend/
  -> Gemini or deterministic SIP amount
  -> user can save as SIPPlan
```

## Backend Validation

`SIPRecommendationRequestSerializer` validates:

- age 18-100
- profession string
- monthly income and expenses >= 0
- expenses cannot exceed income
- risk tolerance `Low`, `Moderate`, or `High`
- horizon 1-50
- goal from known investment goals

## Fallback Amount

`llm_integration._fallback_sip()` starts with surplus:

```text
surplus = max(monthly_income - monthly_expenses, 0)
amount = rounded_to_500(surplus * multiplier)
```

The multiplier starts at 20% and increases for younger age, high risk, and long horizon.

The API view also has a fallback that uses 30% of surplus if the service call raises.

## SIP Plans

`SIPPlan` stores saved monthly commitments. Statuses:

- `active`
- `paused`
- `completed`

Only active plans reduce `investable_surplus` in `FinancialSnapshotService`.

## Frontend Behavior

`SIPPlanner`:

- loads plans via `getSIPPlans()`
- saves recommendation via `createSipPlan()`
- edits via `updateSIPPlan()`
- pauses/resumes by patching `status`
- deletes via `deleteSIPPlan()`
- refreshes financial snapshot after changes

