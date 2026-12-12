import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { afterEach, describe, expect, it } from "vitest";
import { BACKUP_VERSION, VersionedBackupService } from "@/lib/backup/backup-service";
import { StudyDatabase } from "@/lib/db/database";
import { DexieStudyRepository } from "@/services/local/dexie-study-repository";

const databases: StudyDatabase[] = [];

function createEnvironment() {
  const database = new StudyDatabase(`backup-${crypto.randomUUID()}`, {
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  });
  databases.push(database);
  const provider = () => database;
  return {
    database,
    study: new DexieStudyRepository(provider),
    backup: new VersionedBackupService(provider),
  };
}

afterEach(() => databases.splice(0).forEach((database) => database.close()));

describe("versioned backup service", () => {
  it("round-trips every table including document blobs with replace mode", async () => {
    const source = createEnvironment();
    await source.study.seedIfEmpty();
    const exported = await source.backup.export();
    const preview = await source.backup.preview(exported);
    expect(preview.version).toBe(BACKUP_VERSION);
    expect(preview.counts.modules).toBe(1);
    expect(preview.counts.documents).toBe(2);

    const target = createEnvironment();
    await target.backup.import(exported, { mode: "replace", duplicates: "overwrite" });
    expect(await target.database.modules.count()).toBe(1);
    expect(await target.database.answers.count()).toBe(4);
    expect(await (await target.database.documents.get("doc-1"))?.blob.text()).toContain("Phase 04");
  });

  it("previews duplicates and merge-skip preserves existing records", async () => {
    const environment = createEnvironment();
    await environment.study.seedIfEmpty();
    const exported = await environment.backup.export();
    const preview = await environment.backup.preview(exported);
    expect(preview.duplicates.modules).toBe(1);
    await environment.database.modules.update("networking-fundamentals", { title: "Keep me" });
    await environment.backup.import(exported, { mode: "merge", duplicates: "skip" });
    expect((await environment.database.modules.get("networking-fundamentals"))?.title).toBe(
      "Keep me",
    );
  });

  it("rejects future and referentially invalid backups before mutation", async () => {
    const environment = createEnvironment();
    await environment.study.seedIfEmpty();
    const payload = JSON.parse(await (await environment.backup.export()).text()) as {
      version: number;
      data: { documents: Array<{ moduleId: string }> };
    };
    payload.version = BACKUP_VERSION + 1;
    await expect(
      environment.backup.import(new Blob([JSON.stringify(payload)]), {
        mode: "replace",
        duplicates: "overwrite",
      }),
    ).rejects.toThrow("newer app version");
    expect(await environment.database.modules.count()).toBe(1);

    payload.version = BACKUP_VERSION;
    payload.data.documents[0].moduleId = "missing-module";
    await expect(environment.backup.preview(new Blob([JSON.stringify(payload)]))).rejects.toThrow(
      "integrity check failed",
    );
    expect(await environment.database.modules.count()).toBe(1);
  });
});
