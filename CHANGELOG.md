# Changelog

All notable changes to this project are listed here.

## [Unreleased]

- Heart rate results show the mirror's new telemetry (web mirror results and `mobile/` result details): «کیفیت سیگنال» (SNR in dB, graded خوب/متوسط/ضعیف, with a note when weak), «تغییرپذیری ضربان» (RMSSD «ضربه‌به‌ضربه» and SDNN «کلی»), and the charts «موج نبض» (PPG waveform with each beat marked) and «طیف ضربان» (Welch spectrum with the peak). Each part shows only when the result has it, so older results look as before. The hand count stays first with its caveat.
- Plans: the plan appears in My Plan a few seconds after the request ("در حال آماده‌سازی" while it is written, then the page moves to My Plan), with a note that the specialist reviews it. Versions the specialist publishes later replace it. "برنامه تمرینی" is now "برنامه تمرینی اصلاحی" throughout the app
- Add training plans: Request Training Plan under mirror results (assessment preselected; goal, experience, equipment, place, days, minutes, limitations, one specialist, tests to share), the request status until the specialist publishes, My Plan with the live version, next session and exercise details, and comments or Request Revision on that version. The "برنامه من" tab replaces the corrective program tab; that program stays reachable from results and home
- Layer 2.1.2 (web app): bottom drawers work on iPhone Safari (they scroll when taller
  than the screen, sit above the keyboard, lock the page behind them). The `app.vue`
  workaround for 2.1.0's drawers is gone. The E2E suite runs on iPhone Safari (WebKit)
  as well as Android Chrome.
- Layer 2.1.0 and Nuxt 4.7 (web app and `mobile/`). Layer 2.0.4 fixes the Tailwind
  source paths, so the layer's dialogs and bottom sheets render over the page.
- Shared components now come from the layer instead of local copies: `ThemeBorderButton`
  (was `PrimaryBorderButton`), `ThemeChip`, `ThemeRadioPill` (was `ThemePaymentCard`),
  `ThemeBottomSheet` and `CeCard` (the exercise thumbnail is passed in).
- `@vite-pwa/nuxt` 2.0.4, mobile `vitest` 5.1.2.
- The member journey end to end, as shown to the executive team: a launch splash and a
  first-run welcome; a locked preview of the tests before sign-in; a sharing-consent
  choice when saving mirror results (recorded through `/care/v1/me/centers/:id/consent`);
  a status timeline while the center reviews a claim; a home summary built from real
  results (`/care/v1/me/measurements`) instead of the placeholder vital signs; a report
  summary with two next steps (program or specialist); a new `/progress` page with trends,
  scan history, the next suggested scan and per-center sharing; the center's assigned
  specialists on the specialists page; and a 4-tab bottom bar (home, program, specialists,
  progress).
- Fix the reservation confirm and "back home" buttons, which used a `PrimaryButton`
  component that does not exist and rendered as an inert tag; the reservation day list
  across month ends; and the reservation detail request, which sent `[object Object]`
  as the id.

## [0.2.1] - 2026-11-20

- Serve the member app as a SPA (`ssr: false`). The auth store is persisted in
  localStorage by a client-only plugin, so a server render of `/home` ran the
  auth middleware without a token and failed with
  `TypeError: this.$persist is not a function` (HTTP 500).
- Guard the home report fetch so a failed `/report/get/latest` leaves the page
  empty instead of throwing.

## [0.2.0] - 2026-11-20

- Nuxt 4: app code moved to `app/`, the shared layer is `@ai-in-sports/actin-pwa-layer` 2.0.2.
- Tailwind CSS 4 through the layer's CSS-first theme; the local `tailwind.config.js` is gone.
- `jalaali-js` 2 (named/namespace imports only) and Pinia 4 with
  `pinia-plugin-persistedstate` 4.
- Production image: `.github/workflows/docker-publish.yml` builds and pushes it on every
  merge to `main`; `docker_compose.prod.yml` pulls the published image.
- Fix the Docker build running out of memory by raising the Node heap, and lower the
  build's memory use by moving the design system into the layer.

## [0.1.0] - 2026-11-13

- Add CI and take the registry token out of .npmrc ([#2](https://github.com/AI-in-Sports/actin_pwa_webapp/pull/2))
- Let pilot users claim mirror results on the scan page ([#1](https://github.com/AI-in-Sports/actin_pwa_webapp/pull/1))
