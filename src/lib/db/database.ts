import Dexie, { type DexieOptions, type Table } from "dexie";
import type {
  AnswerEntity,
  AttemptEntity,
  ChunkEntity,
  DocumentEntity,
  GenerationJobEntity,
  ModuleEntity,
  QuestionRevisionEntity,
  ReviewerEntity,
  SettingEntity,
} from "@/domain/local-data";

export const DATABASE_NAME = "study-bloom-local";
export const DATABASE_VERSION = 3;

const versionOneStores = {
  modules: "id,updatedAt",
  documents: "id,moduleId,extractionStatus,createdAt",
  chunks: "id,documentId,[documentId+order]",
  reviewers: "id,moduleId,updatedAt",
  questionRevisions: "id,questionId,reviewerId,createdAt",
  attempts: "id,reviewerId,status,createdAt",
  answers: "[attemptId+revisionId],attemptId,revisionId,correct",
  jobs: "id,status,updatedAt",
  settings: "key",
};

const versionTwoStores = {
  modules: "id,updatedAt",
  documents: "id,moduleId,[moduleId+createdAt],extractionStatus,createdAt",
  chunks: "id,documentId,[documentId+order]",
  reviewers: "id,moduleId,updatedAt",
  questionRevisions: "id,questionId,reviewerId,createdAt",
  attempts: "id,reviewerId,[reviewerId+createdAt],status,createdAt",
  answers: "[attemptId+revisionId],attemptId,revisionId,correct",
  jobs: "id,status,updatedAt,moduleId,reviewerId",
  settings: "key",
};

const versionThreeStores = {
  ...versionTwoStores,
  documents: "id,moduleId,[moduleId+createdAt],extractionStatus,createdAt,contentHash",
};

export class StudyDatabase extends Dexie {
  modules!: Table<ModuleEntity, string>;
  documents!: Table<DocumentEntity, string>;
  chunks!: Table<ChunkEntity, string>;
  reviewers!: Table<ReviewerEntity, string>;
  questionRevisions!: Table<QuestionRevisionEntity, string>;
  attempts!: Table<AttemptEntity, string>;
  answers!: Table<AnswerEntity, [string, string]>;
  jobs!: Table<GenerationJobEntity, string>;
  settings!: Table<SettingEntity, string>;

  constructor(name = DATABASE_NAME, options?: DexieOptions) {
    super(name, options);
    this.version(1).stores(versionOneStores);
    this.version(2)
      .stores(versionTwoStores)
      .upgrade(async (transaction) => {
        const now = new Date().toISOString();
        await Promise.all(
          [
            "modules",
            "documents",
            "chunks",
            "reviewers",
            "questionRevisions",
            "attempts",
            "answers",
            "jobs",
            "settings",
          ].map((tableName) =>
            transaction
              .table(tableName)
              .toCollection()
              .modify((record: Record<string, unknown>) => {
                record.schemaVersion = DATABASE_VERSION;
                if ("updatedAt" in record && !record.updatedAt) record.updatedAt = now;
              }),
          ),
        );
      });
    this.version(3)
      .stores(versionThreeStores)
      .upgrade(async (transaction) => {
        await transaction
          .table("documents")
          .toCollection()
          .modify((record: Record<string, unknown>) => {
            record.schemaVersion = DATABASE_VERSION;
            record.processingProgress = record.extractionStatus === "completed" ? 100 : 0;
          });
        await transaction
          .table("chunks")
          .toCollection()
          .modify((record: Record<string, unknown>) => {
            record.schemaVersion = DATABASE_VERSION;
          });
      });
  }
}

let database: StudyDatabase | undefined;

export function getDatabase() {
  if (typeof indexedDB === "undefined") {
    throw new LocalDatabaseError(
      "unavailable",
      "Local storage is unavailable in this browser context. Try a regular Safari tab instead of private browsing.",
    );
  }
  database ??= new StudyDatabase();
  return database;
}

export class LocalDatabaseError extends Error {
  constructor(
    public readonly code: "unavailable" | "quota" | "blocked" | "invalid_backup" | "unknown",
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "LocalDatabaseError";
  }
}

export function toLocalDatabaseError(error: unknown, fallback: string) {
  if (error instanceof LocalDatabaseError) return error;
  const name = error instanceof Error ? error.name : "";
  if (name === "QuotaExceededError") {
    return new LocalDatabaseError(
      "quota",
      "This device does not have enough available browser storage. Remove unused local files or export a backup before retrying.",
      { cause: error },
    );
  }
  if (name === "DatabaseClosedError" || name === "InvalidStateError") {
    return new LocalDatabaseError(
      "blocked",
      "The local study database was interrupted. Close other tabs for this app and try again.",
      { cause: error },
    );
  }
  return new LocalDatabaseError("unknown", fallback, { cause: error });
}

export { versionOneStores, versionTwoStores, versionThreeStores };
