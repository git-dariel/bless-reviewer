import type { StudyRepository } from "@/application/contracts";
import { commitAnswer, completeAttempt, createAttempt, scoreAttempt } from "@/domain/quiz-engine";
import { moduleNameSchema, questionSchema } from "@/domain/schemas";
import type {
  AnswerEntity,
  AttemptEntity,
  DocumentEntity,
  ModuleEntity,
  QuestionRevisionEntity,
  ReviewerEntity,
} from "@/domain/local-data";
import type {
  CommittedAnswer,
  ModuleRecord,
  Question,
  QuizAttempt,
  ReviewerConfig,
  ReviewerDetail,
  ReviewerSummary,
} from "@/domain/study";
import { demoModule, demoQuestions, demoReviewers } from "@/fixtures/study-demo";
import {
  DATABASE_VERSION,
  type StudyDatabase,
  getDatabase,
  toLocalDatabaseError,
} from "@/lib/db/database";

const clone = <T>(value: T): T => structuredClone(value);
const now = () => new Date().toISOString();

const defaultConfig: ReviewerConfig = {
  questionCount: 50,
  questionTypes: ["mcq", "multi_select", "matching", "true_false"],
  difficulty: "mixed",
  mode: "smart",
  onlineConsent: false,
};

function createId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

function toAttemptEntity(attempt: QuizAttempt): AttemptEntity {
  const optionOrders: Record<string, string[]> = {};
  const pairOrders: Record<string, string[]> = {};
  for (const question of attempt.questions) {
    if (question.type === "matching") {
      pairOrders[question.id] = question.definitions.map((item) => item.id);
    } else {
      optionOrders[question.id] = question.options.map((item) => item.id);
    }
  }
  return {
    id: attempt.id,
    reviewerId: attempt.reviewerId,
    reviewerTitle: attempt.reviewerTitle,
    mode: attempt.mode,
    status: attempt.status,
    revisionIds: attempt.questions.map((question) => question.revisionId),
    questionSnapshots: clone(attempt.questions),
    questionOrder: [...attempt.questionOrder],
    optionOrders,
    pairOrders,
    cursor: attempt.cursor,
    activeDuration: 0,
    createdAt: attempt.createdAt,
    updatedAt: now(),
    completedAt: attempt.completedAt,
    schemaVersion: DATABASE_VERSION,
  };
}

function toAnswerEntities(attempt: QuizAttempt): AnswerEntity[] {
  return Object.values(attempt.answers).map((answer) => ({
    attemptId: attempt.id,
    revisionId: answer.revisionId,
    questionId: answer.questionId,
    selection: clone(answer.selection),
    correct: answer.correct,
    committedAt: answer.committedAt,
    schemaVersion: DATABASE_VERSION,
  }));
}

function fromAttemptEntity(entity: AttemptEntity, answers: AnswerEntity[]): QuizAttempt {
  const answerMap = Object.fromEntries(
    answers.map((answer) => [
      answer.questionId,
      {
        questionId: answer.questionId,
        revisionId: answer.revisionId,
        selection: clone(answer.selection),
        correct: answer.correct,
        committedAt: answer.committedAt,
      } satisfies CommittedAnswer,
    ]),
  );
  return {
    id: entity.id,
    reviewerId: entity.reviewerId,
    reviewerTitle: entity.reviewerTitle,
    mode: entity.mode,
    status: entity.status,
    questions: clone(entity.questionSnapshots),
    questionOrder: [...entity.questionOrder],
    cursor: entity.cursor,
    answers: answerMap,
    createdAt: entity.createdAt,
    completedAt: entity.completedAt,
  };
}

function historicalAttempt() {
  let attempt = createAttempt({
    id: "result-42",
    reviewerId: "networking-50",
    reviewerTitle: "Networking Midterm Review",
    questions: demoQuestions,
    createdAt: "2026-12-12T08:00:00.000Z",
  });
  attempt = commitAnswer(attempt, demoQuestions[0].id, "dns", "2026-12-12T08:01:00.000Z");
  attempt = commitAnswer(
    attempt,
    demoQuestions[1].id,
    demoQuestions[1].type === "multi_select" ? demoQuestions[1].correctOptionIds : [],
    "2026-12-12T08:02:00.000Z",
  );
  attempt = commitAnswer(
    attempt,
    demoQuestions[2].id,
    demoQuestions[2].type === "matching" ? demoQuestions[2].correctPairs : {},
    "2026-12-12T08:03:00.000Z",
  );
  attempt = commitAnswer(attempt, demoQuestions[3].id, "false", "2026-12-12T08:04:00.000Z");
  return completeAttempt(attempt, "2026-12-12T08:05:00.000Z");
}

