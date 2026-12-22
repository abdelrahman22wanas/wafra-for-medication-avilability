# M5 · Mostafa Ahmed · stock + opening hours

## When M3 (catalogue) is merged
1. Done: `STOCK_CATALOGUE` reads M3's `CatalogueService`, and search reads this module through `STOCK_READER`.
2. Add a foreign key from `StockRecord.productId` to `Product.id` in a new migration.

## Screens
`/pharmacy/stock`, `/pharmacy/audit`, `/pharmacy/hours`, `/app/alerts`. To let a patient follow a medicine from any screen, link to `/app/alerts?follow=<medicine id>`.

## Still to do
Web Push on the phone (stretch goal). Alerts are shown inside the app for now.
