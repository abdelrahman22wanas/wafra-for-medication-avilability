# Contributing to Wafra

Full rules: section 9 of `docs/WAFRA-Bonus-Team-Plan.pdf`. The short version:

1. **Never push to `main`.** Every change goes through a pull request into `main`.
2. **Work on your own branch** and never delete it (one branch per member is graded):
   `m1-wanas`, `m2-dewidar`, `m3-ezz`, `m4-gebreil`, `m5-mostafa`, `m6-fatma`.
3. **Small PRs**, PR template filled, screenshots for UI.
4. **One teammate approval and green CI** before merge. Uncheck "delete branch" when merging.
5. **Update from `main` every day:** `git checkout <your-branch>` then `git pull origin main`.
6. **Commit messages:** `feat(search): add Arabic query normaliser` (feat, fix, refactor, test, docs, chore, style).
7. **No secrets in Git.** Add new variables to `.env.example` with an empty value.
8. **No force-push** to shared branches or `main`.
9. **Stay in your folders.** Shared files (`schema.prisma`, `packages/shared`, `components/ui`, layouts, `messages/*.json`) change in their own small PR, announced first.
10. **Use PM2 names** for classes, methods and endpoints.
11. **Call other modules only through their exported service**, never their repository.
12. **No hard-coded colours or text.** Design tokens and i18n only.
13. **Check every page** at 390 px, Arabic RTL and English, light and dark.
14. **Validate every request**; take role and pharmacy ID from the session.
15. **Privacy:** reports and insights store an anonymous device ID, never a phone number.
16. **Don't change hosting, CI or repo settings**; ask the repo owner.
17. **Daily update** in the team chat and keep Trello current.

## First-time setup

```bash
git clone <repo-url> wafra && cd wafra
git checkout -b <your-branch>        # e.g. m2-dewidar (first time only)
pnpm install
cp .env.example .env                 # fill in values from the repo owner
pnpm dev:api                         # http://localhost:4000/api
pnpm dev:web                         # http://localhost:3000
```
