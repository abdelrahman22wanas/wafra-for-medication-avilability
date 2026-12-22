# M2 · Ahmed Dewidar · S5 Search + S6 Information (details)

Branch: `m2-dewidar` · Use cases UC3, UC4 · FR5 to FR8

## Status
Done: shared normaliser and schemas, D4 models with migration, `SearchModule`, `InformationModule`.
To do:
1. Delete `apps/api/src/modules/search/stubs/` once M3 and M5 provide `CATALOGUE_READER` and `STOCK_READER`. Until then development shows two sample medicines and production finds nothing.
2. Web pages: move `docs/m2/web-pending` into `apps/web/src` on top of the current shell (routes have no `[locale]` folder; use `@/components/ui` and `@/lib/api`) and merge `messages/*.m2.json` into `ar.json` and `en.json`.

Tailwind tokens used: `bg-surface`, `border-border`, `text-primary-*`, `text-text-*`, `shadow-card`, `text-h1/h2/h3/small/caption`, `text-danger`. Add any missing ones to the shared theme CSS in its own PR.

## Endpoints (all under /api)
GET /search/suggest · GET /search · GET/DELETE /search/recent · GET /barcode/:code · POST /barcode/link · GET /medicines/common · GET /medicines/:id

## Done-when check
- "بنادول", "panadol", "paracetamol" find Panadol: works if M3's `queryIndex()` matches normalised Arabic name, English name and active ingredients (agree this with M3).
- Cached search under 1 s: `SearchEngine` + `ResultCache` (60 s).
- Unknown barcode shows the link option: `/app/scan`.

## Demo video checklist
Search in Arabic and English, scan a barcode, explain `QueryNormalizer` and `ResultCache`, show the new row in `RecentSearch` (Prisma Studio).
