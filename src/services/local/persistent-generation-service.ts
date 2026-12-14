import type { GenerationService, GenerationJobRepository } from "@/application/contracts";
import type { GenerationJobEntity } from "@/domain/local-data";
import type { GenerationJob, ReviewerConfig } from "@/domain/study";
import { DATABASE_VERSION } from "@/lib/db/database";

function toEntity(job: GenerationJob, existing?: GenerationJobEntity): GenerationJobEntity {
  const timestamp = new Date().toISOString();
  return {
    ...job,
    errors: job.error
      ? [...(existing?.errors ?? []).filter((item) => item !== job.error), job.error]
      : (existing?.errors ?? []),
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
    schemaVersion: DATABASE_VERSION,
  };
}

export class PersistentGenerationService implements GenerationService {
  constructor(
    private readonly delegate: GenerationService,
    private readonly repository: GenerationJobRepository,
  ) {}

  private async save(job: GenerationJob) {
    const existing = await this.repository.get(job.id);
    await this.repository.save(toEntity(job, existing));
    return job;
  }

  async start(config: ReviewerConfig, moduleId: string) {
    return this.save(await this.delegate.start(config, moduleId));
  }

  async advance(job: GenerationJob) {
    return this.save(await this.delegate.advance(job));
  }

  async fail(job: GenerationJob, message: string) {
    return this.save(await this.delegate.fail(job, message));
  }

  async cancel(job: GenerationJob) {
    return this.save(await this.delegate.cancel(job));
  }

  async retry(job: GenerationJob) {
    return this.save(await this.delegate.retry(job));
  }

  async acceptPartial(job: GenerationJob) {
    return this.save(await this.delegate.acceptPartial(job));
  }
}
