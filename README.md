# Bless — local-first study companion

Bless is an iPad-first Next.js PWA for importing existing reviewers, preparing custom prompts for external AI assistants, and practicing interactive quizzes without an account. Documents, extracted text, reviewer processing, study history, and backups remain in the browser.

Reviewer creation supports two workflows: **Import a Reviewer** (existing examination or Bless Reviewer Format v1 document) or **Create with a Template** (Reviewer Prompt Builder with an optional external AI assistant). External services are never integrated and receive nothing automatically.

Navigation uses universal bottom navigation across all device sizes with three primary destinations: **Home**, **Library** (including consolidated study history), and **Settings**.

Use pnpm and follow `AGENTS.md` plus the active phase checklist before changes.

- `MVP.md` — scope and release gates
- `PRD.md` — requirements and acceptance scenarios
- `DESIGN.md` — screen specifications and interactions
- `ARCHITECTURE.md` — local-first implementation contracts and directory structure
- `docs/STUDY-BLOOM-REVIEWER-FORMAT-V1.md` — standardized reviewer contract
- `plan/` — ordered task checklists

## Folder overview

- `src/app/` — Next.js App Router routes, layouts, and route boundaries
- `src/features/` — Feature-first screens (`home`, `library`, `import`, `reviewers`, `quiz`, `results`, `history`, `settings`)
- `src/components/ui/` and `src/components/shared/` — shadcn/ui primitives and reusable cross-feature components
- `src/engines/document/` and `src/engines/reviewer/` — Local document processing and deterministic reviewer engines
- `src/domain/`, `src/application/`, `src/services/local/`, `src/lib/` — Domain models, contracts, Dexie repositories, database, backup, and PWA offline manager (`src/lib/pwa/`)
- `src/stores/` and `src/workers/` — Shared Zustand state (`study-store`, `pwa-store`) and Web Workers
- `public/sw.js`, `public/document-assets/`, and `public/brand/` — Versioned Service Worker, local PDF/OCR runtime assets, and brand SVGs

## Offline & PWA

Bless serves a Web App Manifest at `/manifest.webmanifest` (`src/app/manifest.ts`) and registers `/sw.js` (`public/sw.js`) over HTTPS (or `localhost`). Open **Settings → Offline & storage** to prepare routes, PDF tools, and English OCR resources for offline use, inspect real cache readiness, or view Safari/iPadOS **Add to Home Screen** instructions.
