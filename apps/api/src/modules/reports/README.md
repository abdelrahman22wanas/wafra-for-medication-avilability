# S9 Patient reports (M6)

- `GET /api/reports/records?productId=`: the pharmacies that have a medicine, for patients. `ReportSheet` reports one of them.
- `POST /api/reports` `{ stockRecordId, reason, note? }` with `x-device-id`: `NOT_THERE`, `WRONG_ITEM` or `CLOSED`; note up to 200 characters; one report per device, record and day (Cairo time).
- `GET /api/pharmacy/reports`: open reports of the pharmacist's own pharmacy. Never shows the device ID.
- `POST /api/pharmacy/reports/:id/resolve` `{ status? }`: without a status the record is confirmed, with one it is corrected through M5's StockService.
- `FlagManager.forRecords()` is exported for M4's ranker: `needsCheck` and `reliability` (0.5 by default, 0.25 at the lowest).

"Needs check" is worked out, not stored: a report counts for 48 hours and only while it is newer than the record's last confirmation. So any pharmacist update clears it.
