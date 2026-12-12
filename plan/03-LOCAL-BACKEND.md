# Phase 03 — Local backend and persistence
Dependency: phase 02 contracts.
- [x] P0 Install Dexie; implement versioned IndexedDB schema and migrations; test fresh/upgrade databases.
- [x] P0 Implement repositories, transactional answer saves, immutable question revisions and attempt permutations; reload restores exact state.
- [x] P0 Implement document blob storage, extraction/job checkpoints, settings, cascade deletion confirmation; no orphaned records.
- [x] P0 Implement quota handling, storage estimate, validated versioned backup export/import with merge/replace preview; round-trip test.
- [x] P0 Replace mock storage adapters; verify offline local operations, no account and no mandatory server database.

## Evidence log

### 2026-12-13 — implementation and verification

- Installed Dexie 4.4.7 for runtime IndexedDB access and fake-indexeddb 6.2.9 for isolated tests. No authentication, cloud database, server persistence, extraction, OCR, AI, service worker or PWA dependency was added.
- Added database versions 1 and 2 with explicit indexes and a tested migration. Current tables: modules, documents, chunks, reviewers, questionRevisions, attempts, answers, jobs and settings. Document blobs and large text are stored but not indexed; answers use the compound key `[attemptId+revisionId]`.
- Added separated Dexie study, document, generation-job and settings repositories, a persistent generation wrapper, browser storage service and versioned backup service. The Phase 02 store now seeds once, reloads from IndexedDB, restores unfinished attempts/jobs/configuration and saves quiz changes transactionally.
- Attempts persist immutable question snapshots, revision IDs, question order, option orders, pair-definition orders, cursor, status and timestamps. Answers are committed with stable IDs inside the same transaction as the attempt checkpoint; historical attempts remain unchanged after reviewer edits or deletion.
- Document CRUD stores real browser `Blob` values. Chunk replacement and document, reviewer, attempt and module deletion use transactions; module deletion cascades through documents, chunks, revisions, attempts, answers and related jobs without leaving tested orphans.
- Backup export includes all tables and document blobs in a versioned JSON format. Import validates Zod schemas, size, supported version and relationships before mutation; preview reports counts/duplicates; merge skips duplicates and replace overwrites atomically.
- Storage UI reports `navigator.storage.estimate()`, persistence status and quota percentage where supported, exposes a persistence request, maps quota/database failures to user-safe messages and discloses browser eviction/private-mode limitations.
- Unit/integration verification: `pnpm test` passed 27 tests across seven files. Coverage includes fresh schema creation, v1→v2 migration, CRUD, atomic restoration, immutable history, exact permutations, blobs/chunks, job/settings checkpoints, cascades, quota error mapping, backup round trip, duplicate handling and invalid/future backup rejection.
- Browser verification in the dedicated headless Chrome profile passed all Phase 02 quiz interactions plus IndexedDB persistence: after reload, question 2 and its committed locked answer were restored; the completed result then remained available after stopping and restarting the browser process with the same profile.
- Responsive DOM checks passed at 390x844, 820x1180, 1180x820 and 1440x900 with no document-level horizontal overflow. Quality gates passed: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (17 routes) and `git diff --check`.
- Browser limitation: physical iPad A16/iPadOS Safari was not available. The implementation uses Dexie 4's current Safari workarounds, avoids indexing blobs, catches interrupted/quota failures and treats persistence requests as optional, but Safari eviction, private browsing and background-tab behavior still require real-device verification.
- Phase 04 remains blocked pending owner review and approval.
