import { determineDocumentType } from "./classifier/document-determinator";
import { parseExamination } from "./extractors/examination-parser";
import { parseStandardizedReviewer } from "./parsers/standardized-reviewer-parser";
import type { ReviewerDocument, ReviewerEngineInput, ReviewerEngineResult } from "./types";
import { validateReviewer } from "./validators/question-validator";

export class ReviewerEngine {
  process(input: ReviewerEngineInput): ReviewerEngineResult {
    const started = performance.now();
    const classification = determineDocumentType(input.text);
    let reviewer: ReviewerDocument;
    if (classification.strategy === "standardized_template")
      reviewer = parseStandardizedReviewer(input.text);
    else if (classification.strategy === "question_extraction")
      reviewer = parseExamination(input.text);
    else
      reviewer = {
        questions: [],
        warnings: classification.warnings,
        errors: [
          "This document does not appear to contain an existing reviewer or Bless Reviewer Format v1 structure. Use Reviewer Prompt Builder to prepare a compatible reviewer.",
        ],
      };
    return {
      classification,
      reviewer: validateReviewer(reviewer),
      strategy: classification.strategy,
      durationMs: Math.round(performance.now() - started),
    };
  }
}
