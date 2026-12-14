# Phase 07 — PWA and offline readiness

Dependency: integrated flows (Phases 01–06 complete).

- [x] P0 Choose compatible Serwist integration or justified alternative (`src/app/manifest.ts` + versioned native `public/sw.js` for Next.js 16 Turbopack compatibility); manifest/icons, HTTPS requirements, and Chromium + Safari/iPadOS Add to Home Screen instructions (`InstallBlessDialog`).
- [x] P0 Precache shell, routes, `/_next/static/*` JS/CSS/self-hosted font bundles, document workers (`pdf.worker.min.mjs`), and OCR assets (`tesseract.worker.min.js`, WASM cores, `eng.traineddata.gz`); real Cache Storage readiness checks (`inspectOfflineDiagnostics`) and non-disruptive update flow (`PwaLifecycle`).
- [x] P0 Production Playwright Chromium E2E verification (`tests/e2e/bless-pwa.spec.ts` against `next start`): manifest, SW registration/control, Offline Manager preparation, 100% offline launch & reload, unseen local-ID dynamic routes (`/reviewers/[id]`, `/quiz/[id]`, `/results/[id]`), offline Bless Format v1 + legacy Study Bloom import, full quiz lifecycle, and 7 responsive viewports (`320×568` to `1920×1080`).
- [x] P0 Handle failed asset preparation, cancellation, quota/eviction diagnostics, stale cache cleanup (`clearAppCachesOnly` verified to preserve IndexedDB reviewers), and strict same-origin `GET`-only caching (zero `POST` response caching).
- [ ] P0 Physical Safari and iPadOS (iPad A16) Add to Home Screen, standalone launch, and offline verification (requires actual physical device testing).

## QA & Production Verification Evidence — 2026-12-14

- **`pnpm build` (Next.js 16.5.1 Turbopack)**: Passed (`13/13` static/dynamic routes built cleanly after fixing 3 production issues below).
- **`pnpm test` (Vitest)**: `8/8` test files passed (`42 passed | 2 skipped`, 2.19s).
- **`pnpm exec playwright test --project=chromium` (against `next start`)**: `4/4` passed (`14.8s`), zero console/hydration errors on online navigation, 0 horizontal overflow across 7 viewports × 5 routes.
- **Bugs discovered and fixed during production E2E testing**:
  1. **P0 Build (`src/components/providers.tsx`)**: Wrapped `<PwaLifecycle />` (which calls `usePathname()`) in `<Suspense fallback={null}>` to fix Next.js 16 prerender error.
  2. **P0 Offline Hydration (`src/lib/pwa/offline-manager.ts`)**: `prepareOfflineResources()` now parses precached route HTML shells for `/_next/static/*` JS/CSS/font bundles and caches them in `bless-static-v1` so previously unvisited routes hydrate offline.
  3. **P0 Offline Text Extraction (`src/engines/document/text-worker-client.ts`)**: Added graceful in-thread UTF-8 / Mammoth fallback when the separate Web Worker chunk is unavailable offline.
  4. **P0 Offline Unseen Local-ID Routes (`next.config.ts` & `public/sw.js`)**: Removed `cacheComponents`/`partialPrefetching` (PPR) so dynamic routes return complete SSR HTML without post-load server RSC streams, and added dynamic segment rewriting in `public/sw.js` so cached `/reviewers/offline`, `/quiz/offline`, and `/results/offline` shells hydrate unseen local IDs cleanly offline.
  5. **Build Environment (`next.config.ts`)**: Added `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` to resolve Windows loopback `EACCES` on Node 24.
