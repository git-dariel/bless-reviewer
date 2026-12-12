# MVP — Offline Study Companion (working title)

## Product goal
Help students stop manually rebuilding reviewers. Import notes once, generate source-grounded questions, practice with immediate feedback, learn from mistakes and repeat. Target device: presumed iPad (A16), model and iPadOS version to confirm; support desktop, mobile and Android browsers. No user account, subscription or mandatory cloud database.

## Core experience
1. Home: import materials, resume attempt, recent reviewers and offline readiness.
2. Import one or more PDF (including scanned), DOCX, PNG, JPEG or TXT files from Files/Photos; validate, preview, extract text locally and let user correct extracted text. HEIC is best effort with explicit conversion guidance if unsupported. Combine documents into one module. Show progress, cancel, retry and readable errors.
3. Configure quiz: suggested count based on usable source, presets 10/20/30/50/100 and custom (1–100 initial limit); Mixed default, or select one/multiple types; mixed difficulty default, easy/medium/hard optional. Warn if source cannot support count; never fabricate to meet quota.
4. Generate in small batches; show real progress, cancellation, retries and validated count. Save a usable partial reviewer only with user approval. Preview/edit/delete questionable items before starting or from reviewer details.
5. Practice: multiple choice (4 options, one correct), enumeration (checkbox multi-select), matching (tap term then definition), true/false. Immediate feedback after committing answer; explanation and source page/section. Multi-select and matching require explicit submit. Lock committed answers; previous/next navigation; persist progress; no default timer limit.
6. Results: correct/incorrect counts, percentage, elapsed active time, type breakdown, all/correct/incorrect filter, original user answer, correct answer, source and explanation. All questions equally weighted; multi-select and matching exact match for MVP, per-pair feedback but no partial points. Unanswered attempts remain incomplete; require all answers before final results.
7. Retake: same questions shuffled, options and matching definitions shuffled independently using stable IDs; preserve original attempt. Practice mistakes only; generate a new reviewer separately; resume interrupted attempts.
8. Library: modules, documents, saved reviewers, search, rename, delete with confirmation. History: attempt list, results and revisit. Settings: preferences, offline manager, storage, export/import backups.

## Hybrid AI
Smart mode recommends a supported local engine first; if unavailable or user chooses online, obtain explicit per-job consent before transmitting extracted excerpts. Offline mode never contacts remote generation services. Online mode uses a server-side provider adapter, only when configured and consented. No automatic silent cloud fallback. Local AI requires compatible browser, model and resources downloaded once; generation is not guaranteed on every device. Quiz practice, results, local extraction and saved library must work offline after preparation. First-ever visit needs connectivity. Export backups because browsers may evict storage.

## Release gates
- Fully interactive mock UI first, reviewed on iPad-sized portrait/landscape and mobile/desktop.
- All core workflows integrated without account; offline reload and resume verified after preparation.
- Actual iPad A16 Safari and installed PWA benchmark: model load, memory failure handling, 10/50-question generation timing and grounded quality. If local AI fails, clearly label it unavailable and retain offline practice and optional online generation; do not claim full offline generation.
- No cloud credentials exposed; consent and quota protections tested; correct scoring and shuffle tested for all types.
- No scope expansion into flashcards, sync, AI tutor, spaced repetition, social, payments or native apps until MVP accepted.
