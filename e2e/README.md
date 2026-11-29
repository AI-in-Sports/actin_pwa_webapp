# Member app end-to-end tests

Playwright tests that drive the built member app on two phones (Chrome on a Pixel 7, Safari on an iPhone 13) against a real
`actin_pwa_backend`, Postgres and Redis. Nothing is mocked: registration uses the real
OTP flow, with the API in `MOCK_OTP=true` mode so the code is kept in Redis, where the
tests read it.

| Spec | Covers |
|---|---|
| `01-registration-and-profile` | A new phone registers (welcome, phone, OTP) and lands on home; name and gender open at once in a bottom drawer that can't be dismissed; the name check; saving them; "تکمیل پروفایل" opens the 6-step body profile in a closable bottom drawer (birthday, height, weight with back, soles, place, days); what is saved on the API at each stage (`/profile/complete_status` 0 → 1 → 2) and what home shows after. A member who already has a name signs in without the identity drawer. |

Drawers are checked to be really on screen (`support/ui.ts` `expectBottomDrawer()`):
open, resting on the bottom edge, shorter than the screen and with rounded top corners.
A drawer stuck below the screen behind its backdrop fails the suite.

## Run locally

You need Postgres 16 and Redis running (for example `docker compose up -d postgres redis-stack`
in `actin_pwa_backend`), and a database for the tests:

```bash
createdb -h localhost -U postgres actin_e2e

# 1. Build the API
cd ../actin_pwa_backend && pnpm install && pnpm build && cd -

# 2. Build the member app against the local API
APP_BACKEND=http://localhost:8080 pnpm generate

# 3. Start both and run the tests
cd e2e
pnpm install
pnpm exec playwright install chromium
export ACTIN_BACKEND_DIR=$PWD/../../actin_pwa_backend
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/actin_e2e
./scripts/start-stack.sh
pnpm test
./scripts/stop-stack.sh
```

The suite can run again on the same database: every run uses new phones.

Settings: `E2E_API_URL` (default `http://localhost:8080`), `E2E_APP_URL`
(`http://localhost:3000`), `E2E_REDIS_URL` (`redis://localhost:6379`), and
`E2E_CHROMIUM` to use a browser binary other than Playwright's own.

Never point this at production: it creates accounts, and it needs `MOCK_OTP=true`.

## CI

The `e2e` job in `.github/workflows/ci.yml` checks out `actin_pwa_backend` (main),
builds both, starts them with `scripts/start-stack.sh` and runs the suite. Checking out
the backend needs the `ACTIN_CI_TOKEN` secret, a fine-grained token with read access
to `AI-in-Sports/actin_pwa_backend`; without it the job is skipped with a notice. On a
failure the Playwright report, traces and API log are kept as the `e2e-report` artifact.
