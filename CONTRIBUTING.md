# Contributing to Bless

Thank you for your interest in contributing to **Bless**. Contributions are welcome from developers, designers, testers, technical writers, and students with ideas to make studying better.

## Ways to Contribute

- **Development**: Improve features, fix bugs, optimize performance, and maintain the local-first / offline-first architecture.
- **UI/UX Design**: Improve usability, accessibility, and responsive layouts across mobile, iPad, and desktop.
- **Bug Reports**: Report unexpected behavior, extraction issues, or layout problems via [GitHub Issues](https://github.com/git-dariel/bless-reviewer/issues).
- **Feature Suggestions**: Share ideas that improve the study experience for students.
- **Testing**: Verify Bless across browsers, devices, and real-world document formats.
- **Documentation**: Improve setup instructions, reviewer format documentation, and user guides.

## Before You Start

Please read the core project documentation before making changes:

- [`AGENTS.md`](./AGENTS.md) — Engineering policies, local-first boundaries, and maintenance rules
- [`README.md`](./README.md) — Project overview, scripts, and structure
- [`DESIGN.md`](./DESIGN.md) — Design tokens, typography, and responsive UI standards
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Core engines, persistence, and PWA architecture

Key architectural principles to preserve:

- Keep all document processing, validation, storage, and quiz behavior **local-first and offline-compatible**.
- Do not introduce integrated generative AI, external inference APIs, cloud databases, or mandatory accounts.
- Preserve existing user data, Dexie schema compatibility, and backward compatibility with legacy `STUDY_BLOOM_REVIEWER: 1` documents.

## Developer Workflow

1. **Fork the repository** at [github.com/git-dariel/bless-reviewer](https://github.com/git-dariel/bless-reviewer).
2. **Clone your fork**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/bless-reviewer.git
   cd bless-reviewer
   ```
3. **Install dependencies** (Bless uses `pnpm`):
   ```bash
   pnpm install
   ```
4. **Start the development server**:
   ```bash
   pnpm dev
   ```
5. **Create a feature branch**:
   ```bash
   git checkout -b feat/your-improvement
   ```
6. **Make and verify your changes**:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   ```
7. **Commit and push**:
   ```bash
   git add .
   git commit -m "feat: describe your improvement"
   git push origin feat/your-improvement
   ```
8. **Open a Pull Request** against `git-dariel/bless-reviewer` explaining what changed, why it is useful, how it was verified, and any known limitations.

## Licensing

- Bless is licensed under the [MIT License](./LICENSE).
- By submitting a contribution, you agree that your contribution will be licensed under the project's MIT License and confirm that you have the necessary rights to submit it.
- Third-party dependencies, fonts, icons, and assets retain their respective licenses and attribution notices. Do not relicense third-party code or include copyrighted learning materials without permission.
- The MIT License applies to project-owned software and does not grant rights over user-uploaded study materials or separately licensed assets.
