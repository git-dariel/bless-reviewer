# Phase 07 — PWA and offline readiness

Dependency: integrated flows (Phases 01–06 complete).

- [x] P0 Choose compatible Serwist integration or justified alternative (`src/app/manifest.ts` + versioned native `public/sw.js` for Next.js 16 Turbopack compatibility); manifest/icons, HTTPS requirements, and Chromium + Safari/iPadOS Add to Home Screen instructions (`InstallBlessDialog`).
- [x] P0 Precache shell, routes, self-hosted fonts (`/_next/static/`), document workers (`pdf.worker.min.mjs`), and OCR assets (`tesseract.worker.min.js`, WASM cores, `eng.traineddata.gz`); real Cache Storage readiness checks (`inspectOfflineDiagnostics`) and non-disruptive update flow (`PwaLifecycle`).
- [x] P0 Handle failed asset preparation, cancellation, quota/eviction diagnostics, stale cache cleanup (`clearAppCachesOnly` preserving IndexedDB), and strict same-origin `GET`-only caching (zero `POST` response caching).
- [ ] P0 Runtime verification: production build (`pnpm build`), installed PWA offline launch, unseen local-ID dynamic route navigation, offline file import/extraction/OCR, quiz, results, retake, backup, and update flow (deferred to manual verification per session rules).
- [ ] P0 Physical Safari and iPadOS Add to Home Screen & offline launch verification (requires actual device testing).

## Evidence — 2026-12-14

- Static implementation completed for `src/app/manifest.ts`, `public/sw.js`, `src/lib/pwa/offline-manager.ts`, `src/stores/pwa-store.ts`, `src/components/shared/pwa-lifecycle.tsx`, `src/components/shared/install-bless-dialog.tsx`, upgraded `src/features/settings/offline-screen.tsx`, `src/services/local/local-capability-service.ts`, and `useParams()` dynamic route resilience across `/quiz/[id]`, `/reviewers/[id]`, `/results/[id]`, and `/results/[id]/review`.
- `pnpm typecheck` and `pnpm lint` verification recorded in handoff; production build, browser automation, and device testing intentionally deferred to owner manual verification.
