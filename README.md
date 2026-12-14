<div align="center">

<img src="./public/brand/bless-icon.svg" alt="Bless" width="84" height="84" />

# Bless

**Your personal offline study companion.**

An iPad-first, local-first Next.js Progressive Web Application that turns imported reviewers and standardized study documents into interactive quizzes — with no accounts, no cloud database, and no integrated generative AI.

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PWA](https://img.shields.io/badge/PWA-Offline_Ready-ECAEC7?style=flat-square&labelColor=612B44)](#offline-and-pwa)
[![License: MIT](https://img.shields.io/badge/License-MIT-A3C4A1?style=flat-square&labelColor=355E3D)](./LICENSE)

</div>

---

## Overview

Bless is built for students who want a calm, distraction-free study workflow on iPad, phone, or desktop. Everything — document extraction, OCR, reviewer validation, quiz scoring, study history, and versioned backups — runs locally in the browser and stays private on your device.

Two focused creation workflows:

- **Import a Reviewer** — Upload an existing examination, questionnaire, or Bless Reviewer Format v1 document (`PDF`, `DOCX`, `PNG`, `JPEG`, `TXT`). Bless preserves original wording, extracts questions and answer keys, flags issues for review, and lets you correct or approve items before saving.
- **Create with a Template** — Use the **Reviewer Prompt Builder** to configure question count, types, custom distribution, difficulty, language, and study preferences. Copy the tailored prompt, download the official **Bless Reviewer Format v1** PDF or text reference, prepare the reviewer manually with your preferred external AI assistant, and import it back into Bless.

---

## Key Features

### Document & Reviewer Engine
- **Local Document Extraction**: Client-side parsing for PDF (`pdfjs-dist`), DOCX (`mammoth`), plain text, and scanned images/PDFs via local English OCR (`tesseract.js`).
- **Bless Reviewer Format v1**: Canonical structured format (`BLESS_REVIEWER: 1`) with full backward compatibility for legacy `STUDY_BLOOM_REVIEWER: 1` documents.
- **Context-Aware Validation**: Preserves technical syntax and programming operators (`::`, `<<`, `%`, `=`, `==`, `!=`, `++`, `--`) during option uniqueness checks while still detecting genuine duplicates.
- **Interactive Import Preview**: Clickable review warnings, issue jump-and-highlight navigation, inline question editing with immediate revalidation, and explicit manual warning approval with provenance.

### Interactive Quiz Experience
- **Supported Question Types**: Multiple choice, True or False, Multiple select, Enumeration, Matching, Identification, Short answer, and Essay practice.
- **Deterministic Scoring & Instant Feedback**: Immediate answer feedback with explanations and source references, question/option shuffling, attempt resume across reloads, retakes, and focused mistake practice.
- **Consolidated Library**: Manage saved reviewers, source modules, and full study history from a single searchable Library.

### Offline-First PWA & Privacy
- **Installable Standalone App**: Native Web App Manifest (`/manifest.webmanifest`) and versioned Service Worker (`/sw.js`) with Chromium install prompts and Safari / iPadOS **Add to Home Screen** guidance.
- **Offline Manager**: Real Cache Storage verification across app shell routes, PDF processing tools, and English OCR resources, plus repair, cache clearing (without touching IndexedDB), and storage quota diagnostics.
- **Unseen Local-ID Offline Routing**: Newly created reviewers, quiz attempts, and results open and reload cleanly while completely offline.
- **Versioned Local Backups**: Export and restore complete IndexedDB snapshots (`bless-backup-YYYY-MM-DD.json`) to move data across devices or origins.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling & UI | Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Lucide Icons |
| Local Persistence | Dexie.js (IndexedDB), Zustand |
| Document & OCR | `pdfjs-dist`, `mammoth`, `tesseract.js`, `@tesseract.js-data/eng` |
| Validation | Zod v4 |
| Offline / PWA | Next.js `manifest.ts`, Versioned Native Service Worker (`public/sw.js`) |
| Testing | Vitest, `fake-indexeddb`, Playwright |

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.9.0`
- **pnpm** `10.x` (`pnpm@10.29.2`)

### Local Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create an optimized production build |
| `pnpm start` | Start the production server |
| `pnpm typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `pnpm lint` | Run ESLint across the repository |
| `pnpm test` | Run Vitest unit and integration tests |
| `pnpm test:e2e` | Run Playwright end-to-end and offline PWA tests |
| `pnpm format` | Format files with Prettier |

---

## Project Structure

```text
bless-workspace/
├── public/
│   ├── brand/                 # Official Bless SVG icons and logos
│   ├── document-assets/       # Local PDF.js worker, Tesseract worker, WASM cores, eng.traineddata.gz
│   └── sw.js                  # Versioned offline Service Worker
├── src/
│   ├── app/                   # Next.js App Router pages, layouts, manifest.ts, globals.css
│   ├── components/
│   │   ├── ui/                # shadcn/ui primitives
│   │   ├── shared/            # AppShell, PageHeading, PwaLifecycle, InstallBlessDialog
│   │   └── providers.tsx      # Client-side store & PWA lifecycle providers
│   ├── features/              # Feature-first screens (home, library, import, reviewers, quiz, results, settings)
│   ├── engines/
│   │   ├── document/          # File validation, PDF/DOCX/OCR extraction, normalization, worker client
│   │   └── reviewer/          # Classification, extraction, standardized parser, templates, validator
│   ├── domain/                # Domain models, Zod schemas, deterministic quiz engine
│   ├── application/           # Repository and service contracts
│   ├── services/local/        # Dexie repositories and local browser services
│   ├── lib/
│   │   ├── db/                # Dexie database schema and versioned migrations
│   │   ├── backup/            # Versioned backup export/restore service
│   │   └── pwa/               # Offline diagnostics and Cache Storage resource manager
│   ├── stores/                # Zustand stores (study-store, pwa-store)
│   └── workers/               # Web Workers for document text extraction
├── tests/
│   └── e2e/                   # Playwright production PWA & offline E2E suite
├── docs/                      # Standardized reviewer format specification
└── plan/                      # Phased implementation checklists (Phases 01–08)
```

---

## Offline and PWA

Bless serves its manifest at `/manifest.webmanifest` and registers `/sw.js` over HTTPS (or `localhost`):

1. Open **Settings -> Offline & storage**.
2. Select **Prepare for offline use** to cache application routes, static bundles, fonts, PDF processing tools, and optional English OCR resources.
3. Install Bless via **Install Bless** on Chromium browsers, or **Share -> Add to Home Screen** in Safari on iPadOS / iOS.
4. Application updates never reload during active quizzes or document processing and never delete IndexedDB records.

---

## Deploying to Vercel

Bless uses Vercel's native Next.js integration with zero required environment variables (`vercel.json` is not required).

| Setting | Value |
| --- | --- |
| Framework Preset | Next.js |
| Package Manager | `pnpm` (auto-detected from `packageManager` and `pnpm-lock.yaml`) |
| Node.js Version | `>= 20.9.0` |
| Build Command | `pnpm build` |
| Output Directory | `.next` (default) |
| Environment Variables | None required |

### Post-deploy & data migration notes

- **Production URL & Social Previews**: Canonical URL is configured as `https://bless-reviewer.vercel.app/` with server-rendered Open Graph / Twitter Card metadata (`src/app/layout.tsx`) and a statically generated 1200×630 PNG preview image (`src/app/opengraph-image.tsx` served at `/opengraph-image`).
- **Origin-scoped local data**: Study data stored on `localhost` or a Vercel preview URL does not automatically transfer to your production domain. Use **Settings -> Export backup** and **Restore** to migrate reviewers, source documents, and quiz history safely between origins.

---

## The Story Behind Bless

Bless started as a personal project built by [Dariel Avila](https://github.com/git-dariel) for his girlfriend to make exam preparation and reviewing learning materials easier, more interactive, and calmer. Because many students face the same challenges when preparing for exams, Bless is shared publicly as an open-source project so anyone can use it and help improve it.

## Contributing

Contributions are welcome from developers, designers, testers, writers, and students — not just code. See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the full 8-step developer workflow, or open an issue on [GitHub](https://github.com/git-dariel/bless-reviewer/issues).

## Documentation

- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — Contribution areas and developer pull request workflow

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Local-first boundaries, engines, persistence, and PWA architecture
- [`DESIGN.md`](./DESIGN.md) — Soft academic pink-first design system, tokens, and responsive rules
- [`MVP.md`](./MVP.md) — Product scope and release gates
- [`PRD.md`](./PRD.md) — Functional and non-functional requirements
- [`docs/STUDY-BLOOM-REVIEWER-FORMAT-V1.md`](./docs/STUDY-BLOOM-REVIEWER-FORMAT-V1.md) — Standardized reviewer format contract
- [`plan/README.md`](./plan/README.md) — Phased implementation progress (Phases 01–08)

## License

Bless is an open-source project licensed under the MIT License.

You are free to use, modify, and distribute the software in accordance with the license terms.

See the [LICENSE](LICENSE) file for more information.

Copyright © 2026 Dariel Valdez Avila.
