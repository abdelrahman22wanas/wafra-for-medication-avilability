# S9 Patient Reports

**Owner:** M6 Fatma Wahby

Implemented:
- `POST /api/reports`: accepts `NOT_THERE`, `WRONG_ITEM`, or `CLOSED`; note is limited to 200 characters and the anonymous device ID is supplied through `x-device-id`.
- Duplicate reports for the same stock record, device and day (Cairo time) are rejected. Only approved pharmacies can be reported.
- `GET /api/pharmacy/reports` and `POST /api/pharmacy/reports/:id/resolve` are pharmacist-only and require an approved pharmacy.
- `ExpiryScheduler` closes reports older than 48 hours, every hour.
- `ReliabilityCalculator` exposes the 0.5 default, 0.25 floor, `getReliabilityInput()` and `needsCheck()`.

Integration still required: link report submission to M5's StockService/StockRecord so invalid stock-record identifiers are rejected, the Needs check flag is reflected on the stock record, and a pharmacist stock correction clears the flag.
