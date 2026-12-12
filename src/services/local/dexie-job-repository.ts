import type { GenerationJobRepository } from "@/application/contracts";
import type { GenerationJobEntity } from "@/domain/local-data";
import { type StudyDatabase, getDatabase, toLocalDatabaseError } from "@/lib/db/database";

export class DexieGenerationJobRepository implements GenerationJobRepository {
  constructor(private readonly database: () => StudyDatabase = getDatabase) {}

  async get(id: string) {
    return this.database().jobs.get(id);
  }

  async list() {
    return this.database().jobs.orderBy("updatedAt").reverse().toArray();
  }

  async save(job: GenerationJobEntity) {
    try {
      await this.database().jobs.put(structuredClone(job));
    } catch (error) {
      throw toLocalDatabaseError(error, "Unable to checkpoint this local generation job.");
    }
  }

  async delete(id: string) {
    await this.database().jobs.delete(id);
  }
}
