import { z } from "zod";

const optionSchema = z.object({ id: z.string().min(1), label: z.string().trim().min(1) });
const sourceReferenceSchema = z.object({
  chunkId: z.string().min(1).optional(),
  document: z.string().trim().min(1),
  location: z.string().trim().min(1),
  excerpt: z.string().trim().min(1),
});

const baseQuestion = {
  id: z.string().min(1),
  revisionId: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  prompt: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
  source: sourceReferenceSchema,
};

const mcqSchema = z.object({
  ...baseQuestion,
  type: z.literal("mcq"),
  options: z.array(optionSchema).length(4),
  correctOptionId: z.string().min(1),
});

const trueFalseSchema = z.object({
  ...baseQuestion,
  type: z.literal("true_false"),
  options: z.array(optionSchema).length(2),
  correctOptionId: z.string().min(1),
});

const multiSelectSchema = z.object({
  ...baseQuestion,
  type: z.literal("multi_select"),
  options: z.array(optionSchema).min(3),
  correctOptionIds: z.array(z.string().min(1)).min(2),
});

const matchingSchema = z.object({
  ...baseQuestion,
  type: z.literal("matching"),
  terms: z.array(optionSchema).min(2),
  definitions: z.array(optionSchema).min(2),
  correctPairs: z.record(z.string(), z.string()),
});

const essaySchema = z.object({
  ...baseQuestion,
  type: z.literal("essay"),
  points: z.number().positive(),
  suggestedAnswer: z.string().trim().min(1).optional(),
  rubric: z.string().trim().min(1).optional(),
});

export const questionSchema = z
  .discriminatedUnion("type", [
    mcqSchema,
    trueFalseSchema,
    multiSelectSchema,
    matchingSchema,
    essaySchema,
  ])
  .superRefine((question, context) => {
    const ensureUnique = (values: string[], path: string) => {
      if (new Set(values).size !== values.length) {
        context.addIssue({ code: "custom", message: "IDs must be unique", path: [path] });
      }
    };

    if (question.type === "matching") {
      const termIds = question.terms.map((item) => item.id);
      const definitionIds = question.definitions.map((item) => item.id);
      ensureUnique(termIds, "terms");
      ensureUnique(definitionIds, "definitions");
      if (
        question.terms.length !== question.definitions.length ||
        Object.keys(question.correctPairs).length !== question.terms.length ||
        !termIds.every((id) => question.correctPairs[id]) ||
        !Object.values(question.correctPairs).every((id) => definitionIds.includes(id))
      ) {
        context.addIssue({
          code: "custom",
          message: "Matching pairs must form a complete bijection",
          path: ["correctPairs"],
        });
      }
      return;
    }

    if (question.type === "essay") return;

    const optionIds = question.options.map((item) => item.id);
    ensureUnique(optionIds, "options");
    const correctIds =
      question.type === "multi_select" ? question.correctOptionIds : [question.correctOptionId];
    if (!correctIds.every((id) => optionIds.includes(id))) {
      context.addIssue({
        code: "custom",
        message: "Correct answers must reference available options",
        path: ["options"],
      });
    }
  });

export const reviewerConfigSchema = z.object({
  questionCount: z.number().int().min(1, "Choose at least one question").max(100),
  questionTypes: z
    .array(z.enum(["mcq", "multi_select", "matching", "true_false", "essay"]))
    .min(1, "Select at least one question type"),
  difficulty: z.enum(["mixed", "easy", "medium", "hard"]),
});

export const moduleNameSchema = z.string().trim().min(2, "Use at least 2 characters").max(80);
