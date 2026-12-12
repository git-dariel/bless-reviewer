import { describe, expect, it } from "vitest";
import { MockGenerationService } from "@/services/mock/mock-generation-service";

describe("mock generation adapter", () => {
  it("supports progress, cancellation, partial acceptance and retry without an engine", async () => {
    const service = new MockGenerationService();
    const job = await service.start({
      questionCount: 20,
      questionTypes: ["mcq"],
      difficulty: "mixed",
      mode: "smart",
      onlineConsent: false,
    });
    expect(job.status).toBe("running");
    const partial = await service.cancel(job);
    expect(partial.status).toBe("partial");
    expect((await service.acceptPartial(partial)).status).toBe("completed");
    expect((await service.retry({ ...job, status: "failed", error: "sample" })).status).toBe(
      "running",
    );
  });
});