export class DexieStudyRepository implements StudyRepository {
  constructor(private readonly database: () => StudyDatabase = getDatabase) {}

  async createModule(moduleRecord: ModuleEntity) {
    await this.database().modules.add(structuredClone(moduleRecord));
  }

  async seedIfEmpty() {
    const db = this.database();
    if ((await db.modules.count()) > 0) return;
    const timestamp = now();
    const moduleEntity: ModuleEntity = {
      id: demoModule.id,
      title: demoModule.title,
      description: demoModule.description,
      topicCount: demoModule.topics.length,
      createdAt: timestamp,
      updatedAt: timestamp,
      schemaVersion: DATABASE_VERSION,
    };
    const reviewers: ReviewerEntity[] = demoReviewers.map((reviewer) => ({
      id: reviewer.id,
      moduleId: demoModule.id,
      title: reviewer.title,
      config: { ...defaultConfig, questionCount: reviewer.questionCount },
      questionRevisionIds:
        reviewer.id === "networking-50"
          ? demoQuestions.map((question) => question.revisionId)
          : demoQuestions.slice(0, 2).map((question) => `${reviewer.id}-${question.revisionId}`),
      createdAt: timestamp,
      updatedAt: timestamp,
      schemaVersion: DATABASE_VERSION,
    }));
    const revisions: QuestionRevisionEntity[] = reviewers.flatMap((reviewer) => {
      const questions = reviewer.id === "networking-50" ? demoQuestions : demoQuestions.slice(0, 2);
      return questions.map((question) => {
        const revisionId =
          reviewer.id === "networking-50"
            ? question.revisionId
            : `${reviewer.id}-${question.revisionId}`;
        return {
          id: revisionId,
          questionId: question.id,
          reviewerId: reviewer.id,
          question: { ...clone(question), revisionId },
          createdAt: timestamp,
          schemaVersion: DATABASE_VERSION,
        };
      });
    });
    const attempt = historicalAttempt();
    const documents: DocumentEntity[] = demoModule.documents.map((document) => {
      const mime = document.name.endsWith(".pdf") ? "application/pdf" : "text/plain";
      const blob = new Blob(["Sample placeholder. Document extraction begins in Phase 04."], {
        type: mime,
      });
      return {
        id: document.id,
        moduleId: demoModule.id,
        name: document.name,
        mime,
        size: blob.size,
        blob,
        extractionStatus: "stored",
        createdAt: timestamp,
        updatedAt: timestamp,
        schemaVersion: DATABASE_VERSION,
      };
    });
    await db.transaction(
      "rw",
      [db.modules, db.documents, db.reviewers, db.questionRevisions, db.attempts, db.answers],
      async () => {
        await db.modules.add(moduleEntity);
        await db.documents.bulkAdd(documents);
        await db.reviewers.bulkAdd(reviewers);
        await db.questionRevisions.bulkAdd(revisions);
        await db.attempts.add(toAttemptEntity(attempt));
        await db.answers.bulkAdd(toAnswerEntities(attempt));
      },
    );
  }

  async listModules(): Promise<ModuleRecord[]> {
    try {
      const db = this.database();
      const modules = await db.modules.orderBy("updatedAt").reverse().toArray();
      return Promise.all(
        modules.map(async (moduleRecord) => ({
          id: moduleRecord.id,
          title: moduleRecord.title,
          description: moduleRecord.description,
          documentCount: await db.documents.where("moduleId").equals(moduleRecord.id).count(),
          topicCount: moduleRecord.topicCount,
          updatedLabel: "Recently",
        })),
      );
    } catch (error) {
      throw toLocalDatabaseError(error, "Unable to read the local module library.");
    }
  }

