import { describe, expect, it } from "vitest";
import {
  commitAnswer,
  completeAttempt,
  createAttempt,
  createMistakeAttempt,
  createRetake,
  evaluateAnswer,
  scoreAttempt,
} from "@/domain/quiz-engine";
import { demoQuestions } from "@/fixtures/study-demo";

const question = (type: (typeof demoQuestions)[number]["type"]) => {
  const result = demoQuestions.find((item) => item.type === type);
  if (!result) throw new Error(`Missing ${type} fixture`);
  return result;
};

describe("quiz engine", () => {
  it("evaluates correct and wrong multiple-choice answers", () => {
    const item = question("mcq");
    expect(evaluateAnswer(item, "dhcp")).toBe(true);
    expect(evaluateAnswer(item, "dns")).toBe(false);
  });

  it("uses exact set equality for enumeration", () => {
    const item = question("multi_select");
    expect(evaluateAnswer(item, ["handshake", "reliable", "connection"])).toBe(true);
    expect(evaluateAnswer(item, ["reliable", "connection"])).toBe(false);
    expect(evaluateAnswer(item, ["handshake", "reliable", "connection", "no-retry"])).toBe(false);
  });

  it("uses exact pair equality for matching", () => {
    const item = question("matching");
    expect(evaluateAnswer(item, { dns: "names", router: "networks", tcp: "reliable" })).toBe(true);
    expect(evaluateAnswer(item, { dns: "networks", router: "names", tcp: "reliable" })).toBe(false);
  });

  it("evaluates true-or-false answers", () => {
    const item = question("true_false");
    expect(evaluateAnswer(item, "false")).toBe(true);
    expect(evaluateAnswer(item, "true")).toBe(false);
  });

  it("locks committed answers by stable question ID", () => {
    const attempt = createAttempt({
      id: "attempt-lock",
      reviewerId: "reviewer",
      reviewerTitle: "Reviewer",
      questions: demoQuestions,
    });
    const committed = commitAnswer(attempt, demoQuestions[0].id, "dns");
    expect(committed.answers[demoQuestions[0].id].revisionId).toBe(demoQuestions[0].revisionId);
    expect(() => commitAnswer(committed, demoQuestions[0].id, "dhcp")).toThrow("already committed");
  });

  it("calculates exact scores and type breakdowns", () => {
    let attempt = createAttempt({
      id: "attempt-score",
      reviewerId: "reviewer",
      reviewerTitle: "Reviewer",
      questions: demoQuestions,
    });
    attempt = commitAnswer(attempt, demoQuestions[0].id, "dns");
    attempt = commitAnswer(attempt, demoQuestions[1].id, ["connection", "reliable", "handshake"]);
    attempt = commitAnswer(attempt, demoQuestions[2].id, {
      dns: "names",
      router: "networks",
      tcp: "reliable",
    });
    attempt = commitAnswer(attempt, demoQuestions[3].id, "false");
    expect(scoreAttempt(attempt)).toMatchObject({
      correct: 3,
      incorrect: 1,
      total: 4,
      percentage: 75,
    });
    expect(scoreAttempt(attempt).breakdown).toHaveLength(4);
  });

  it("requires all questions before completion", () => {
    const attempt = createAttempt({
      id: "attempt-incomplete",
      reviewerId: "reviewer",
      reviewerTitle: "Reviewer",
      questions: demoQuestions,
    });
    expect(() => completeAttempt(attempt)).toThrow("Every question");
  });

  it("retakes shuffle questions and options without changing stable IDs", () => {
    const source = createAttempt({
      id: "source",
      reviewerId: "reviewer",
      reviewerTitle: "Reviewer",
      questions: demoQuestions,
    });
    const retake = createRetake(source, "retake-seed");
    expect(retake.questionOrder).not.toEqual(source.questionOrder);
    expect(new Set(retake.questionOrder)).toEqual(new Set(source.questionOrder));
    const retakeMcq = retake.questions.find((item) => item.type === "mcq");
    const sourceMcq = source.questions.find((item) => item.type === "mcq");
    if (retakeMcq?.type !== "mcq" || sourceMcq?.type !== "mcq") {
      throw new Error("Missing MCQ fixture");
    }
    expect(new Set(retakeMcq?.options.map((item) => item.id))).toEqual(
      new Set(sourceMcq?.options.map((item) => item.id)),
    );
  });

  it("practice mistakes includes only incorrect revision snapshots", () => {
    let source = createAttempt({
      id: "mistake-source",
      reviewerId: "reviewer",
      reviewerTitle: "Reviewer",
      questions: demoQuestions.slice(0, 2),
    });
    source = commitAnswer(source, demoQuestions[0].id, "dns");
    source = commitAnswer(source, demoQuestions[1].id, ["connection", "reliable", "handshake"]);
    const mistakes = createMistakeAttempt(source, "mistakes");
    expect(mistakes.questions.map((item) => item.id)).toEqual([demoQuestions[0].id]);
    expect(mistakes.questions[0].revisionId).toBe(demoQuestions[0].revisionId);
  });
});
