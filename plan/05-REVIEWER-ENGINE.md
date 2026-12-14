# Phase 05 — Document Intelligence & Reviewer Engine

Dependency: completed local persistence and document extraction.

- [x] Remove runtime model initialization/fallback from reviewer preparation; replace AI-focused configuration, progress, and Offline Manager UI.
- [x] Add deterministic document classification with evidence, confidence, sections, strategy and warnings.
- [x] Add stateful numbered-question/option extraction and separate answer-key mapping; preserve wording and leave missing/conflicting answers unresolved.
- [x] Add Bless Reviewer Format v1 (`BLESS_REVIEWER: 1`, with backward compatibility for legacy `STUDY_BLOOM_REVIEWER: 1`) marker, parser, template-guide rejection, `TRUE_FALSE` option synthesis, count/point checks, and version rejection.
- [x] Add unified structural validation with context-aware option uniqueness (`optionIdentityKey`), blocking structural errors vs. non-blocking warnings, and near-duplicate detection.
- [x] Add Reviewer Prompt Builder with question count presets/custom, all 8 question types, automatic/custom distribution, selectable-text PDF/text downloads, 5-step onboarding modal, external privacy guidance, and manual links.
- [x] Replace AI-focused Offline Manager with storage, OCR, backup, and offline-state guidance.
- [x] Integrate extracted and standardized reviewer records into the import preview screen with clickable review warnings, issue navigation, inline question editing + immediate revalidation, manual approval with provenance, and Dexie persistence.
- [x] Verify the supplied reference `STS_50_Point_Exam_Scenario_Based_30_MC_20_Essay.pdf`: 8 pages, 30 MCQs, 120 options, 30 mapped answers, 4 essays, 4 suggested-answer guides, a shared rubric, 34 questions and 50 points.

> Note: Standalone *Create from Study Materials* deterministic question construction was removed from product scope. Offline PWA caching and final iPad/Safari release verification are tracked in Phases 07–08.

## Evidence — 2026-12-14

- `pnpm typecheck` passed (`exit 0`).
- `pnpm lint` passed (`exit 0`, 0 errors, 0 warnings).
- Regression tests added in `src/engines/reviewer/reviewer-engine.test.ts` for symbolic C++ operators (`::`, `<<`, `%`, `=`), prose duplicate detection, and standardized `TRUE_FALSE` option synthesis/transformation.
- Owner completed manual browser verification of import preview, reviewer creation, Prompt Builder, and responsive layouts.
