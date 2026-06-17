# Future Improvements

## Short Term

- Split `core/views/legacy.py` into real domain modules.
- Replace `print()` exception handling with structured logging.
- Remove or migrate old frontend API client `frontend/src/lib/api.js`.
- Move transaction list to TanStack Query or clearly isolate local state.
- Avoid financial query invalidation on receipt preview.
- Add tests around API serializers by domain.
- Add a dedicated tax summary endpoint based on `PortfolioSale`.

## Medium Term

- Add live NAV/feed ingestion for mutual fund current values.
- Add scheduled portfolio value refresh.
- Add recurring transaction generation for `is_recurring`.
- Add SIP automation hooks that can create monthly investment transactions.
- Add more granular query invalidation.
- Add broker/import integration for holdings and transactions.
- Add background task queue for AI, imports, and scheduled refresh.
- Add better portfolio analytics: XIRR, allocation drift, asset/category exposure.

## Long Term

- Mobile-first app shell or native mobile app.
- Multi-account and family portfolio support.
- Tax-year aware reports and exportable realized gain statements.
- Broker order integration after strong audit controls exist.
- AI assistant over user finance context with strict source citations.
- Alerting and automation for SIP capacity, tax deadlines, and portfolio drift.

