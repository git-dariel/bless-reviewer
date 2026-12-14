import { describe, expect, it } from "vitest";
import { questionSchema } from "@/domain/schemas";
import { transformReviewerQuestions } from "@/engines/reviewer/application-transformer";
import type { ReviewerQuestionRecord } from "@/engines/reviewer/types";

const records: ReviewerQuestionRecord[] = [
  {
    originalId: "Q1",
    type: "mcq",
    prompt: "Which answer is correct?",
    options: [
      { id: "A", text: "First" },
      { id: "B", text: "Second" },
      { id: "C", text: "Third" },
      { id: "D", text: "Fourth" },
    ],
    answers: ["B"],
    acceptedAnswers: [],
    points: 1,
    provenance: "extracted",
    status: "structurally_validated",
    warnings: [],
  },
  {
    originalId: "Q31",
    type: "essay",
    prompt: "Explain the main idea.",
    options: [],
    answers: [],
    acceptedAnswers: [],
    suggestedAnswer: "A source-supported explanation.",
    rubric: "Award points for accuracy and completeness.",
    points: 5,
    provenance: "extracted",
    status: "structurally_validated",
    warnings: [],
  },
];

describe("reviewer application transformer", () => {
  it("persists objective and essay records without dropping questions", () => {
    const questions = transformReviewerQuestions({
      records,
      reviewerId: "reviewer-test",
      documentName: "reference.pdf",
    });

    expect(questions).toHaveLength(2);
    expect(questions.map((question) => question.type)).toEqual(["mcq", "essay"]);
    expect(questions.every((question) => questionSchema.safeParse(question).success)).toBe(true);
    expect(questions[0].type === "mcq" && questions[0].correctOptionId).toContain("option-2");
    expect(questions[1].type === "essay" && questions[1].points).toBe(5);
  });
});
