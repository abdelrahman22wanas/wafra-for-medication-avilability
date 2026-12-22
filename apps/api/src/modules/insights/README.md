# S12 Shortage insights (M6)

- `GET /api/admin/insights?district=&from=&to=`: Low and Out records now, by district; changes to Low or Out and reports, by day (or month for long periods); reports by reason. Counts only.
- `GET /api/admin/insights/export.csv`: one row for each month and district, with no patient data.

Dates are whole days in Cairo; without dates it shows the last 30 days.
