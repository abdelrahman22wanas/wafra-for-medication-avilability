# M5 · Mostafa Ahmed · stock + opening hours

## When M3 (catalogue) is merged
1. In `stock.module.ts`, provide `STOCK_CATALOGUE` from M3's `CatalogueService` and delete the stand-ins in `catalogue.port.ts`. Until then development uses two sample medicines and production answers 503 `CATALOGUE_UNAVAILABLE`.
2. Add a foreign key from `StockRecord.productId` to `Product.id` in a new migration.

## Screens
`/pharmacy/stock`, `/pharmacy/audit`, `/pharmacy/hours`, `/app/alerts`. To let a patient follow a medicine from any screen, link to `/app/alerts?follow=<medicine id>`.

## Still to do
Web Push on the phone (stretch goal). Alerts are shown inside the app for now.
