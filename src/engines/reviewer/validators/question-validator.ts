import type { ReviewerDocument, ReviewerQuestionRecord } from "../types";
import { normalizedKey, similarity } from "../utils/text";

export function validateReviewer(reviewer: ReviewerDocument): ReviewerDocument {
  const seenIds = new Set<string>();
  const accepted: ReviewerQuestionRecord[] = [];
  for (const question of reviewer.questions) {
    const warnings = [...question.warnings];
    if (!question.prompt.trim()) warnings.push("Question text is empty.");
    if (seenIds.has(question.originalId)) warnings.push("Question identifier is duplicated.");
    seenIds.add(question.originalId);
    if (
      question.options.length !==
      new Set(question.options.map((option) => normalizedKey(option.text))).size
    )
      warnings.push("Answer options must be unique.");
    if (question.type !== "essay" && !question.answers.length)
      warnings.push("A correct answer is required before scored quiz use.");
    if (
      question.type === "matching" &&
      !question.answers.every((answer) => /^[A-Z0-9]+=\d+$/i.test(answer))
    )
      warnings.push("Matching answers must use LEFT=RIGHT pairs.");
    if (question.type === "essay" && !question.rubric)
      warnings.push("Essay scoring requires a rubric or manual correction.");
    const duplicate = accepted.find(
      (candidate) => similarity(candidate.prompt, question.prompt) >= 0.9,
    );
    if (duplicate) warnings.push(`Near-duplicate of ${duplicate.originalId}.`);
    accepted.push({
      ...question,
      warnings,
      status: warnings.length
        ? question.answers.length || question.type === "essay"
          ? "requires_review"
          : "missing_answer"
        : question.status,
    });
  }
  return { ...reviewer, questions: accepted };
}
