# Study Bloom — local-first study companion

Study Bloom is an iPad-first Next.js PWA for importing learning materials, preparing interactive reviewers, and practicing quizzes without an account. Documents, extracted text, reviewer processing, quiz history, and backups remain in the browser.

Reviewer creation supports three workflows: import an existing examination or reviewer, construct source-supported questions with deterministic rules, or use Reviewer Prompt Builder to create a standardized document with an optional external assistant. External services are never integrated and receive nothing automatically.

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
- `src/domain/`, `src/application/`, `src/services/local/`, `src/lib/` — Domain models, contracts, Dexie repositories, database, and backup services
- `src/stores/` and `src/workers/` — Shared Zustand state and Web Workers
- `public/document-assets/` and `public/brand/` — Local PDF/OCR runtime assets and brand SVGs
