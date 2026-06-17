# Tax Analysis Flow

## Tax Calculator

`POST /api/capital-gains/` calls `TaxPlanner.calculate_capital_gains()`.

Inputs:

- purchase price
- current price
- units
- purchase date
- asset type: `EQUITY` or `DEBT`
- income tax rate

Outputs:

- total investment
- current value
- capital gains
- tax liability
- net gain after tax
- gain percentage
- gain type
- holding period days

## Equity Rules In Code

- Holding period over 365 days: `LTCG`.
- Equity LTCG above INR 100,000 is taxed at 10%.
- Equity STCG is taxed at 15%.
- Tax is floored at 0 for losses.

## Debt Rules In Code

Debt gains are taxed at `income_tax_rate`. The code labels holding periods over 1095 days as `DEBT_LTCG`, but still applies the slab-rate calculation.

## Portfolio Tax Context

`TaxPlanning` reads:

- unrealized gain from `useFinancialSnapshot`.
- realized sale history from `/api/portfolio/sales/`.

Realized gains are sourced from `PortfolioSale`; unrealized gains are active valuation differences and are not sale gains.

## Analysis Tab

The Tax Analysis tab reuses `/api/analysis/`. It is a general financial analysis endpoint, not a dedicated tax AI endpoint.

## Known Tax Limitations

- No financial-year aggregation.
- No tax-lot selection beyond proportional cost basis at sell time.
- No per-sale tax report endpoint.
- No automated realized-gain tax estimate from `PortfolioSale`.
- Debt taxation behavior is simplified.

