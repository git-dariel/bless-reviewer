# Phase 05 — Hybrid AI and optional server backend
Dependency: document engine and domain contracts.
- [ ] P0 Benchmark local model feasibility on actual iPad A16 Safari/PWA; record OS, model, load, 10/50 generation latency, memory and accuracy. If unavailable, mark blocked and do not advertise offline AI as verified.
- [ ] P1 Select compatible licensed WebLLM model or proven Transformers.js generative alternative; implement worker, explicit download/delete, capability probe and safe memory failure. No fixed model until benchmark.
- [ ] P0 Implement provider router and offline/online/smart policies; offline never transmits and online requires per-job consent.
- [ ] P0 Implement source-grounded batch prompts, count estimation, chunk coverage, structured schemas, stable IDs, reference validation, deduplication, retries and partial-result confirmation.
- [ ] P0 Implement optional Next.js server endpoint and provider adapter; keys server-only; input limits, timeout, sanitized errors and durable rate/cost controls. Disable if not configured.
- [ ] P0 Test prompt injection in imported text, insufficient content, duplicate/invalid output, network loss, cancel and restart, and provider errors.
- [ ] P0 Manual grounded-quality review across all types with known-source fixtures; record failures, do not equate schema validation with truth.

Evidence: pending.
