# Wafra · وفرة

[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/abdelrahman22wanas/wafra-for-medication-avilability?utm_source=readme&utm_medium=badge)

Medicine availability platform for El Alamein, Matrouh. Patients find which nearby pharmacy has their medicine, pharmacists keep stock current in two taps, and the Wafra team approves pharmacies and reads anonymous shortage data.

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

- Live demo: https://wafra-demo.vercel.app (sample stock data, not real pharmacy stock)
- Clickable UI (Figma): https://www.figma.com/design/IqUAannW8en3ZYKL64X7lo
- Demo video: _coming soon_

![Medicine page: price, active ingredients and the pharmacies that have it](docs/screenshots/web-redesign/medicine-desktop-en.png)

## Tech stack

Next.js · TypeScript · Tailwind CSS · shadcn/ui · next-intl (Arabic RTL / English) · NestJS · Prisma · PostgreSQL · Leaflet · Paymob (sandbox)

## Project structure

```
apps/web          Next.js frontend (patient /app, pharmacist /pharmacy, admin /admin)
apps/api          NestJS backend, one module per PM2 service in src/modules/
packages/shared   enums, schemas and types shared by web and api
docs/             team plan, diagrams
```

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|"pages"| W[Next.js web app]
  B -->|"/api"| A[NestJS API]
  W -->|"/api, with the session cookie"| A
  A --> P[(PostgreSQL)]
```

- **One origin.** The browser only talks to the site itself, so the session cookie is first-party and `httpOnly`.
- **One module per service.** `apps/api/src/modules/<service>` holds its controller, managers and repository, named as in the PM2 diagrams. A module uses another one only through its exported service.
- **The API decides.** `apps/web/src/proxy.ts` sends people to the right screen; every permission is checked again in the API.

## Security

- Sign-in codes are stored hashed, expire, and stop after 5 wrong tries. Admin sign-in allows 5 tries, then waits 15 minutes. Both limits live in the database and hold under parallel requests.
- Admin passwords are hashed with scrypt. Sessions can be ended on the server.
- Request data is checked before it is used, and the role and pharmacy always come from the session.
- Pages send a Content Security Policy, and pages and API answers cannot be framed by other sites. The rules are in `apps/web/next.config.ts` and `apps/api/src/common/response-headers.ts`.
- Reports and insights store a random device ID, never a phone number.

## How to run

Requirements: Node.js 24+, pnpm 10+, a PostgreSQL database (Docker works: `docker compose up -d`).

```bash
pnpm install
cp .env.example .env     # DATABASE_URL, JWT_SECRET, DEV_AUTH=true for local work
pnpm db:migrate          # create the tables
pnpm db:seed             # 27,617 medicines, 1 admin, 3 patients, 15 pharmacies in El Alamein
pnpm dev:api             # http://localhost:4000/api, Swagger at /api/docs
pnpm dev:web             # http://localhost:3000 (forwards /api to the API)
```

### Checks

```bash
pnpm lint                        # web and API
pnpm test                        # unit tests
pnpm --filter api test:e2e       # full flows, against a migrated and seeded DATABASE_URL
pnpm build
```

CI runs the same checks on every pull request, plus the migrations on an empty database.

### Test accounts (from the seed)

| Who | How to sign in |
|---|---|
| Patient | phone `01000000001` (2 and 3 also exist). The code shows on the verify screen while `SMS_MODE=dev`. |
| Pharmacist, approved | phone `01100000001` (El Shifa Pharmacy). `…07` and `…13` are pending, `…04` is suspended. |
| Admin | `/admin/login`, email `admin@wafra.local`, password `ADMIN_SEED_PASSWORD` or `wafra-admin-dev` locally |

### Auth for your module (owner M1)

Every API route needs a signed-in user unless it has `@Public()`. Import from `src/common/auth.ts`:

```ts
@Roles('PHARMACIST')                     // only these roles; without it any signed-in user
@Get('mine') list(@CurrentUser() user: AuthUser) { ... }   // user.id, user.role
```

Pharmacist routes that change data also add `@UseGuards(ApprovedPharmacyGuard)` from the verification module, which rejects pending or suspended pharmacies and gives you `@CurrentPharmacy()`. Or call `VerificationService.isApproved(pharmacyId)`.

Before the web sign-in is ready on your branch, call the API with the header `x-dev-user: <seed id>` (needs `DEV_AUTH=true`), for example `x-dev-user: seed-patient-1`, `seed-pharmacist-01` or `seed-admin`.

On the web, call the API with `api()` from `src/lib/api.ts` (browser) or `serverApi()` from `src/lib/server.ts` (server components). Both send the session cookie. Put UI text in `messages/ar.json` and `messages/en.json` under your own namespace, and use logical Tailwind classes (`ps-4`, `me-2`, `text-start`) so Arabic right-to-left works.

## Features

### S7 Pharmacy details and S13 Orders (M4)

- Pharmacies that have a medicine are ranked in three groups: stock confirmed in the last day, unconfirmed stock, then out of stock. Inside a group, freshness, open now, reliability and distance decide. Payment never changes the order.
- Stock older than 24 hours is shown as unconfirmed.
- A patient can reserve a medicine and pay at the pharmacy. The pharmacist sees a pickup code and nothing about the patient.
- Card payment is not built yet; only the check of Paymob's signed callback is. See [the payment module](apps/api/src/modules/payment/README.md).

### S1 Account and S2 Verification (M1)

- Sign in with a mobile number and a 6-digit code: only a hash is stored, the code expires after 5 minutes, 5 wrong tries block it, a new code cancels the old one, resend waits 30 s, at most 5 codes an hour.
- Two account types: patient and pharmacist. People choose on the sign-in page, and the first sign-in saves the choice for that number. If the number already has the other type, the site says so. The Wafra team signs in at `/admin/login`, which no page links to.
- Session: JWT in an httpOnly cookie plus a `Session` row, so logout really ends it.
- Settings: Arabic/English (whole app flips right-to-left), light/dark/system theme, policies, logout, delete account and personal data.
- Pharmacy registration with map pin and license upload; pending, rejected (with reason, fix and resubmit) and suspended states; only approved pharmacies reach the pharmacy tools.
- Admin approvals queue: license number checked against the official Matrouh list, license file, map link, approve or reject with reason. Every decision is stored in `VerificationDecision`.
- Endpoints: `POST /auth/otp/request`, `/auth/otp/verify`, `/auth/role`, `/auth/logout`, `/admin/auth/login`, `GET /me`, `PUT /me/profile`, `GET|PUT /me/preferences`, `DELETE /me`, `GET /policies/:type`, `POST /pharmacies/register`, `GET /pharmacies/me/status`, `GET /admin/pharmacies`, `GET /admin/pharmacies/:id/license`, `POST /admin/pharmacies/:id/approve|reject`.


## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the team plan in [docs/WAFRA-Bonus-Team-Plan.pdf](docs/WAFRA-Bonus-Team-Plan.pdf) before writing code.
