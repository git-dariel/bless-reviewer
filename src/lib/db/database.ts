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
export const DATABASE_VERSION = 5;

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

const versionFourStores = { ...versionThreeStores };
const versionFiveStores = { ...versionFourStores };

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
    this.version(4)
      .stores(versionFourStores)
      .upgrade(async (transaction) => {
        await transaction
          .table("jobs")
          .toCollection()
          .modify((record: Record<string, unknown>) => {
            const config = (record.config ?? {}) as Record<string, unknown>;
            record.schemaVersion = DATABASE_VERSION;
            record.moduleId = record.moduleId ?? "networking-fundamentals";
            record.stage = record.stage ?? "Restored local generation job";
            record.validatedQuestions = record.validatedQuestions ?? [];
            record.warnings = record.warnings ?? [
              "This job was restored from an older local schema.",
            ];
            record.config = {
              questionCount: config.questionCount ?? record.targetCount ?? 10,
              questionTypes: config.questionTypes ?? ["mcq"],
              difficulty: config.difficulty ?? "mixed",
            };
            delete record.consentGranted;
          });
        await transaction
          .table("settings")
          .where("key")
          .equals("reviewer-config")
          .modify((record: Record<string, unknown>) => {
            const value = (record.value ?? {}) as Record<string, unknown>;
            record.schemaVersion = DATABASE_VERSION;
            record.value = {
              questionCount: value.questionCount ?? 50,
              questionTypes: value.questionTypes ?? [
                "mcq",
                "multi_select",
                "matching",
                "true_false",
              ],
              difficulty: value.difficulty ?? "mixed",
            };
          });
      });
    this.version(5)
      .stores(versionFiveStores)
      .upgrade(async (transaction) => {
        const reviewerIds = ["networking-50", "osi-20", "services-10"];
        const documentIds = ["doc-1", "doc-2"];
        const attemptIds = ["result-42"];
        const revisionIds = [
          "q-dhcp-purpose-r1",
          "q-transport-features-r1",
          "q-layer-match-r1",
          "q-udp-connection-r1",
          "osi-20-q-dhcp-purpose-r1",
          "osi-20-q-transport-features-r1",
          "services-10-q-dhcp-purpose-r1",
          "services-10-q-transport-features-r1",
        ];
        await transaction.table("chunks").where("documentId").anyOf(documentIds).delete();
        await transaction.table("documents").bulkDelete(documentIds);
        await transaction.table("answers").where("attemptId").anyOf(attemptIds).delete();
        await transaction.table("attempts").bulkDelete(attemptIds);
        await transaction.table("questionRevisions").bulkDelete(revisionIds);
        await transaction.table("reviewers").bulkDelete(reviewerIds);

        const moduleId = "networking-fundamentals";
        const [documents, reviewers, jobs] = await Promise.all([
          transaction.table("documents").where("moduleId").equals(moduleId).count(),
          transaction.table("reviewers").where("moduleId").equals(moduleId).count(),
          transaction.table("jobs").where("moduleId").equals(moduleId).count(),
        ]);
        if (documents + reviewers + jobs === 0) await transaction.table("modules").delete(moduleId);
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

export {
  versionOneStores,
  versionTwoStores,
  versionThreeStores,
  versionFourStores,
  versionFiveStores,
};
