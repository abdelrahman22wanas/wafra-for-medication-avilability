# M2 · Ahmed Dewidar · S5 Search + S6 Information (details)

Branch: `m2-dewidar` · Use cases UC3, UC4 · FR5 to FR8

## How to add this to the repo (small PRs, announce shared files in the team chat first)
1. PR 1 `feat(shared): add query normaliser and search schemas`: copy `packages/shared/src/*` and export from the package index.
2. PR 2 `feat(search): D4 SearchDB models`: paste `apps/api/prisma/m2-models.prisma` into `schema.prisma`, run `pnpm prisma migrate dev -n search_db`, add `seed-m2.ts` to `seed.ts`.
3. PR 3 `feat(search): search module`: `apps/api/src/modules/search`, import `SearchModule` in `AppModule`. Delete `stubs/` once M3 and M5 export `CATALOGUE_READER` and `STOCK_READER`.
4. PR 4 `feat(information): medicine details`: `apps/api/src/modules/information`, import `InformationModule` after `SearchModule`.
5. PR 5 `feat(web): patient search pages`: `apps/web/src/...`; merge `messages/*.m2.json` into `ar.json` and `en.json` (shared files: own PR).

Tailwind tokens used: `bg-surface`, `border-border`, `text-primary-*`, `text-text-*`, `shadow-card`, `text-h1/h2/h3/small/caption`, `text-danger`. Add any missing ones to the shared theme CSS in its own PR.

## Endpoints (all under /api)
GET /search/suggest · GET /search · GET/DELETE /search/recent · GET /barcode/:code · POST /barcode/link · GET /medicines/common · GET /medicines/:id

## Done-when check
- "بنادول", "panadol", "paracetamol" find Panadol: works if M3's `queryIndex()` matches normalised Arabic name, English name and active ingredients (agree this with M3).
- Cached search under 1 s: `SearchEngine` + `ResultCache` (60 s).
- Unknown barcode shows the link option: `/app/scan`.

## Demo video checklist
Search in Arabic and English, scan a barcode, explain `QueryNormalizer` and `ResultCache`, show the new row in `RecentSearch` (Prisma Studio).
