import type { QuestionType } from "@/domain/study";
import { analyzeContent } from "./analyzers/content-analyzer";
import { determineDocumentType } from "./classifier/document-determinator";
import { parseExamination } from "./extractors/examination-parser";
import { constructQuestions } from "./generators/question-constructor";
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
    else if (classification.strategy === "question_construction")
      reviewer = { questions: [], warnings: [], errors: [] };
    else
      reviewer = {
        questions: [],
        warnings: classification.warnings,
        errors: ["The document requires manual classification before processing."],
      };
    return {
      classification,
      reviewer: validateReviewer(reviewer),
      strategy: classification.strategy,
      durationMs: Math.round(performance.now() - started),
    };
  }

  construct(
    input: ReviewerEngineInput,
    types: QuestionType[],
    difficulty: "mixed" | "easy" | "medium" | "hard",
  ) {
    return constructQuestions(analyzeContent(input), types, difficulty);
  }
}
