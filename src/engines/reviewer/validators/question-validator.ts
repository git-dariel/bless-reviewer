import type { ReviewerDocument, ReviewerQuestionRecord } from "../types";
import { optionIdentityKey, similarity } from "../utils/text";

export function validateQuestionRecord(
  question: ReviewerQuestionRecord,
  peerQuestions: ReviewerQuestionRecord[],
  seenIds?: Set<string>,
): ReviewerQuestionRecord {
  const blockingErrors: string[] = [];
  const warnings: string[] = [];

  if (!question.prompt.trim()) {
    blockingErrors.push("Question text is empty.");
  }
  if (!Number.isFinite(question.points) || question.points <= 0) {
    blockingErrors.push("Point value must be a positive number.");
  }
  if (seenIds) {
    if (seenIds.has(question.originalId)) {
      warnings.push("Question identifier is duplicated.");
    }
    seenIds.add(question.originalId);
  }

  const requiresOptions = question.type === "mcq" || question.type === "multi_select";
  if (requiresOptions && question.options.length < 2) {
    blockingErrors.push("At least two answer options are required.");
  }

  if (question.options.length > 0) {
    const keyCounts = new Map<string, string[]>();
    for (const option of question.options) {
      const key = optionIdentityKey(option.text);
      const list = keyCounts.get(key) ?? [];
      list.push(option.id);
      keyCounts.set(key, list);
    }
    const duplicateGroups = [...keyCounts.values()].filter((ids) => ids.length > 1);
    if (duplicateGroups.length > 0) {
      const answerSet = new Set(question.answers.map((answer) => answer.trim().toUpperCase()));
      const makesAnswerAmbiguous = duplicateGroups.some((ids) =>
        ids.some((id) => answerSet.has(id.toUpperCase())),
      );
      if (makesAnswerAmbiguous) {
        blockingErrors.push(
          "Duplicate answer options make the correct answer ambiguous. Edit the options to make them distinct.",
        );
      } else {
        warnings.push("Answer options must be unique.");
      }
    }
  }

  if (question.type !== "essay" && !question.answers.length) {
    blockingErrors.push("A correct answer is required before scored quiz use.");
  }

  if (requiresOptions && question.options.length > 0 && question.answers.length > 0) {
    const validOptionKeys = new Set(
      question.options.flatMap((option) => [
        option.id.trim().toUpperCase(),
        option.text.trim().toUpperCase(),
      ]),
    );
    const invalidAnswers = question.answers.filter(
      (answer) => !validOptionKeys.has(answer.trim().toUpperCase()),
    );
    if (invalidAnswers.length > 0) {
      blockingErrors.push(
        `Correct answer references nonexistent option: ${invalidAnswers.join(", ")}.`,
      );
    }
  }

  if (question.type === "true_false" && question.answers.length > 0) {
    const validTfKeys = new Set([
      "TRUE",
      "FALSE",
      ...question.options.flatMap((option) => [
        option.id.trim().toUpperCase(),
        option.text.trim().toUpperCase(),
      ]),
    ]);
    const invalidTf = question.answers.filter(
      (answer) => !validTfKeys.has(answer.trim().toUpperCase()),
    );
    if (invalidTf.length > 0) {
      blockingErrors.push(`True/False answer must be TRUE or FALSE (got ${invalidTf.join(", ")}).`);
    }
  }

  if (
    question.type === "matching" &&
    question.answers.length > 0 &&
    !question.answers.every((answer) => /^[A-Z0-9]+=\d+$/i.test(answer))
  ) {
    blockingErrors.push("Matching answers must use LEFT=RIGHT pairs.");
  }

  if (question.type === "essay" && !question.rubric) {
    warnings.push("Essay scoring requires a rubric or manual correction.");
  }

  const duplicate = peerQuestions.find(
    (candidate) =>
      candidate !== question && similarity(candidate.prompt, question.prompt) >= 0.9,
  );
  if (duplicate) {
    warnings.push(`Near-duplicate of ${duplicate.originalId}.`);
  }

  // Preserve any pre-existing non-duplicate parser warnings that are not generated above
  const allWarnings = [...new Set(warnings)];
  const allBlocking = [...new Set(blockingErrors)];

  let status: ReviewerQuestionRecord["status"];
  if (allBlocking.length > 0) {
    status = "blocking_error";
  } else if (allWarnings.length > 0) {
    const approvedSet = new Set(question.manualApproval?.acknowledgedWarnings ?? []);
    const allAcknowledged =
      Boolean(question.manualApproval) &&
      allWarnings.every((warning) => approvedSet.has(warning));
    status = allAcknowledged ? "manually_approved" : "requires_review";
  } else {
    status =
      question.status === "manually_corrected" ? "manually_corrected" : "structurally_validated";
  }

  return {
    ...question,
    warnings: allWarnings,
    blockingErrors: allBlocking,
    manualApproval: status === "manually_approved" ? question.manualApproval : undefined,
    status,
  };
}

export function validateReviewer(reviewer: ReviewerDocument): ReviewerDocument {
  const seenIds = new Set<string>();
  const accepted: ReviewerQuestionRecord[] = [];
  for (const question of reviewer.questions) {
    accepted.push(validateQuestionRecord(question, accepted, seenIds));
  }
  return { ...reviewer, questions: accepted };
}
