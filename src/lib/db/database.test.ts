import Dexie from "dexie";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { afterEach, describe, expect, it } from "vitest";
import { DATABASE_VERSION, StudyDatabase, versionOneStores } from "@/lib/db/database";

const openDatabases: StudyDatabase[] = [];

function createDatabase(name = `test-${crypto.randomUUID()}`) {
  const database = new StudyDatabase(name, {
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  });
  openDatabases.push(database);
  return database;
}

afterEach(() => {
  openDatabases.splice(0).forEach((database) => database.close());
});

describe("StudyDatabase schema", () => {
  it("creates every local table at the current schema version", async () => {
    const database = createDatabase();
    await database.open();
    expect(database.verno).toBe(DATABASE_VERSION);
    expect(database.tables.map((table) => table.name).sort()).toEqual(
      [
        "answers",
        "attempts",
        "chunks",
        "documents",
        "jobs",
        "modules",
        "questionRevisions",
        "reviewers",
        "settings",
      ].sort(),
    );
    expect(database.answers.schema.primKey.compound).toBe(true);
    expect(database.documents.schema.indexes.map((index) => index.name)).toContain(
      "[moduleId+createdAt]",
    );
    expect(database.documents.schema.indexes.map((index) => index.name)).toContain("contentHash");
  });

  it("upgrades legacy v1 records atomically to the current version", async () => {
    const factory = new IDBFactory();
    const name = `migration-${crypto.randomUUID()}`;
    const legacy = new Dexie(name, { indexedDB: factory, IDBKeyRange });
    legacy.version(1).stores(versionOneStores);
    await legacy.table("modules").add({
      id: "legacy-module",
      title: "Legacy",
      description: "Before migration",
      topicCount: 1,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    legacy.close();

    const database = new StudyDatabase(name, { indexedDB: factory, IDBKeyRange });
    openDatabases.push(database);
    await database.open();
    expect((await database.modules.get("legacy-module"))?.schemaVersion).toBe(DATABASE_VERSION);
    expect(database.verno).toBe(DATABASE_VERSION);
  });
});
