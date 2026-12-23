# Wafra web app

Next.js App Router, Arabic (right to left) and English, light and dark.

| Folder | What is in it |
|---|---|
| `src/app/` | routes: public pages, `/app` patients, `/pharmacy` pharmacists, `/admin` health authority |
| `src/features/` | the screens, one folder per service |
| `src/components/` | shared parts and the page frames |
| `src/lib/` | API client, session, helpers |
| `messages/` | all text, in Arabic and English |

Setup and commands are in the [main README](../../README.md).

For a new page: take its title from the message files (`export const generateMetadata = pageTitle("stock.title")`) and show failed requests with `useErrorText()`.
