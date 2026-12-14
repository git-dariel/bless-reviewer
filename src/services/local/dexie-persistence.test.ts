import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { afterEach, describe, expect, it } from "vitest";
import { commitAnswer, createAttempt, setAttemptCursor } from "@/domain/quiz-engine";
import { DATABASE_VERSION, StudyDatabase, toLocalDatabaseError } from "@/lib/db/database";
import { DexieDocumentRepository } from "@/services/local/dexie-document-repository";
import { DexieGenerationJobRepository } from "@/services/local/dexie-job-repository";
import { DexieSettingsRepository } from "@/services/local/dexie-settings-repository";
import { DexieStudyRepository } from "@/services/local/dexie-study-repository";
import { demoQuestions } from "@/fixtures/study-demo";

const databases: StudyDatabase[] = [];

function setup() {
  const database = new StudyDatabase(`persistence-${crypto.randomUUID()}`, {
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  });
  databases.push(database);
  const provider = () => database;
  return {
    database,
    study: new DexieStudyRepository(provider),
    documents: new DexieDocumentRepository(provider),
    jobs: new DexieGenerationJobRepository(provider),
    settings: new DexieSettingsRepository(provider),
  };
}

afterEach(() => databases.splice(0).forEach((database) => database.close()));

describe("Dexie local repositories", () => {
  it("supports module, reviewer, question and attempt CRUD", async () => {
    const { database, study } = setup();
    const timestamp = new Date().toISOString();
    await study.createModule({
      id: "crud-module",
      title: "CRUD Module",
      description: "Local record",
      topicCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      schemaVersion: DATABASE_VERSION,
    });
    await study.renameModule("crud-module", "Renamed Module");
    expect((await study.listModules()).find((item) => item.id === "crud-module")?.title).toBe(
      "Renamed Module",
    );
    await study.createReviewer(
      {
        id: "crud-reviewer",
        moduleId: "crud-module",
        title: "CRUD Reviewer",
        config: {
          questionCount: 1,
          questionTypes: ["mcq"],
          difficulty: "mixed",
        },
        questionRevisionIds: ["crud-revision-1"],
        createdAt: timestamp,
        updatedAt: timestamp,
        schemaVersion: DATABASE_VERSION,
      },
      [{ ...demoQuestions[0], revisionId: "crud-revision-1" }],
    );
    await study.renameReviewer("crud-reviewer", "Renamed Reviewer");
    const reviewer = await study.getReviewer("crud-reviewer");
    expect(reviewer?.title).toBe("Renamed Reviewer");
    if (!reviewer) throw new Error("Reviewer was not created");
    await study.updateQuestion("crud-reviewer", {
      ...reviewer.questions[0],
      prompt: "Updated prompt",
    });
    expect((await study.getReviewer("crud-reviewer"))?.questions[0].prompt).toBe("Updated prompt");
    const attempt = createAttempt({
      id: "crud-attempt",
      reviewerId: reviewer.id,
      reviewerTitle: reviewer.title,
      questions: reviewer.questions,
    });
    await study.saveAttempt(attempt);
    await study.deleteAttempt(attempt.id);
    expect(await study.getAttempt(attempt.id)).toBeUndefined();
    await study.deleteReviewer(reviewer.id);
    expect(await study.getReviewer(reviewer.id)).toBeUndefined();
    await study.deleteModule("crud-module");
    expect(await database.modules.get("crud-module")).toBeUndefined();
  });

  it("seeds once and restores exact unfinished attempt snapshots, answers, order and cursor", async () => {
    const { database, study } = setup();
    await study.seedIfEmpty();
    await study.seedIfEmpty();
    expect(await database.modules.count()).toBe(1);

    let attempt = createAttempt({
      id: "resume-me",
      reviewerId: "networking-50",
      reviewerTitle: "Networking Midterm Review",
      questions: demoQuestions,
      mode: "retake",
      seed: "persistent-order",
    });
    attempt = commitAnswer(attempt, attempt.questions[0].id, "intentionally-wrong");
    attempt = setAttemptCursor(attempt, 2);
    await study.saveAttempt(attempt);

    const reopenedRepository = new DexieStudyRepository(() => database);
    const restored = await reopenedRepository.getAttempt("resume-me");
    expect(restored).toEqual(attempt);
    expect(await database.answers.where("attemptId").equals("resume-me").count()).toBe(1);
    expect((await database.attempts.get("resume-me"))?.optionOrders).toBeDefined();
  });

  it("keeps historical question snapshots after edits and deletes current revisions", async () => {
    const { study } = setup();
    await study.seedIfEmpty();
    const reviewer = await study.getReviewer("networking-50");
    if (!reviewer) throw new Error("Missing seeded reviewer");
    const attempt = createAttempt({
      id: "historical-local",
      reviewerId: reviewer.id,
      reviewerTitle: reviewer.title,
      questions: reviewer.questions,
    });
    await study.saveAttempt(attempt);
    await study.updateQuestion(reviewer.id, { ...reviewer.questions[0], prompt: "Future prompt" });
    await study.deleteQuestion(reviewer.id, reviewer.questions[1].id);
    const historical = await study.getAttempt(attempt.id);
    expect(historical?.questions[0].prompt).toBe(reviewer.questions[0].prompt);
    expect(historical?.questionOrder).toEqual(attempt.questionOrder);
  });

  it("stores document blobs and replaces/deletes their chunks without orphans", async () => {
    const { database, study, documents } = setup();
    await study.seedIfEmpty();
    const timestamp = new Date().toISOString();
    await documents.create({
      id: "uploaded-document",
      moduleId: "networking-fundamentals",
      name: "notes.txt",
      mime: "text/plain",
      size: 5,
      blob: new Blob(["notes"], { type: "text/plain" }),
      extractionStatus: "stored",
      createdAt: timestamp,
      updatedAt: timestamp,
      schemaVersion: DATABASE_VERSION,
    });
    await documents.replaceChunks("uploaded-document", [
      {
        id: "chunk-1",
        documentId: "uploaded-document",
        pageOrSection: "Section 1",
        text: "local text",
        order: 0,
        createdAt: timestamp,
        schemaVersion: DATABASE_VERSION,
      },
    ]);
    expect(await (await documents.get("uploaded-document"))?.blob.text()).toBe("notes");
    const stored = await documents.get("uploaded-document");
    if (!stored) throw new Error("Document was not stored");
    await documents.update({
      ...stored,
      extractionStatus: "pending",
      updatedAt: new Date().toISOString(),
    });
    expect((await documents.get("uploaded-document"))?.extractionStatus).toBe("pending");
    expect(await documents.listChunks("uploaded-document")).toHaveLength(1);
    await documents.delete("uploaded-document");
    expect(await database.chunks.where("documentId").equals("uploaded-document").count()).toBe(0);
  });

  it("persists generation checkpoints and typed settings", async () => {
    const { jobs, settings } = setup();
    const timestamp = new Date().toISOString();
    await jobs.save({
      id: "job-1",
      status: "running",
      targetCount: 20,
      completedCount: 10,
      batch: 1,
      totalBatches: 2,
      moduleId: "networking-fundamentals",
      stage: "Testing",
      validatedQuestions: [],
      warnings: [],
      config: {
        questionCount: 20,
        questionTypes: ["mcq"],
        difficulty: "mixed",
      },
      errors: [],
      createdAt: timestamp,
      updatedAt: timestamp,
      schemaVersion: DATABASE_VERSION,
    });
    await settings.set("feedback", true);
    expect((await jobs.get("job-1"))?.completedCount).toBe(10);
    expect(await settings.get<boolean>("feedback")).toBe(true);
    await jobs.delete("job-1");
    await settings.delete("feedback");
    expect(await jobs.get("job-1")).toBeUndefined();
    expect(await settings.get("feedback")).toBeUndefined();
  });

  it("cascades module deletion through documents, reviewers, attempts and answers", async () => {
    const { database, study } = setup();
    await study.seedIfEmpty();
    await study.deleteModule("networking-fundamentals");
    expect(await database.modules.count()).toBe(0);
    expect(await database.documents.count()).toBe(0);
    expect(await database.reviewers.count()).toBe(0);
    expect(await database.questionRevisions.count()).toBe(0);
    expect(await database.attempts.count()).toBe(0);
    expect(await database.answers.count()).toBe(0);
  });

  it("maps quota failures to a user-safe error", () => {
    const error = toLocalDatabaseError(
      new DOMException("Internal browser detail", "QuotaExceededError"),
      "fallback",
    );
    expect(error.code).toBe("quota");
    expect(error.message).toContain("enough available browser storage");
    expect(error.message).not.toContain("Internal browser detail");
  });
});