  async listReviewers(): Promise<ReviewerSummary[]> {
    const db = this.database();
    const [reviewers, modules, attempts] = await Promise.all([
      db.reviewers.orderBy("updatedAt").reverse().toArray(),
      db.modules.toArray(),
      this.listAttempts(),
    ]);
    const moduleTitles = new Map(modules.map((item) => [item.id, item.title]));
    return reviewers.map((reviewer) => {
      const latest = attempts
        .filter((attempt) => attempt.reviewerId === reviewer.id && attempt.status === "completed")
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
      return {
        id: reviewer.id,
        title: reviewer.title,
        moduleTitle: moduleTitles.get(reviewer.moduleId) ?? "Deleted module",
        questionCount: reviewer.config.questionCount,
        latestScore: latest ? scoreAttempt(latest).percentage : undefined,
        updatedLabel: "Recently",
      };
    });
  }

  async createReviewer(reviewer: ReviewerEntity, questions: Question[]) {
    if (questions.length !== reviewer.questionRevisionIds.length) {
      throw new Error("Reviewer revisions and questions must have the same length");
    }
    const db = this.database();
    if (!(await db.modules.get(reviewer.moduleId))) throw new Error("Module not found");
    const revisions = questions.map((question, index) => {
      const revisionId = reviewer.questionRevisionIds[index];
      const parsed = questionSchema.parse({ ...clone(question), revisionId }) as Question;
      return {
        id: revisionId,
        questionId: parsed.id,
        reviewerId: reviewer.id,
        question: parsed,
        createdAt: now(),
        schemaVersion: DATABASE_VERSION,
      } satisfies QuestionRevisionEntity;
    });
    await db.transaction("rw", [db.reviewers, db.questionRevisions], async () => {
      await db.reviewers.add(structuredClone(reviewer));
      if (revisions.length) await db.questionRevisions.bulkAdd(revisions);
    });
  }

  async getReviewer(id: string): Promise<ReviewerDetail | undefined> {
    const db = this.database();
    const reviewer = await db.reviewers.get(id);
    if (!reviewer) return undefined;
    const [moduleRecord, revisions] = await Promise.all([
      db.modules.get(reviewer.moduleId),
      db.questionRevisions.bulkGet(reviewer.questionRevisionIds),
    ]);
    return {
      id: reviewer.id,
      moduleId: reviewer.moduleId,
      title: reviewer.title,
      moduleTitle: moduleRecord?.title ?? "Deleted module",
      questionCount: reviewer.config.questionCount,
      updatedLabel: "Recently",
      questions: revisions
        .filter((item): item is QuestionRevisionEntity => Boolean(item))
        .map((item) => clone(item.question)),
    };
  }

  async renameReviewer(id: string, title: string) {
    const parsedTitle = moduleNameSchema.parse(title);
    if (!(await this.database().reviewers.update(id, { title: parsedTitle, updatedAt: now() }))) {
      throw new Error("Reviewer not found");
    }
  }

  async renameModule(id: string, title: string): Promise<ModuleRecord> {
    const db = this.database();
    const parsedTitle = moduleNameSchema.parse(title);
    const moduleRecord = await db.modules.get(id);
    if (!moduleRecord) throw new Error("Module not found");
    await db.modules.update(id, { title: parsedTitle, updatedAt: now() });
    return {
      id,
      title: parsedTitle,
      description: moduleRecord.description,
      documentCount: await db.documents.where("moduleId").equals(id).count(),
      topicCount: moduleRecord.topicCount,
      updatedLabel: "Just now",
    };
  }

