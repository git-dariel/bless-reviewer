import { describe, expect, it } from "vitest";
import { createAttempt } from "@/domain/quiz-engine";
import { demoQuestions } from "@/fixtures/study-demo";
import { InMemoryStudyRepository } from "@/services/mock/in-memory-study-repository";

describe("in-memory study repository", () => {
  it("renames and deletes modules through the replaceable repository contract", async () => {
    const repository = new InMemoryStudyRepository();
    await repository.renameModule("networking-fundamentals", "Network Systems");
    expect((await repository.listModules())[0].title).toBe("Network Systems");
    await repository.deleteModule("networking-fundamentals");
    expect(await repository.listModules()).toEqual([]);
  });

  it("preserves historical question snapshots after future edits and deletion", async () => {
    const repository = new InMemoryStudyRepository();
    const attempt = createAttempt({
      id: "historical",
      reviewerId: "networking-50",
      reviewerTitle: "Networking Midterm Review",
      questions: demoQuestions,
    });
    await repository.saveAttempt(attempt);
    const reviewer = await repository.getReviewer("networking-50");
    if (!reviewer) throw new Error("Missing reviewer");
    await repository.updateQuestion("networking-50", {
      ...reviewer.questions[0],
      prompt: "Edited future prompt",
    });
    await repository.deleteQuestion("networking-50", reviewer.questions[0].id);
    const historical = await repository.getAttempt("historical");
    expect(historical?.questions[0].prompt).toBe(demoQuestions[0].prompt);
    expect(historical?.questions[0].revisionId).toBe(demoQuestions[0].revisionId);
  });
});
