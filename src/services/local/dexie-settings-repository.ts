import type { SettingsRepository } from "@/application/contracts";
import { DATABASE_VERSION, type StudyDatabase, getDatabase } from "@/lib/db/database";

export class DexieSettingsRepository implements SettingsRepository {
  constructor(private readonly database: () => StudyDatabase = getDatabase) {}

  async get<T>(key: string) {
    const setting = await this.database().settings.get(key);
    return setting?.value as T | undefined;
  }

  async set<T>(key: string, value: T) {
    await this.database().settings.put({
      key,
      value: structuredClone(value),
      updatedAt: new Date().toISOString(),
      schemaVersion: DATABASE_VERSION,
    });
  }

  async delete(key: string) {
    await this.database().settings.delete(key);
  }

  async list() {
    return this.database().settings.toArray();
  }
}
