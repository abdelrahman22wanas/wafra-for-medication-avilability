# S10 Saved items (M6)

- `GET /api/saved`: the patient's saved medicines and pharmacies with their availability now.
- `POST` and `DELETE /api/saved/medicines` and `/api/saved/pharmacies` `{ id }`: only real medicines and approved pharmacies, each saved once.
- `SaveButton` is the heart other screens can use.
