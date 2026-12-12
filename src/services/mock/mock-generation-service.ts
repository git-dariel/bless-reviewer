import type { GenerationService } from "@/application/contracts";
import { reviewerConfigSchema } from "@/domain/schemas";
import type { GenerationJob, ReviewerConfig } from "@/domain/study";

export class MockGenerationService implements GenerationService {
  async start(config: ReviewerConfig): Promise<GenerationJob> {
    const parsed = reviewerConfigSchema.parse(config);
    return {
      id: `mock-job-${parsed.questionCount}`,
      status: "running",
      targetCount: parsed.questionCount,
      completedCount: Math.min(10, parsed.questionCount),
      batch: 1,
      totalBatches: Math.max(1, Math.ceil(parsed.questionCount / 10)),
      consentGranted: parsed.mode !== "online" || parsed.onlineConsent,
    };
  }

  async advance(job: GenerationJob): Promise<GenerationJob> {
    if (job.status !== "running") return job;
    const completedCount = Math.min(job.targetCount, job.completedCount + 10);
    return {
      ...job,
      completedCount,
      batch: Math.min(job.totalBatches, job.batch + 1),
      status: completedCount === job.targetCount ? "completed" : "running",
    };
  }

  async cancel(job: GenerationJob): Promise<GenerationJob> {
    return { ...job, status: job.completedCount > 0 ? "partial" : "cancelled" };
  }

  async fail(job: GenerationJob, message: string): Promise<GenerationJob> {
    return { ...job, status: "failed", error: message };
  }

  async retry(job: GenerationJob): Promise<GenerationJob> {
    return { ...job, status: "running", error: undefined };
  }

  async acceptPartial(job: GenerationJob): Promise<GenerationJob> {
    return { ...job, status: "completed", targetCount: job.completedCount };
  }
}
