# S12 Shortage Insights

**Owner:** M6 Fatma Wahby

Implemented:
- `GET /api/admin/insights?district=&from=&to=`: admin-only, date-filtered anonymous report aggregation by reason.
- `GET /api/admin/insights/export.csv`: exports the filtered aggregate without patient identifiers.
- Admin page: `/admin/insights`, with district/date filters, report KPI, reason breakdown and CSV export.

Integration still required: aggregate M5 StockRecord OUT and LOW data through M5's exported StockService, then add district/time-series shortage KPIs and charting. Current dashboard metrics are based on report records only.
