# S10 Saved Items

**Owner:** M6 Fatma Wahby

Implemented:
- `GET /api/saved` returns a patient's saved medicine and pharmacy records.
- `POST /api/saved/medicines`, `DELETE /api/saved/medicines`
- `POST /api/saved/pharmacies`, `DELETE /api/saved/pharmacies`
- All endpoints are patient-only; each item is unique per patient and item.
- Patient page: `/app/saved`, with medicine/pharmacy tabs and remove actions.

Integration still required: resolve product IDs through M3 CatalogueService and enrich saved medicine/pharmacy cards with current stock availability through the relevant exported catalogue/stock services.
