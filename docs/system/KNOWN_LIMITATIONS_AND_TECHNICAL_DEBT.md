# Known Limitations And Technical Debt

## Backend

- Most endpoint logic is concentrated in `core/views/legacy.py`.
- Several wrappers under `core/views/` do not yet contain their own implementation.
- Some exception handling still uses `print()` instead of structured logging.
- Recommendation data comes from local CSV files, not live NAV or fund feeds.
- Portfolio current values are manually supplied and not automatically marked to market.
- `TransactionImage` exists, but preview/commit receipt flow does not rely on persisted images.
- Tax logic is simplified and not a full tax-lot or financial-year engine.
- Recommendation sessions can be duplicated.
- No background task queue for AI calls, data refresh, or scheduled SIP automation.
- Tests are concentrated in `core/tests.py` rather than split by domain.

## Frontend

- State management is mixed: TanStack Query for snapshots, local state for transactions and several pages.
- `useDashboard` appears older and is not the active HomePage path.
- `frontend/src/lib/api.js` appears to be an older API client using `localStorage.access`, while the active client uses `access_token`.
- Some receipt preview calls invalidate financial queries even though preview does not mutate backend state.
- `AddTransactionsPage` saves multiple transactions as parallel individual POSTs instead of a true bulk endpoint.
- UI has multiple common/button/modal component families (`components/ui` and `components/common`).

## Data And Finance

- No brokerage integration.
- No live price/NAV synchronization.
- No recurring transaction automation despite `is_recurring` on `Transaction`.
- Active SIP plans reduce surplus but do not auto-create monthly investment transactions.
- Sale tax estimation is not automatically derived from recorded `PortfolioSale` history.

## AI

- Gemini is synchronous in request/response paths.
- JSON extraction is robust but still dependent on model compliance.
- Receipt parsing cannot guarantee perfect itemization.
- Provider timeout fallback prevents UI failure but may hide degraded AI quality unless users inspect fallback banners.

