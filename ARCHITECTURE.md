# Architecture — local-first reviewer engine

## Boundaries
Next.js App Router, TypeScript, Tailwind and shadcn/ui provide the client application. Dexie/IndexedDB stores durable data. PDF.js, Mammoth and Tesseract.js extract local source text. No runtime LLM, inference API, AI route, API key, model cache, WebGPU requirement, or cloud database is permitted.

```mermaid
flowchart TD
  Import[Local import and OCR] --> Classify[Document type determinator]
  Classify --> Standard[Standardized parser]
  Classify --> Existing[Question and answer-key extraction]
  Classify --> Content[Learning-content analysis]
  Content --> Construct[Rule-based question construction]
  Standard --> Validate[Unified validation]
  Existing --> Validate
  Construct --> Validate
  Validate --> Preview[Preview and manual correction]
  Preview --> DB[(IndexedDB)]
  DB --> Quiz[Quiz and history]
```

## Reviewer engine
`src/engines/reviewer/` owns classification, stateful extraction, standardized parsing, educational fact analysis, deterministic construction, validation, format templates, and strategy routing. Confidence values describe weighted rule evidence, not statistical probability. Existing questions retain their wording. Missing or conflicting answers remain unresolved.

Construction currently uses explicit term-definition and acronym relationships. Multiple-choice distractors must be distinct alternatives extracted from the same source; otherwise the item is rejected. True statements quote supported facts. Unsupported types are not filled synthetically.

## Standardized workflow
Study Bloom Reviewer Format v1 is the single contract shared by the parser and template builder. Template guides carry a separate marker and cannot be imported as completed reviewers. Reviewer Prompt Builder creates local text and selectable-text PDF guides; external navigation is ordinary user-controlled navigation.

## Persistence and compatibility
Records use stable IDs, schema versions, and versioned Dexie migrations. Attempt snapshots remain immutable. Previous genuine reviewers are preserved regardless of how they were created. Migrations must never clear the database. Large parsing and analysis work should move to workers as Phase 05 performance work continues.

## Security and privacy
Imported text is untrusted data. Parsing uses bounded patterns and input limits. Production logs must not contain source text. No source file, prompt, question, result, or telemetry is automatically transmitted. Backup import is versioned and validated before mutation.
