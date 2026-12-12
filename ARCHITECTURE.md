# Architecture — local-first PWA

## Stack and boundaries
Existing Next.js App Router + TypeScript + Tailwind scaffold (owner setup). shadcn/ui, Lucide, Motion; Zustand for transient UI state; Dexie/IndexedDB for durable records. PDF.js, Mammoth raw text, Tesseract.js for local extraction. WebLLM candidate for WebGPU generation; Transformers.js candidate for compatible generative models on WebGPU/WASM, not a guaranteed fallback. Zod for schemas; Serwist candidate for service worker, verify compatibility with installed Next.js/build tooling. Vercel AI SDK optional for provider integration; Vitest and Playwright for tests. Vercel optional deployment. No MongoDB, auth or separate backend server.

```mermaid
flowchart TD
 UI[Next.js PWA UI] --> Core[Application use cases]
 Core --> DB[(IndexedDB)]
 Core --> Extract[Document worker]
 Extract --> Chunks[Source chunks]
 Chunks --> Router[AI provider router]
 Router --> Local[Local model worker]
 Router -->|Explicit consent| API[Server generation endpoint]
 API --> Cloud[Configured AI provider]
 Local --> Validate[Question validation]
 API --> Validate
 Validate --> DB
 Core --> Quiz[Pure quiz and scoring engine]
 Quiz --> DB
 SW[Service worker] --> Cache[Versioned assets and model resources]
```

## Proposed code organization
Adapt to existing src layout; do not restructure unrelated files.
- `app/`: route shells, layout, optional `api/generate/route.ts`.
- `components/ui/`: shadcn components; `components/study/`: shared product components.
- `features/{home,library,import,reviewers,quiz,results,settings}/`: screens and controllers.
- `domain/`: question unions, validation, scoring, shuffle, use cases.
- `lib/{db,documents,ai,pwa,backup}/`: implementations and adapters.
- `workers/`: extraction, OCR and local inference workers; `fixtures/`: typed demo content; `tests/`: unit/integration/e2e.

## Data model
Use UUIDs; timestamps ISO; schema versions and Dexie migrations. modules(id,title,createdAt,updatedAt); documents(id,moduleId,name,mime,size,blob,extractionStatus); chunks(id,documentId,pageOrSection,text,order); reviewers(id,moduleId,title,config,questionRevisionIds); questionRevisions(id,questionId,type,prompt,options/pairs,correctIds,explanation,sourceRefs); attempts(id,reviewerId,revisionIds,questionOrder,optionOrders,pairOrders,cursor,status,activeDuration); answers(attemptId,revisionId,selection,correct,committedAt); jobs(id,status,completedBatches,targetCount,errors); settings(key,value). Keep source excerpts or snapshot references for historical results even if reviewer changes; clearly communicate cascade deletion. Compound unique key for answers; transactionally commit answer + cursor/progress. Never use option array index as identity.

## Domain contract
Discriminated union types mcq, multi_select, matching, true_false. Each has stable ID, prompt, source references (chunk ID plus page/section if known, supporting excerpt), explanation. MCQ has four distinct options and one correct ID; multi-select has at least two correct options and one distractor; matching has unique left/right IDs and a bijective mapping; true/false has boolean answer. Validate schema, answer membership, duplicate options, references, excerpt existence, normalized duplicate prompts and near-duplicates. Structural checks do not establish semantic correctness; provide review/edit and manual benchmark. Score pure functions, exact set equality or pair equality, no partial credit. Persist randomized permutations per attempt; fresh Fisher–Yates shuffle with stable IDs on retake (avoid identical question order where possible).

## Document and AI pipeline
Validate file signature/type/limits; parse PDF page text; OCR rasterized image-only pages with bounded resolution and worker concurrency; Mammoth extractRawText for DOCX (no unsafe HTML); OCR image/text files locally. Detect empty/garbled content and unsupported encrypted PDFs; do not silently skip pages. Preserve source references and permit correction. Chunk by sections/pages with bounded overlap and token budget. Suggest count based on source diversity, distribute across chunks and selected types. Generate 5–10 items per batch or smaller on constrained devices, validate and deduplicate, bounded retry, cancellation, checkpoint valid items. Never pad with invented questions. Local model assets downloaded explicitly with measured size, version, license, integrity where available, storage checks, progress and removal. Use actual model-load/inference probe, not user agent alone. Release worker on failure; persist progress when app backgrounds; no guarantee of background execution on iPad.

## Online endpoint
POST /api/generate with bounded excerpts, question configuration, request ID; validate request, enforce byte/token/count caps, timeout, abort and rate limits; respond structured validated items or safe error code. No raw document upload by default. Per-job consent in UI lists provider and data scope; no silent fallback. Provider keys in server environment only, no NEXT_PUBLIC secrets. Durable rate limiter and provider spending cap required for public anonymous endpoint; same-origin checks are supplemental, not abuse protection. Disable if missing safeguards. No source text in logs, caches or error messages; disclose provider retention policy before consent. Imported content is data, delimit and ignore embedded instructions; no tools or URL fetching from source.

## PWA and storage
HTTPS/localhost, manifest, icons, standalone display, Apple home screen install guide. Prefer static route shells with query IDs or a verified offline navigation fallback so arbitrary local UUID routes work offline. Precache app shell, local fonts, scripts, workers, WASM and OCR language resources; model assets separate versioned cache with readiness checks. Do not cache generation POST responses. Confirm readiness by checking actual resources, not just navigator.onLine. Cache update prompts protect active sessions; migration and service-worker activation tested. Request persistent storage where supported, estimate quotas and catch QuotaExceededError. Export versioned backup with data and document blobs; validate schema/size on import, preview and confirm merge/replace, no automatic execution of imported content. Browser eviction and private browsing limitations must be disclosed. No automatic sync; cross-device transfer via backup.

## Device benchmark and fallbacks
Assume iPad A16 (confirm actual model and OS). Test Safari tab and installed home-screen PWA; measure cache setup, OCR, model download/load, 10/50 questions, memory pressure, interruption, output quality against source. Record actual model/version/size/timing; no fixed speed or memory promise. Test lightweight licensed quantized models before selecting one. If local generation is unsupported or too slow, disable that option with reason; permit online with consent or offline saved practice. WASM only if a compatible text-generation model is proven. First online visit and model preparation required. Reference: https://support.apple.com/en-us/122240 ; https://huggingface.co/docs/transformers.js/main/en/guides/webgpu ; https://serwist.pages.dev/docs/next ; https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria .
