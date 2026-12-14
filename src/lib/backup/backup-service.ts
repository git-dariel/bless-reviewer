import { z } from "zod";
import type { BackupService } from "@/application/contracts";
import { questionSchema, reviewerConfigSchema } from "@/domain/schemas";
import type {
  AnswerEntity,
  AttemptEntity,
  BackupPreview,
  ChunkEntity,
  DocumentEntity,
  GenerationJobEntity,
  ModuleEntity,
  QuestionRevisionEntity,
  ReviewerEntity,
  SettingEntity,
} from "@/domain/local-data";
import {
  DATABASE_VERSION,
  LocalDatabaseError,
  type StudyDatabase,
  getDatabase,
  toLocalDatabaseError,
} from "@/lib/db/database";

export const BACKUP_FORMAT = "study-bloom-backup";
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 250 * 1024 * 1024;

const timestamp = z.string().min(1);
const base = { schemaVersion: z.number().int().positive() };
const selectionSchema = z.union([
  z.string(),
  z.array(z.string()),
  z.record(z.string(), z.string()),
]);
const moduleSchema = z.object({
  ...base,
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  topicCount: z.number().int().nonnegative(),
  createdAt: timestamp,
  updatedAt: timestamp,
});
const serializedDocumentSchema = z.object({
  ...base,
  id: z.string().min(1),
  moduleId: z.string().min(1),
  name: z.string().min(1),
  mime: z.string().min(1),
  size: z.number().int().nonnegative(),
  blobBase64: z.string(),
  format: z.enum(["pdf", "docx", "png", "jpeg", "txt", "heic"]).optional(),
  contentHash: z.string().optional(),
  extractionStatus: z.enum(["stored", "pending", "processing", "completed", "cancelled", "failed"]),
  processingProgress: z.number().min(0).max(100).optional(),
  processingStage: z.string().optional(),
  pageCount: z.number().int().positive().optional(),
  extractedText: z.string().optional(),
  sections: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        text: z.string(),
        order: z.number().int().nonnegative(),
        pageNumber: z.number().int().positive().optional(),
      }),
    )
    .optional(),
  topics: z.array(z.string()).optional(),
  processedAt: timestamp.optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
  error: z.string().optional(),
});
const chunkSchema = z.object({
  ...base,
  id: z.string().min(1),
  documentId: z.string().min(1),
  pageOrSection: z.string(),
  documentName: z.string().optional(),
  pageNumber: z.number().int().positive().optional(),
  sectionName: z.string().optional(),
  extractionMethod: z.enum(["embedded-text", "ocr", "plain-text", "docx"]).optional(),
  text: z.string(),
  order: z.number().int().nonnegative(),
  createdAt: timestamp,
});
const reviewerSchema = z.object({
  ...base,
  id: z.string().min(1),
  moduleId: z.string().min(1),
  title: z.string().min(1),
  config: reviewerConfigSchema,
  questionRevisionIds: z.array(z.string().min(1)),
  createdAt: timestamp,
  updatedAt: timestamp,
});
const revisionSchema = z.object({
  ...base,
  id: z.string().min(1),
  questionId: z.string().min(1),
  reviewerId: z.string().min(1),
  question: questionSchema,
  createdAt: timestamp,
});
const attemptSchema = z.object({
  ...base,
  id: z.string().min(1),
  reviewerId: z.string().min(1),
  reviewerTitle: z.string().min(1),
  mode: z.enum(["standard", "retake", "mistakes"]),
  status: z.enum(["in_progress", "completed"]),
  revisionIds: z.array(z.string().min(1)),
  questionSnapshots: z.array(questionSchema),
  questionOrder: z.array(z.string().min(1)),
  optionOrders: z.record(z.string(), z.array(z.string())),
  pairOrders: z.record(z.string(), z.array(z.string())),
  cursor: z.number().int().nonnegative(),
  activeDuration: z.number().nonnegative(),
  createdAt: timestamp,
  updatedAt: timestamp,
  completedAt: timestamp.optional(),
});
const answerSchema = z.object({
  ...base,
  attemptId: z.string().min(1),
  revisionId: z.string().min(1),
  questionId: z.string().min(1),
  selection: selectionSchema,
  correct: z.boolean(),
  committedAt: timestamp,
});
const jobSchema = z.object({
  ...base,
  id: z.string().min(1),
  status: z.enum(["idle", "running", "cancelled", "failed", "partial", "completed"]),
  targetCount: z.number().int().nonnegative(),
  completedCount: z.number().int().nonnegative(),
  batch: z.number().int().nonnegative(),
  totalBatches: z.number().int().nonnegative(),
  error: z.string().optional(),
  moduleId: z.string().default("networking-fundamentals"),
  reviewerId: z.string().optional(),
  stage: z.string().default("Restored job"),
  validatedQuestions: z.array(questionSchema).default([]),
  warnings: z.array(z.string()).default([]),
  consecutiveFailedBatches: z.number().int().nonnegative().optional(),
  chunkFailures: z.record(z.string(), z.number().int().nonnegative()).optional(),
  config: reviewerConfigSchema.default({
    questionCount: 10,
    questionTypes: ["mcq"],
    difficulty: "mixed",
  }),
  errors: z.array(z.string()),
  createdAt: timestamp,
  updatedAt: timestamp,
});
const settingSchema = z.object({
  ...base,
  key: z.string().min(1),
  value: z.unknown(),
  updatedAt: timestamp,
});

const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number().int().positive(),
  databaseVersion: z.number().int().positive(),
  exportedAt: timestamp,
  data: z.object({
    modules: z.array(moduleSchema),
    documents: z.array(serializedDocumentSchema),
    chunks: z.array(chunkSchema),
    reviewers: z.array(reviewerSchema),
    questionRevisions: z.array(revisionSchema),
    attempts: z.array(attemptSchema),
    answers: z.array(answerSchema),
    jobs: z.array(jobSchema),
    settings: z.array(settingSchema),
  }),
});

type ParsedBackup = z.infer<typeof backupSchema>;

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function serializeDocument(document: DocumentEntity) {
  return {
    ...document,
    blobBase64: bytesToBase64(new Uint8Array(await document.blob.arrayBuffer())),
    blob: undefined,
  };
}

function deserializeDocument(document: ParsedBackup["data"]["documents"][number]): DocumentEntity {
  const { blobBase64, ...record } = document;
  return {
    ...record,
    blob: new Blob([base64ToBytes(blobBase64)], { type: document.mime }),
  } as DocumentEntity;
}

function validateRelationships(backup: ParsedBackup) {
  const moduleIds = new Set(backup.data.modules.map((item) => item.id));
  const documentIds = new Set(backup.data.documents.map((item) => item.id));
  const reviewerIds = new Set(backup.data.reviewers.map((item) => item.id));
  const revisionIds = new Set(backup.data.questionRevisions.map((item) => item.id));
  const attemptIds = new Set(backup.data.attempts.map((item) => item.id));
  const failures: string[] = [];
  for (const document of backup.data.documents) {
    if (!moduleIds.has(document.moduleId)) failures.push(`Document ${document.id} has no module`);
  }
  for (const chunk of backup.data.chunks) {
    if (!documentIds.has(chunk.documentId)) failures.push(`Chunk ${chunk.id} has no document`);
  }
  for (const reviewer of backup.data.reviewers) {
    if (!moduleIds.has(reviewer.moduleId)) failures.push(`Reviewer ${reviewer.id} has no module`);
    if (reviewer.questionRevisionIds.some((id) => !revisionIds.has(id))) {
      failures.push(`Reviewer ${reviewer.id} references a missing revision`);
    }
  }
  for (const revision of backup.data.questionRevisions) {
    if (!reviewerIds.has(revision.reviewerId))
      failures.push(`Revision ${revision.id} has no reviewer`);
  }
  for (const attempt of backup.data.attempts) {
    if (!reviewerIds.has(attempt.reviewerId))
      failures.push(`Attempt ${attempt.id} has no reviewer`);
    if (attempt.revisionIds.length !== attempt.questionSnapshots.length) {
      failures.push(`Attempt ${attempt.id} has inconsistent snapshots`);
    }
  }
  for (const answer of backup.data.answers) {
    const attempt = backup.data.attempts.find((item) => item.id === answer.attemptId);
    if (!attemptIds.has(answer.attemptId) || !attempt?.revisionIds.includes(answer.revisionId)) {
      failures.push(`Answer ${answer.attemptId}/${answer.revisionId} has no attempt snapshot`);
    }
  }
  if (failures.length) {
    throw new LocalDatabaseError("invalid_backup", `Backup integrity check failed: ${failures[0]}`);
  }
}

async function parseBackup(file: Blob) {
  if (file.size > MAX_BACKUP_BYTES) {
    throw new LocalDatabaseError(
      "invalid_backup",
      "This backup is larger than the 250 MB safety limit.",
    );
  }
  try {
    const parsed = backupSchema.parse(JSON.parse(await file.text()));
    if (parsed.version > BACKUP_VERSION) {
      throw new LocalDatabaseError(
        "invalid_backup",
        "This backup was created by a newer app version and cannot be safely imported.",
      );
    }
    validateRelationships(parsed);
    return parsed;
  } catch (error) {
    if (error instanceof LocalDatabaseError) throw error;
    throw new LocalDatabaseError(
      "invalid_backup",
      "The selected file is not a valid Study Bloom backup.",
      { cause: error },
    );
  }
}

export class VersionedBackupService implements BackupService {
  constructor(private readonly database: () => StudyDatabase = getDatabase) {}

  async export() {
    const db = this.database();
    const [
      modules,
      documents,
      chunks,
      reviewers,
      questionRevisions,
      attempts,
      answers,
      jobs,
      settings,
    ] = await Promise.all([
      db.modules.toArray(),
      db.documents.toArray(),
      db.chunks.toArray(),
      db.reviewers.toArray(),
      db.questionRevisions.toArray(),
      db.attempts.toArray(),
      db.answers.toArray(),
      db.jobs.toArray(),
      db.settings.toArray(),
    ]);
    const payload = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      databaseVersion: DATABASE_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        modules,
        documents: await Promise.all(documents.map(serializeDocument)),
        chunks,
        reviewers,
        questionRevisions,
        attempts,
        answers,
        jobs,
        settings,
      },
    };
    return new Blob([JSON.stringify(payload)], { type: "application/json" });
  }

  async preview(file: Blob): Promise<BackupPreview> {
    const backup = await parseBackup(file);
    const db = this.database();
    const duplicatePairs = await Promise.all([
      Promise.all(backup.data.modules.map((item) => db.modules.get(item.id))),
      Promise.all(backup.data.documents.map((item) => db.documents.get(item.id))),
      Promise.all(backup.data.reviewers.map((item) => db.reviewers.get(item.id))),
      Promise.all(backup.data.attempts.map((item) => db.attempts.get(item.id))),
    ]);
    return {
      version: backup.version,
      exportedAt: backup.exportedAt,
      bytes: file.size,
      counts: Object.fromEntries(
        Object.entries(backup.data).map(([table, records]) => [table, records.length]),
      ),
      duplicates: {
        modules: duplicatePairs[0].filter(Boolean).length,
        documents: duplicatePairs[1].filter(Boolean).length,
        reviewers: duplicatePairs[2].filter(Boolean).length,
        attempts: duplicatePairs[3].filter(Boolean).length,
      },
    };
  }

  async import(
    file: Blob,
    options: { mode: "merge" | "replace"; duplicates: "skip" | "overwrite" },
  ) {
    const backup = await parseBackup(file);
    const db = this.database();
    const documents = backup.data.documents.map(deserializeDocument);
    try {
      await db.transaction(
        "rw",
        [
          db.modules,
          db.documents,
          db.chunks,
          db.reviewers,
          db.questionRevisions,
          db.attempts,
          db.answers,
          db.jobs,
          db.settings,
        ],
        async () => {
          if (options.mode === "replace") {
            await Promise.all(db.tables.map((table) => table.clear()));
          }
          const put = options.mode === "replace" || options.duplicates === "overwrite";
          const write = async <T>(
            records: T[],
            bulkPut: (values: T[]) => Promise<unknown>,
            existing: (record: T) => Promise<unknown>,
          ) => {
            if (!records.length) return;
            const values: T[] = [];
            if (put) {
              values.push(...records);
            } else {
              for (const record of records) {
                if (!(await existing(record))) values.push(record);
              }
            }
            if (values.length) await bulkPut(values);
          };
          await write(
            backup.data.modules as ModuleEntity[],
            (v) => db.modules.bulkPut(v),
            (v) => db.modules.get(v.id),
          );
          await write(
            documents,
            (v) => db.documents.bulkPut(v),
            (v) => db.documents.get(v.id),
          );
          await write(
            backup.data.chunks as ChunkEntity[],
            (v) => db.chunks.bulkPut(v),
            (v) => db.chunks.get(v.id),
          );
          await write(
            backup.data.reviewers as ReviewerEntity[],
            (v) => db.reviewers.bulkPut(v),
            (v) => db.reviewers.get(v.id),
          );
          await write(
            backup.data.questionRevisions as QuestionRevisionEntity[],
            (v) => db.questionRevisions.bulkPut(v),
            (v) => db.questionRevisions.get(v.id),
          );
          await write(
            backup.data.attempts as AttemptEntity[],
            (v) => db.attempts.bulkPut(v),
            (v) => db.attempts.get(v.id),
          );
          await write(
            backup.data.answers as AnswerEntity[],
            (v) => db.answers.bulkPut(v),
            (v) => db.answers.get([v.attemptId, v.revisionId]),
          );
          await write(
            backup.data.jobs as GenerationJobEntity[],
            (v) => db.jobs.bulkPut(v),
            (v) => db.jobs.get(v.id),
          );
          await write(
            backup.data.settings as SettingEntity[],
            (v) => db.settings.bulkPut(v),
            (v) => db.settings.get(v.key),
          );
        },
      );
    } catch (error) {
      throw toLocalDatabaseError(
        error,
        "The backup could not be restored. No partial import was kept.",
      );
    }
  }
}
