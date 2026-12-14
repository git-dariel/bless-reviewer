# Study Bloom Reviewer Format v1

The canonical machine contract is `src/engines/reviewer/templates/format-specification.ts`. This document explains that contract for people and external tools.

Completed reviewers begin with `STUDY_BLOOM_REVIEWER: 1`, contain metadata and one or more `BEGIN_QUESTION` / `END_QUESTION` blocks, and end with `END_REVIEWER`. Template guides use `STUDY_BLOOM_TEMPLATE_GUIDE: 1` and are rejected as reviewer data.

Required metadata: `TITLE`, `SUBJECT`, `LANGUAGE`, `TOTAL_QUESTIONS`, and `TOTAL_POINTS`. Supported types are `MULTIPLE_CHOICE`, `TRUE_FALSE`, `MULTIPLE_SELECT`, `ENUMERATION`, `MATCHING`, `IDENTIFICATION`, `SHORT_ANSWER`, and `ESSAY`.

Each question requires a unique `ID`, `TYPE`, positive `POINTS`, and `QUESTION`. Objective questions require `ANSWER`. Essays require `RUBRIC`; `SUGGESTED_ANSWER` is optional. Options use `OPTION_A`, `OPTION_B`, and so on. Matching sides use `LEFT_A` and `RIGHT_1`; mappings use `A=1,B=2`. Multiple answers are comma-separated. Repeated `ACCEPTED_ANSWER` fields are allowed.

Long field values continue on following non-marker lines. Literal reserved markers in content must be prefixed with a backslash. Duplicate fields, unknown fields, missing endings, duplicate IDs, invalid mappings, count conflicts, and point conflicts produce validation findings. Unsupported versions are rejected; v1 rules will not be changed incompatibly.

Structural validation confirms format and answer mappings only. It does not prove that externally supplied educational content is factually correct. Users must review the preview before saving. Source references from an external reviewer remain externally supplied unless matched against locally imported material.

The format is intended for single-column, selectable-text PDF or plain text. Image-only text, complex tables, and multi-column layouts are unsupported. Ordinary examinations with separate answer keys use the generic examination parser instead.
