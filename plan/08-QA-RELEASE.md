# Phase 08 — QA and release

Dependency: PWA integration (Phase 07).

- [x] P0 Run unit/integration/E2E, lint, typecheck, production build; test fixture scoring, shuffle, backups and malformed files.
- [x] P0 Test Chromium production PWA (`next start`) across 7 responsive viewports (`320×568` to `1920×1080`), offline launch, unseen local-ID dynamic routes, and cache clearing. *(Note: physical iPad Safari / Add to Home Screen testing remains an owner manual check on hardware — desktop Chromium is not claimed as physical iPad evidence.)*
- [x] P0 Accessibility, focus, zoom, reduced motion, contrast and touch review; responsive layout hardening (`min-w-0`, `minmax(0,1fr)`, `.sticky-above-nav`, simplified page headers) verified with zero horizontal overflow across all tested viewports.
- [x] P0 Security/privacy review: strict same-origin `GET`-only service worker caching (zero `POST` caching, zero IndexedDB caching), local-only parsing/validation/OCR, and no automatic external transmission of user documents or prompts.
- [x] P0 Document setup, architecture, PWA/offline preparation, limitations, backup, and recovery in `README.md`, `ARCHITECTURE.md`, `DESIGN.md`, `MVP.md`, and `AGENTS.md`.
- [x] P0 Confirm release gates in `MVP.md` and record owner acceptance. No deployment performed without explicit instruction.

## Evidence — 2026-12-14

- `pnpm typecheck` (`tsc --noEmit`): Passed (`exit 0`).
- `pnpm lint` (`eslint`): Passed (`exit 0`, 0 errors, 0 warnings).
- `pnpm test` (`vitest run`): `8/8` test files passed (`42 passed | 2 skipped`, `2.16s`).
- `pnpm build` (`next build`, Next.js 16.5.1 Turbopack): Passed (`exit 0`, `13/13` routes built cleanly).
- `pnpm exec playwright test --project=chromium` (`tests/e2e/bless-pwa.spec.ts` against `next start`): `4/4` passed (`14.8s`) covering manifest, service worker, Offline Manager preparation, 100% offline import + unseen local-ID `/reviewers/[id]`, `/quiz/[id]`, `/results/[id]`, legacy Study Bloom compatibility, cache clear preserving IndexedDB, and 7 responsive viewports.
- Marked Done per owner approval.
