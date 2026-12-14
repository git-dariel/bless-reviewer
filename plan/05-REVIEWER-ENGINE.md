# Phase 05 — Document Intelligence & Reviewer Engine

Dependency: completed local persistence and document extraction.

- [x] Remove runtime model initialization/fallback from reviewer preparation; replace AI-focused configuration, progress, and Offline Manager UI.
- [x] Add deterministic document classification with evidence, confidence, sections, strategy and warnings.
- [x] Add stateful numbered-question/option extraction and separate answer-key mapping; preserve wording and leave missing/conflicting answers unresolved.
- [x] Add Study Bloom Reviewer Format v1 marker, parser, template-guide rejection, count/point checks and version rejection.
- [x] Add lightweight term-definition/acronym analysis and source-supported MCQ/true-false construction with no filler.
- [x] Add unified structural validation and near-duplicate detection for intermediate reviewer records.
- [x] Add Reviewer Prompt Builder with local prompt creation, selectable-text PDF/text downloads, external privacy guidance and manual links.
- [x] Replace AI-focused Offline Manager with storage, OCR, backup, offline-state and obsolete-resource guidance.
- [ ] Integrate generic extracted/standardized reviewer records into a complete preview/editor and persistence flow for every declared question type. BLOCKED: current scored quiz schema supports MCQ, multi-select, matching and true/false only.
- [ ] Add identification, short-answer, enumeration and essay domain schemas, quiz rendering, draft persistence, manual scoring, results and attempt snapshots. BLOCKED: requires a coordinated schema/UI migration beyond the current objective-question contract.
- [ ] Persist classification, detected sections, educational-fact cache, template configurations, provenance, validation status, rubrics and manual scores in a new idempotent Dexie version. BLOCKED: not implemented in this session; no destructive migration was attempted.
- [ ] Move expensive reviewer parsing/analysis to a worker and add cancellation/performance instrumentation for every requested stage.
- [x] Verify the supplied reference `STS_50_Point_Exam_Scenario_Based_30_MC_20_Essay.pdf`: 8 pages, 30 MCQs, 120 options, 30 mapped answers, 4 essays, 4 suggested-answer guides, a shared rubric, 34 questions and 50 points.
- [ ] Manual browser, Safari, actual iPad, PDF download/import, external-provider, responsive, keyboard and comprehensive regression verification. Deferred by the session restrictions.

## Focused evidence — 2026-12-14

- `pnpm typecheck` passed.
- `pnpm lint` passed.
- `pnpm exec vitest run src/engines/reviewer/reviewer-engine.test.ts` passed 5 focused tests covering separate answer keys, missing answers, standardized documents, template-guide rejection, unsupported versions, count conflicts and source-supported construction.
- With `STS_REFERENCE_TEXT_PATH` pointing to the supplied PDF extraction, the focused suite passed 6 tests including the exact 34-question / 50-point reference expectations.
- Scoped Prettier check passed and `git diff --check` reported no whitespace errors.
- Production build, browser automation, smoke tests, performance benchmarks and full test suite were intentionally not run.
