import type { Question } from "@/domain/study";
import type { ReviewerQuestionRecord } from "@/engines/reviewer/types";

type TransformReviewerQuestionsInput = {
  records: ReviewerQuestionRecord[];
  reviewerId: string;
  documentName: string;
};

const openResponseTypes = new Set(["essay", "enumeration", "identification", "short_answer"]);

function safeId(value: string) {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return normalized || "question";
}

function sourceFor(record: ReviewerQuestionRecord, documentName: string) {
  return {
    document: documentName,
    location: record.source?.trim() || "Imported reviewer",
    excerpt: record.prompt,
  };
}

function answerOptionIds(record: ReviewerQuestionRecord, optionIds: Map<string, string>) {
  return record.answers
    .map((answer) => optionIds.get(answer.trim().toLowerCase()))
    .filter((id): id is string => Boolean(id));
}

export function transformReviewerQuestions({
  records,
  reviewerId,
  documentName,
}: TransformReviewerQuestionsInput): Question[] {
  return records.map((record, index) => {
    const questionId = `${reviewerId}-${safeId(record.originalId)}-${index + 1}`;
    const revisionId = `${questionId}-revision-1`;
    const base = {
      id: questionId,
      revisionId,
      difficulty: record.difficulty ?? "medium",
      prompt: record.prompt.trim(),
      source: sourceFor(record, documentName),
    } as const;

    if (openResponseTypes.has(record.type)) {
      const suggestedAnswer =
        record.suggestedAnswer?.trim() || record.answers.join(", ").trim() || undefined;
      return {
        ...base,
        type: "essay",
        points: record.points,
        suggestedAnswer,
        rubric: record.rubric?.trim() || undefined,
        explanation: suggestedAnswer || record.rubric?.trim() || "Manual scoring required.",
      };
    }

    if (record.type === "matching") {
      throw new Error(`Question ${record.originalId} uses an unsupported matching layout.`);
    }

    const effectiveOptions =
      record.type === "true_false" && !record.options.length
        ? [
            { id: "TRUE", text: "True" },
            { id: "FALSE", text: "False" },
          ]
        : record.options;

    if (!effectiveOptions.length) {
      throw new Error(`Question ${record.originalId} has no answer options.`);
    }

    const options = effectiveOptions.map((option, optionIndex) => ({
      id: `${questionId}-option-${optionIndex + 1}`,
      label: option.text.trim(),
    }));
    const optionIds = new Map<string, string>();
    effectiveOptions.forEach((option, optionIndex) => {
      const applicationId = options[optionIndex].id;
      optionIds.set(option.id.trim().toLowerCase(), applicationId);
      optionIds.set(option.text.trim().toLowerCase(), applicationId);
    });
    const correctOptionIds = answerOptionIds(record, optionIds);
    if (!correctOptionIds.length) {
      throw new Error(`Question ${record.originalId} has no mapped correct answer.`);
    }
    const answerLabels = options
      .filter((option) => correctOptionIds.includes(option.id))
      .map((option) => option.label)
      .join(", ");
    const explanation = record.explanation?.trim() || `Correct answer: ${answerLabels}.`;

    if (record.type === "multi_select") {
      return {
        ...base,
        type: "multi_select",
        options,
        correctOptionIds,
        explanation,
      };
    }

    return {
      ...base,
      type: record.type === "true_false" ? "true_false" : "mcq",
      options,
      correctOptionId: correctOptionIds[0],
      explanation,
    };
  });
}
