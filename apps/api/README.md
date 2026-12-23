# Wafra API

NestJS and Prisma on PostgreSQL. One module per service in `src/modules/`, each with its owner and tasks in its own README.

| Folder | What is in it |
|---|---|
| `src/common/` | sign-in decorators, request validation, settings, response headers |
| `src/modules/` | the services S1 to S13 |
| `prisma/` | database schema, migrations and seed data |
| `test/` | full flows against a real database |

Setup and commands are in the [main README](../../README.md). With the API running, its reference is at `/api/docs`.

Errors have the form `{ code, message }`. The web app shows its own text for the code, so a new code needs a line under `errors` in both files in `apps/web/messages/`.
