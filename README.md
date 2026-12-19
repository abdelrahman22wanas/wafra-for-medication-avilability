# Wafra · وفرة

Medicine availability platform for El Alamein, Matrouh. Patients find which nearby pharmacy has their medicine, pharmacists keep stock current in two taps, and the health authority approves pharmacies and reads anonymous shortage data.

CSE251 Software Engineering project by **Ctrl+Alt+Elite**.

## Team

| # | Member | ID | Services |
|---|--------|----|----------|
| M1 | Abdelrahman Moustafa Wanas | 23101575 | S1 Account Management, S2 Pharmacy Verification |
| M2 | Ahmed Mohamed Ali Hasan Dewidar | 23101550 | S5 Medicine Search, S6 Medicine Information |
| M3 | Abdelrahman Ahmed Mohamed Ezz | 23101896 | S4 Medicine Catalogue, S3 Pharmacy Directory, alternatives |
| M4 | Ahmed Hesham Gebreil | 23100763 | S7 Pharmacy Details, availability and ranking, S13 Payment |
| M5 | Mostafa Ahmed | 23100850 | S8 Stock Management, S11 Opening Hours, restock alerts |
| M6 | Fatma Wahby | 23101437 | S9 Patient Reports, S10 Saved Items, S12 Shortage Insights |

## Links

- Live site: _coming soon_
- UI prototype (Figma): _coming soon_
- Demo video: _coming soon_

## Tech stack

Next.js · TypeScript · Tailwind CSS · shadcn/ui · next-intl (Arabic RTL / English) · NestJS · Prisma · PostgreSQL · Leaflet · Paymob (sandbox)

## Project structure

```
apps/web          Next.js frontend (patient /app, pharmacist /pharmacy, admin /admin)
apps/api          NestJS backend, one module per PM2 service in src/modules/
packages/shared   enums, schemas and types shared by web and api
docs/             team plan, diagrams
```

## How to run

Requirements: Node.js 24+, pnpm 10+, a PostgreSQL database.

```bash
pnpm install
cp .env.example .env     # fill in DATABASE_URL and the other values
pnpm dev:api             # http://localhost:4000/api, Swagger at /api/docs
pnpm dev:web             # http://localhost:3000
```

## Features

### M4 · Ahmed Hesham Gebreil

Availability/ranking primitives for S8: stock records older than 24 hours are labeled `UNCONFIRMED` and remain visible; confidence accounts for reliability and `needsCheck`; ranking prioritizes stock status, freshness, open-now status, reliability, and distance, without using payment or order data. The summary reports in-stock and needs-check counts. S13 includes a Paymob transaction callback HMAC verifier using SHA-512 and constant-time comparison. Unit tests cover these business rules. These are domain-level building blocks; database persistence, HTTP controllers, Paymob intent creation, and M4 UI pages are not yet implemented.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the team plan in [docs/WAFRA-Bonus-Team-Plan.pdf](docs/WAFRA-Bonus-Team-Plan.pdf) before writing code.
