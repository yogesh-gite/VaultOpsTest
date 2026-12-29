# VaultOps Playwright tests

Targets the VaultOps playground (`dev/portfolio`). Flow under test: **Test Simulator breaks something in the
Control Room → Switch role to NOC → Command Center shows it.**

## Run
1. Start the playground (from `dev/portfolio`): `npm run playground:db`, `npm run playground:dev`, and the client
   (`npm run dev --prefix client`, serves http://localhost:5173). Or point `BASE_URL` at a hosted copy.
2. `cp .env.example .env` and pick `CITY` (NGP/PUN/MUM) and `SITUATION` (calm/busy/trouble).
3. `npm test` (or `npm run test:headed`), then `npm run report`.

Each test creates its own sandbox through the API (paused clock, seed 42) and deletes it afterwards.
Selectors (`vo-*` test IDs) are taken from the playground's own reference suite in `dev/portfolio/playground-tests`.

## Test cases
Titles in `tests/api` and `tests/ui` start with the ID from the VaultOps test case workbook, so one case can be run alone:
`npx playwright test -g TC-REF-008`

Use the `signInAs` fixture to start signed in. Keep `loginAs` for tests about signing in: the server rate-limits logins.