  async deleteModule(id: string) {
    const db = this.database();
    const moduleRecord = await db.modules.get(id);
    if (!moduleRecord) throw new Error("Module not found");
    const documents = await db.documents.where("moduleId").equals(id).primaryKeys();
    const reviewers = await db.reviewers.where("moduleId").equals(id).primaryKeys();
    const attempts = (await db.attempts.toArray())
      .filter((attempt) => reviewers.includes(attempt.reviewerId))
      .map((attempt) => attempt.id);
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
      ],
      async () => {
        await db.chunks.where("documentId").anyOf(documents).delete();
        await db.documents.bulkDelete(documents);
        await db.answers.where("attemptId").anyOf(attempts).delete();
        await db.attempts.bulkDelete(attempts);
        await db.questionRevisions.where("reviewerId").anyOf(reviewers).delete();
        await db.jobs.where("moduleId").equals(id).delete();
        await db.reviewers.bulkDelete(reviewers);
        await db.modules.delete(id);
      },
    );
  }

  async updateQuestion(reviewerId: string, question: Question) {
    const db = this.database();
    const reviewer = await db.reviewers.get(reviewerId);
    if (!reviewer) throw new Error("Reviewer not found");
    const currentRevisions = await db.questionRevisions.bulkGet(reviewer.questionRevisionIds);
    const currentIndex = currentRevisions.findIndex(
      (revision) => revision?.questionId === question.id,
    );
    if (currentIndex < 0) throw new Error("Question not found");
    const revisionId = createId(`${question.id}-revision`);
    const revision = questionSchema.parse({ ...clone(question), revisionId }) as Question;
    const nextIds = [...reviewer.questionRevisionIds];
    nextIds[currentIndex] = revisionId;
    await db.transaction("rw", [db.reviewers, db.questionRevisions], async () => {
      await db.questionRevisions.add({
        id: revisionId,
        questionId: question.id,
        reviewerId,
        question: revision,
        createdAt: now(),
        schemaVersion: DATABASE_VERSION,
      });
      await db.reviewers.update(reviewerId, { questionRevisionIds: nextIds, updatedAt: now() });
    });
    return clone(revision);
  }

  async deleteQuestion(reviewerId: string, questionId: string) {
    const db = this.database();
    const reviewer = await db.reviewers.get(reviewerId);
    if (!reviewer) throw new Error("Reviewer not found");
    const revisions = await db.questionRevisions.where("reviewerId").equals(reviewerId).toArray();
    const target = revisions.find(
      (revision) =>
        revision.questionId === questionId && reviewer.questionRevisionIds.includes(revision.id),
    );
    if (!target) throw new Error("Question not found");
    await db.reviewers.update(reviewerId, {
      questionRevisionIds: reviewer.questionRevisionIds.filter((id) => id !== target.id),
      updatedAt: now(),
    });
    const referenced = await db.attempts
      .filter((attempt) => attempt.revisionIds.includes(target.id))
      .count();
    if (!referenced) await db.questionRevisions.delete(target.id);
  }

  async deleteReviewer(id: string) {
    const db = this.database();
    const attempts = await db.attempts.where("reviewerId").equals(id).primaryKeys();
    await db.transaction(
      "rw",
      [db.reviewers, db.questionRevisions, db.attempts, db.answers, db.jobs],
      async () => {
        await db.answers.where("attemptId").anyOf(attempts).delete();
        await db.attempts.bulkDelete(attempts);
        await db.questionRevisions.where("reviewerId").equals(id).delete();
        await db.jobs.where("reviewerId").equals(id).delete();
        await db.reviewers.delete(id);
      },
    );
  }

  async getAttempt(id: string) {
    const db = this.database();
    const entity = await db.attempts.get(id);
    if (!entity) return undefined;
    const answers = await db.answers.where("attemptId").equals(id).toArray();
    return fromAttemptEntity(entity, answers);
  }

  async listAttempts() {
    const db = this.database();
    const entities = await db.attempts.orderBy("createdAt").reverse().toArray();
    return Promise.all(
      entities.map(async (entity) =>
        fromAttemptEntity(entity, await db.answers.where("attemptId").equals(entity.id).toArray()),
      ),
    );
  }

  async saveAttempt(attempt: QuizAttempt) {
    const db = this.database();
    try {
      await db.transaction("rw", [db.attempts, db.answers], async () => {
        await db.attempts.put(toAttemptEntity(attempt));
        await db.answers.where("attemptId").equals(attempt.id).delete();
        const answers = toAnswerEntities(attempt);
        if (answers.length) await db.answers.bulkPut(answers);
      });
    } catch (error) {
      throw toLocalDatabaseError(error, "Unable to save quiz progress on this device.");
    }
  }

  async deleteAttempt(id: string) {
    const db = this.database();
    await db.transaction("rw", [db.attempts, db.answers], async () => {
      await db.answers.where("attemptId").equals(id).delete();
      await db.attempts.delete(id);
    });
  }
}
