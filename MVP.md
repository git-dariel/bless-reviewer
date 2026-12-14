# MVP — Offline Study Companion

## Product goal
Import study materials once, prepare trustworthy reviewers locally, practice with immediate feedback, and learn from mistakes. No account, cloud database, or integrated generative AI.

## Core experience
1. Import PDF, DOCX, PNG, JPEG, or TXT; OCR scans locally; correct extracted text.
2. Choose Import a reviewer, Create from study materials, or Create with a template.
3. Classify document structure, extract existing questions and answer keys, or construct questions only from explicit source relationships.
4. Preview and correct unresolved questions before saving. Never guess missing answers or add filler.
5. Practice supported objective questions with stable IDs, deterministic scoring, resume, results, retakes, and mistake practice.
6. Use Reviewer Prompt Builder for optional external preparation. The user manually shares files and re-imports a Study Bloom Reviewer Format v1 PDF or TXT.
7. Manage local documents, reviewers, history, OCR resources, storage, and versioned backups.

## Release gates
- Phase 05 parser, mapping, construction, standardized format, validation, and correction workflows are reviewed with representative fixtures.
- Network inspection confirms imported content is never automatically transmitted.
- Offline shell behavior remains Phase 07; Safari and physical iPad verification remain manual release gates.
- No claims of extraction accuracy, factual verification, performance, or device compatibility without recorded evidence.
