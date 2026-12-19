# M5 · Mostafa Ahmed · stock + opening hours

## Merge order / what to adjust
1. Append `apps/api/prisma/m5-models.prisma` to `schema.prisma` (small PR, tell the team first), then `pnpm prisma migrate dev -n m5_stock_hours`.
2. Imports that assume other members' code (fix paths/names if they differ):
   - `../account/auth` -> `Roles`, `CurrentUser`, `SessionUser { id, role, pharmacyId }` (M1)
   - `VerificationService.isApproved(pharmacyId)` and `getPharmacyLocation(pharmacyId) -> {name, lat, lng}` (M1, ask M1 to export the second)
   - `CatalogueService.getProduct(id)` and `queryIndex(q, limit)` (M3)
   - `../../prisma/prisma.service`
3. Register `StockModule` and `OpeningHoursModule` in `app.module.ts`.
4. Add `stock.*` keys from `docs/m5-messages-{ar,en}.json` to `messages/ar.json` and `en.json`.
5. Still to do on this branch: `/pharmacy/audit` page, `/pharmacy/hours` editor page, `/app/alerts` page, follow button on medicine page, notification bell, seed (stock records + hours incl. one overnight pharmacy), controller tests.
