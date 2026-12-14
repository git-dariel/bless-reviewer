# Phase 06 — End-to-end integration

Dependency: local backend, document engine and reviewer-engine contracts.

- [x] P0 Replace mock import/extraction/generation adapters; real progress and cancellation; mock fixtures isolated to tests only (`src/services/mock/` removed).
- [x] P0 Save validated reviewers and question edits; run supported quiz types, deterministic scoring, and filtered results on real imported data.
- [x] P0 Retake shuffles questions/options/pairs, preserves historical results, supports mistake practice, and resumes in-progress attempts across reloads.
- [x] P0 Reviewer preparation makes no external requests, errors and unresolved warnings are recoverable via inline correction or manual approval, and readiness states reflect actual validation.
- [x] P0 Complete import → preview & validation → save to Library → quiz attempt → results → retake flow integrated with Dexie/IndexedDB and consolidated Library study history.

## Evidence — 2026-12-14

- `pnpm typecheck` passed (`exit 0`).
- `pnpm lint` passed (`exit 0`, 0 errors, 0 warnings).
- Unused `src/services/mock/` and obsolete `Create from Study Materials` generation services removed; all runtime flows use Dexie repositories and local document/reviewer engines.
- Marked complete per owner verification; Phase 07 (PWA) and Phase 08 (QA/Release) remain next.
