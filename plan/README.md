# Implementation plan

Execute phases in order. Phases 01–04 are approved. Phase 05 implements deterministic document intelligence, reviewer extraction/construction, standardized templates and validation. Phase 06 integrates all supported reviewer types, Phase 07 adds offline PWA behavior, and Phase 08 covers QA/release. Generative AI is not part of the application runtime. Do not advance automatically. P0 = release-critical; P1 = desirable or conditional. Update checklists only after verification and record blocked items and evidence. Read AGENTS.md first.

## Development progress

| Phase | Status | Evidence |
| --- | --- | --- |
| 01 — UI/UX | Approved | Owner approval recorded 2026-12-12; see `01-UI-UX.md`. |
| 02 — Frontend | Approved | Owner approval recorded 2026-12-13; see `02-FRONTEND.md`. |
| 03 — Local backend | Approved | Owner approval recorded 2026-12-13; see `03-LOCAL-BACKEND.md`. |
| 04 — Document engine | Approved | Owner approval recorded in the Phase 05 request; see `04-DOCUMENT-ENGINE.md`. |
| 05 — Document Intelligence & Reviewer Engine | In progress; partial implementation | Deterministic core and prompt/template workflow are implemented where checked; schema, preview/editor, essay and migration work remain blocked or pending. See `05-REVIEWER-ENGINE.md`. |
| 06–08 | Not started | Later phases remain out of scope. |
