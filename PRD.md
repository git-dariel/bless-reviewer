# Product requirements document

## Audience and outcomes
Primary persona: student using an iPad to prepare for exams from lecturer modules, screenshots and personal notes. Secondary persona: student on phone/desktop. Reduce manual preparation and make mistakes actionable. Success indicators (targets, not measured results): complete import-to-practice with no account; generate up to 50 distinct valid questions when supported by source; zero scoring discrepancies in test fixtures; resume without lost committed answers; offline practice after cache preparation.

## User stories and acceptance
| ID | Priority | Story | Acceptance |
|---|---|---|---|
| R01 | P0 | Import materials | Multiple files; validate type/size; preview and correct extraction; clear errors, cancel/retry |
| R02 | P0 | Configure reviewer | Mixed types/difficulty defaults; preset/custom count; insufficient-source warning; no false promise |
| R03 | P0 | Generate reviewer | Real progress; source-grounded structured output; deduplication; partial acceptance only on confirmation |
| R04 | P0 | Answer questions | All four types; submit semantics; correct answer and explanation immediately after commit |
| R05 | P0 | Resume | Reload restores attempt, displayed order, committed answers and current position |
| R06 | P0 | Results | Exact score, filters, type breakdown, original answers, explanations and references |
| R07 | P0 | Retake | New attempt with shuffled order and options; historical results unchanged |
| R08 | P0 | Library/history | Search, view, rename, delete and navigate; confirm destructive changes |
| R09 | P0 | Offline | Prepared app launches and supports local content and quizzes without network; capability status truthful |
| R10 | P0 | Privacy | No account; no remote source transfer without informed per-job consent; export/import local backup |
| R11 | P0 | Adaptive UI | Touch-friendly portrait/landscape, phone and desktop; keyboard and screen-reader support |
| R12 | P0 | Online generation | Server-side secret, request limits, cost cap, cancellation and safe failures; disabled if unconfigured |
| R13 | P1 | Offline generation | Model download/delete, capability detection and real-device benchmark; disclose unsupported mode |
| R14 | P1 | Mistake practice | Create new attempt from previous incorrect items without mutating original |

## Business rules
A question counts as one item including matching sets; no partial points. Correct answer IDs are independent of ordering. Score = correct / total × 100; display rounded percentage, retain exact counts. New attempts use immutable question revisions. Edits affect future attempts only. Save answers atomically. No fabricated source pages; use section/chunk references if unavailable. Import limits initially 25 MB/file, 100 MB/module, 200 pages/PDF, configurable after device testing; reject before expensive processing where possible. Do not silently truncate. Suggested count is an estimate, not a guarantee.

## Nonfunctional requirements
WCAG 2.2 AA target, touch targets at least 44 CSS px, reduced motion, no color-only feedback. Avoid main-thread blocking; virtualize large lists and release worker resources. Offline application shell and all needed parsing/OCR assets must be explicitly prepared and verified. Backup is versioned and validated; warn about private content and storage eviction. No source material in logs, telemetry or shared HTTP caches. Online rate limiting must be durable across server instances; disable public generation if no effective budget control.

## Acceptance scenarios
- Student imports a 20-page networking PDF, selects 50 mixed questions; if enough grounded questions exist, receives 50; otherwise sees actual count and choices.
- Student picks DNS instead of DHCP; correct answer and source explanation appear immediately; answer cannot be altered to inflate score.
- Student selects incomplete enumeration: missed correct and selected incorrect options are identified. Matching validates only on submit and shows correct pair mapping.
- Student closes app at question 25, opens offline, resumes at the exact saved position. After results, retakes with new order; old score remains intact.
- Unsupported local model: explain limitation and offer online consent or saved practice; never silently transmit content.
- Storage cleared: restore from user-selected backup; no promise of cross-device automatic sync.
