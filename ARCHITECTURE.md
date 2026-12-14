# Architecture — local-first reviewer engine

## Boundaries
Next.js App Router, TypeScript, Tailwind and shadcn/ui provide the client application. Dexie/IndexedDB stores durable data. PDF.js, Mammoth and Tesseract.js extract local source text. No runtime LLM, inference API, AI route, API key, model cache, WebGPU requirement, or cloud database is permitted.

```mermaid
flowchart TD
  Import[Local import and OCR] --> Classify[Document type determinator]
  Classify --> Standard[Bless Format v1 parser]
  Classify --> Existing[Question and answer-key extraction]
  Standard --> Validate[Unified validation]
  Existing --> Validate
  Validate --> Preview[Preview and manual correction]
  Preview --> DB[(IndexedDB)]
  DB --> Quiz[Quiz and Library history]
```

## Project structure and boundaries

```text
src/
├── app/                   # Next.js App Router routes, layouts, loading/error boundaries
├── components/
│   ├── ui/                # shadcn/ui primitives
│   ├── shared/            # Reusable cross-feature UI (app-shell, page-primitives)
│   └── providers.tsx      # Client-side application providers
├── features/              # Feature-first screens and feature-specific UI/logic
│   ├── home/
│   ├── library/
│   ├── import/
│   ├── reviewers/
│   ├── quiz/
│   ├── results/
│   ├── history/
│   └── settings/
├── engines/
│   ├── document/          # File validation, PDF/DOCX/OCR extraction, normalization, worker client
│   └── reviewer/          # Classification, extraction, analysis, construction, templates, validation
├── application/           # Repository and service contracts
├── domain/                # Core domain models, schemas, and quiz scoring engine
├── services/local/        # Dexie repositories and local browser service implementations
├── lib/
│   ├── db/                # Dexie database schema and versioned migrations
│   ├── backup/            # Versioned backup export/import
│   └── utils.ts           # Shared className utility
├── stores/                # Shared client state (Zustand)
├── workers/               # Web Workers for heavy text processing
└── fixtures/              # Deterministic test fixtures (isolated to automated tests)
```

### Component, naming, and import conventions
- **Server vs. Client Components**: Route files in `src/app/` remain Server Components by default for routing, metadata, and Suspense boundaries. Browser-only APIs (IndexedDB, OCR, workers, Zustand state) live behind `"use client"` boundaries in `src/features/`, `src/components/`, and `src/stores/`.
- **Feature isolation**: Feature-specific components, hooks, and helpers stay inside their `src/features/<feature>/` directory. `src/components/ui/` holds shadcn/ui primitives; `src/components/shared/` holds genuinely reusable cross-feature components.
- **Core engine independence**: `src/engines/document/` and `src/engines/reviewer/` must remain independent of React components and presentation-layer concerns. UI components must not manipulate IndexedDB directly; they go through repositories and stores.
- **Naming**: Use `kebab-case` for files and folders, `PascalCase` for React components and TypeScript types/interfaces, `camelCase` for functions and variables, and `use` prefixes for React hooks.
- **Imports**: Use `@/` path aliases across module boundaries, relative imports for nearby files, and type-only imports (`import type`) where appropriate. Avoid unnecessary barrel files unless defining a clear public boundary.

## Document processing engine
`src/engines/document/` owns file validation, PDF extraction, DOCX extraction, OCR, text normalization, chunking, and worker orchestration (`src/workers/document-text.worker.ts`).

## Reviewer engine
`src/engines/reviewer/` owns classification, stateful extraction, standardized parsing, validation, format templates, and strategy routing. Confidence values describe weighted rule evidence, not statistical probability. Existing questions retain their wording. Missing or conflicting answers remain unresolved.

Answer option uniqueness checks use context-aware identity comparison (`optionIdentityKey`) that preserves programming operators, mathematical/chemical symbols, IP addresses, file extensions, and case-sensitive identifiers while still detecting duplicate natural-language prose options. Validation distinguishes **blocking structural errors** (empty prompt, missing required options/answers, invalid option references, invalid matching pairs, non-positive points, or ambiguous duplicate options) from **non-blocking warnings** (near-duplicates, formatting notes, missing essay rubrics). Users may manually approve non-blocking warnings with explicit `manually_approved` provenance (never misrepresented as automated factual verification), while blocking structural errors must be corrected before reviewer creation.

## Standardized workflow
Bless Reviewer Format v1 (`BLESS_REVIEWER: 1`, with backward compatibility for legacy `STUDY_BLOOM_REVIEWER: 1` documents) is the single contract shared by the parser and template builder. Template guides carry a separate marker (`BLESS_TEMPLATE_GUIDE: 1` / legacy `STUDY_BLOOM_TEMPLATE_GUIDE: 1`) and cannot be imported as completed reviewers. Reviewer Prompt Builder creates local text and selectable-text PDF guides; external navigation is ordinary user-controlled navigation.

## Persistence and compatibility
Records use stable IDs, schema versions, and versioned Dexie migrations. Attempt snapshots remain immutable. Previous genuine reviewers are preserved regardless of how they were created. Migrations must never clear the database. Large parsing and analysis work should move to workers as Phase 05 performance work continues.

## Security and privacy
Imported text is untrusted data. Parsing uses bounded patterns and input limits. Production logs must not contain source text. No source file, prompt, question, result, or telemetry is automatically transmitted. Backup import is versioned and validated before mutation.

## PWA and offline architecture
- **Integration choice**: Bless uses Next.js 16's built-in `src/app/manifest.ts` (`MetadataRoute.Manifest`) paired with a versioned, zero-dependency native Service Worker (`public/sw.js`) and client offline manager (`src/lib/pwa/offline-manager.ts`). `@serwist/next` was not adopted because it relies on webpack plugin hooks incompatible with Next.js 16's default Turbopack pipeline without forcing webpack mode.
- **Versioned caches**: `bless-shell-v1` (static routes and canonical dynamic route shells), `bless-static-v1` (`/_next/static/*` bundles, self-hosted `next/font` `.woff2` files, `/brand/*`, manifest), `bless-doc-assets-v1` (PDF.js worker), and `bless-ocr-assets-v1` (Tesseract.js worker, WASM cores, `eng.traineddata.gz`). Only same-origin `GET` requests are cached; `POST` requests and IndexedDB user data are never cached by the service worker.
- **Dynamic offline routes**: Dynamic route screens (`/modules/[id]`, `/reviewers/[id]`, `/quiz/[id]`, `/results/[id]`, `/results/[id]/review`) resolve IDs via client `useParams()`, allowing the service worker to serve cached canonical route shells (`/quiz/offline`, `/reviewers/offline`, etc.) for unseen locally created IDs without hydration mismatches.
- **Safe updates & eviction**: Waiting service workers never force-reload during active quizzes or document processing; users trigger `SKIP_WAITING` via the update banner or Offline Manager. Clearing app caches removes only `bless-*` Cache Storage entries and never modifies IndexedDB. Safari/iPadOS cache eviction and persistent-storage limits are surfaced honestly in Offline Manager.
