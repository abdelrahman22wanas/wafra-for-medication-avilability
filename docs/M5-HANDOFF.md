# M5 · Mostafa Ahmed · stock + opening hours

## When M3 (catalogue) is merged
1. In `stock.module.ts`, provide `STOCK_CATALOGUE` from M3's `CatalogueService` and delete the stand-ins in `catalogue.port.ts`. Until then development uses two sample medicines and production answers 503 `CATALOGUE_UNAVAILABLE`.
2. Add a foreign key from `StockRecord.productId` to `Product.id` in a new migration.

## Still to do
`/pharmacy/audit` page, `/pharmacy/hours` editor page, `/app/alerts` page, follow button on the medicine page, notification bell, seed (stock records and hours, including one overnight pharmacy), controller tests.
