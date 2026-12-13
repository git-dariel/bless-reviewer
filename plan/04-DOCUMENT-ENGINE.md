# Phase 04 — Local document processing
Dependency: local persistence.
- [x] P0 Install compatible PDF.js, Mammoth and Tesseract.js; bundle worker/WASM/language assets locally.
- [x] P0 File type/signature/size/page validation, bounded multi-file queue, cancel and retry; reject malformed/oversized files safely.
- [ ] P0 PDF page extraction and scanned page OCR; test mixed scanned/text PDF, password protection and empty pages.
- [ ] P0 DOCX raw text, PNG/JPEG OCR and TXT extraction; preserve sections; HEIC capability check and conversion guidance.
- [x] P0 Normalize and chunk source with page/section references; edit preview and reprocess invalidated chunks.
- [ ] P0 Verify no network needed after resources prepared, worker responsiveness, memory and cancellation; record fixtures and accuracy limitations.

## Evidence — 2026-12-13

Implemented:

- Added `pdfjs-dist@6.5.438`, `mammoth@1.13.1`, `tesseract.js@7.0.0`, and `@tesseract.js-data/eng@1.0.0` with PDF, OCR worker, WASM, and English trained-data assets served from `public/document-assets`.
- Added format/signature validation, SHA-256 duplicate detection, 25 MB file, 100 MB batch, 20-file batch, and 200-page PDF limits. Import supports multiple documents in the existing module.
- Added PDF embedded-text extraction with per-page references and OCR fallback for pages without enough embedded text; DOCX structured text extraction; UTF-8 TXT extraction; PNG/JPEG OCR; and native HEIC decode capability checks with conversion guidance.
- Added text normalization, deterministic topic/section detection, bounded overlapping chunks, atomic document/chunk persistence, persistent progress/error state, cancellation/retry, and correction-driven chunk rebuilding.
- Connected the approved import, processing, library/module preview, correction, duplicate-error, cancellation, retry, and refresh-restoration flows without redesigning them.

Verified:

- `pnpm test` — 8 files / 37 tests passed. Coverage includes all accepted signatures, malformed/empty/unsupported/duplicate/oversized rejection, mixed PDF text/OCR source metadata, normalization, large bounded chunk output, cancellation, retry, corrections, atomic writes, and reopening IndexedDB with extracted text/chunks intact.
- `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `pnpm format:check` — passed.
- Direct PDF.js fixture — one text PDF page extracted with the expected networking text.
- Mammoth package fixtures — paragraph and list DOCX extraction succeeded; empty DOCX produced no readable content as expected.
- Tesseract representative networking-image fixture — all four expected lines recognized at 92.0 confidence.
- Headless Chromium, 1024×1366 touch viewport — actual TXT, DOCX, PNG OCR, and text-PDF imports completed; no horizontal overflow; duplicate and unsupported files were rejected; corrected DOCX text and rebuilt chunks survived reload. A request audit found no external page requests during local OCR processing.

Blocked / not marked complete:

- A real scanned-PDF and mixed scanned/text-PDF browser fixture, encrypted-PDF fixture, empty-page PDF fixture, JPEG fixture, and native HEIC fixture were not available for end-to-end browser verification. The mixed-page routing and safe error branches are implemented and unit-tested, while image OCR and text PDF extraction were independently verified.
- The Windows browser-control helper and in-app browser were unavailable. Chromium CDP provided responsive UI verification, but physical Safari/iPadOS testing and native HEIC decoding remain unverified. No claim of physical iPad testing is made.
- Tesseract is configured for English only. OCR accuracy depends on scan resolution, orientation, contrast, handwriting, and layout complexity.
- Worker resources are locally bundled and all runtime paths are local, but full offline behavior remains Phase 07 because no service worker/cache is implemented yet.
