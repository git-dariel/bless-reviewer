import { describe, expect, it } from "vitest";
import { questionSchema, reviewerConfigSchema } from "@/domain/schemas";
import { demoQuestions } from "@/fixtures/study-demo";

describe("frontend schemas", () => {
  it("accepts all seeded question types", () => {
    demoQuestions.forEach((question) =>
      expect(questionSchema.safeParse(question).success).toBe(true),
    );
  });

  it("rejects duplicate option IDs", () => {
    const question = structuredClone(demoQuestions[0]);
    if (question.type !== "mcq") throw new Error("Unexpected fixture");
    question.options[1].id = question.options[0].id;
    expect(questionSchema.safeParse(question).success).toBe(false);
  });

  it("validates count, type selection and per-job online consent", () => {
    const base = {
      questionCount: 50,
      questionTypes: ["mcq"] as const,
      difficulty: "mixed" as const,
      mode: "online" as const,
      onlineConsent: false,
    };
    expect(reviewerConfigSchema.safeParse(base).success).toBe(false);
    expect(reviewerConfigSchema.safeParse({ ...base, onlineConsent: true }).success).toBe(true);
    expect(reviewerConfigSchema.safeParse({ ...base, questionCount: 101 }).success).toBe(false);
  });
});
