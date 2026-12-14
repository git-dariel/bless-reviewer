import type {
  ClassificationEvidence,
  ClassificationResult,
  DetectedSection,
  DocumentClassification,
} from "../types";
import { isHeading, restoreReviewerLineBreaks } from "../utils/text";

const question = /^(?:\(?\d{1,4}\)?[.)]|question\s+\d+|q\d+)\s+/i;
const option = /^(?:\(?[A-Ha-h]\)?[.)]|\(?\d{1,2}\)?[.)])\s+/;
const answerHeading = /^(?:answer key|correct answers|suggested answers|answer guide|mga sagot)\b/i;
const answerEntry =
  /^(?:\d{1,4}\s*[.)-]\s*)?(?:answer|correct answer|sagot)?\s*:?[ ]*(?:[A-H]|true|false|tama|mali)(?:\b|\s*[,;])/i;

function detectSections(lines: string[]): DetectedSection[] {
  const starts = lines.flatMap((line, index) =>
    isHeading(line) ? [{ line: index, title: line.trim() }] : [],
  );
  return starts.map((entry, index) => ({
    id: `section-${index + 1}`,
    title: entry.title,
    startLine: entry.line + 1,
    endLine: starts[index + 1]?.line ?? lines.length,
  }));
}

export function determineDocumentType(raw: string): ClassificationResult {
  const text = restoreReviewerLineBreaks(raw);
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const evidence: ClassificationEvidence[] = [];
  const warnings: string[] = [];
  const standardized = /^(?:BLESS[_ ]REVIEWER|STUDY[_ ]BLOOM[_ ]REVIEWER)\s*:\s*\d+/im.test(text);
  const guide = /^(?:BLESS_TEMPLATE_GUIDE|STUDY_BLOOM_TEMPLATE_GUIDE)\s*:/im.test(text);
  const questionCount = lines.filter((line) => question.test(line)).length;
  const optionCount = lines.filter((line) => option.test(line)).length;
  const answerHeadings = lines.filter((line) => answerHeading.test(line)).length;
  const answerEntries = lines.filter((line) => answerEntry.test(line)).length;
  const definitionCount = lines.filter((line) => /^[\p{L}][^:\n]{1,70}:\s+\S/u.test(line)).length;
  const slideCount = lines.filter((line) => /^slide\s+\d+/i.test(line)).length;

  let classification: DocumentClassification = "unknown";
  let confidence = 0;
  if (guide) {
    classification = "unknown";
    confidence = 1;
    warnings.push("This is a template guide, not a completed reviewer document.");
    evidence.push({ rule: "template-guide-marker", weight: 100 });
  } else if (standardized) {
    classification = "study_bloom_reviewer";
    confidence = 1;
    evidence.push({ rule: "canonical-format-marker", weight: 100 });
  } else if (
    questionCount >= 3 &&
    optionCount >= questionCount * 2 &&
    (answerHeadings || answerEntries >= 2)
  ) {
    classification = "examination_with_answer_key";
    confidence = Math.min(0.96, 0.55 + questionCount * 0.02 + answerEntries * 0.015);
    evidence.push({ rule: "question-option-answer-key-structure", weight: 70 });
  } else if (questionCount >= 3 && optionCount >= questionCount * 2) {
    classification = "examination_without_answer_key";
    confidence = Math.min(0.9, 0.5 + questionCount * 0.025);
    evidence.push({ rule: "question-option-structure", weight: 55 });
    warnings.push("No reliable answer key was detected. Answers require manual review.");
  } else if (questionCount >= 3) {
    classification = "questionnaire";
    confidence = Math.min(0.8, 0.42 + questionCount * 0.025);
    evidence.push({ rule: "repeated-question-markers", weight: 45 });
  } else if (definitionCount >= 5) {
    classification = "glossary";
    confidence = Math.min(0.86, 0.5 + definitionCount * 0.02);
    evidence.push({ rule: "term-definition-density", weight: 50 });
  } else if (slideCount >= 3) {
    classification = "presentation";
    confidence = Math.min(0.84, 0.5 + slideCount * 0.03);
    evidence.push({ rule: "slide-markers", weight: 48 });
  } else if (lines.length >= 4) {
    classification = lines.some(isHeading) ? "structured_notes" : "textbook";
    confidence = lines.some(isHeading) ? 0.68 : 0.52;
    evidence.push({
      rule: lines.some(isHeading) ? "heading-and-paragraph-structure" : "continuous-prose",
      weight: 35,
    });
  } else {
    warnings.push(
      "The document does not contain enough structure for reliable automatic processing.",
    );
  }

  const strategy =
    classification === "study_bloom_reviewer"
      ? "standardized_template"
      : classification === "examination_with_answer_key" ||
          classification === "examination_without_answer_key" ||
          classification === "questionnaire"
        ? "question_extraction"
        : classification === "unknown"
          ? "manual_review"
          : "question_construction";
  return {
    classification,
    confidence,
    evidence,
    sections: detectSections(lines),
    strategy,
    warnings,
  };
}
