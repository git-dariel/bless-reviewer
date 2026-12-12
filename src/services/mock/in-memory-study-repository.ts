import type { StudyRepository } from "@/application/contracts";
import { moduleNameSchema, questionSchema } from "@/domain/schemas";
import type {
  ModuleRecord,
  Question,
  QuizAttempt,
  ReviewerDetail,
  ReviewerSummary,
} from "@/domain/study";
import type { ModuleEntity, ReviewerEntity } from "@/domain/local-data";
import { demoModule, demoQuestions, demoReviewers } from "@/fixtures/study-demo";

const clone = <T>(value: T): T => structuredClone(value);

function initialModules(): ModuleRecord[] {
  return [
    {
      id: demoModule.id,
      title: demoModule.title,
      description: demoModule.description,
      documentCount: demoModule.documents.length,
      topicCount: demoModule.topics.length,
      updatedLabel: "Today",
    },
  ];
}

function initialReviewers(): ReviewerDetail[] {
  return demoReviewers.map((reviewer) => ({
    ...reviewer,
    moduleId: demoModule.id,
    questions:
      reviewer.id === "networking-50" ? clone(demoQuestions) : clone(demoQuestions.slice(0, 2)),
  }));
}

export class InMemoryStudyRepository implements StudyRepository {
  private modules = initialModules();
  private reviewers = initialReviewers();
  private attempts: QuizAttempt[] = [];
  private revision = 1;

  async createModule(moduleRecord: ModuleEntity) {
    this.modules.push({
      id: moduleRecord.id,
      title: moduleRecord.title,
      description: moduleRecord.description,
      documentCount: 0,
      topicCount: moduleRecord.topicCount,
      updatedLabel: "Just now",
    });
  }

  async listModules() {
    return clone(this.modules);
  }

  async listReviewers(): Promise<ReviewerSummary[]> {
    return clone(
      this.reviewers.map((reviewer) => ({
        id: reviewer.id,
        title: reviewer.title,
        moduleTitle: reviewer.moduleTitle,
        questionCount: reviewer.questionCount,
        latestScore: reviewer.latestScore,
        updatedLabel: reviewer.updatedLabel,
      })),
    );
  }

  async createReviewer(reviewer: ReviewerEntity, questions: Question[]) {
    const moduleRecord = this.modules.find((item) => item.id === reviewer.moduleId);
    if (!moduleRecord) throw new Error("Module not found");
    this.reviewers.push({
      id: reviewer.id,
      moduleId: reviewer.moduleId,
      title: reviewer.title,
      moduleTitle: moduleRecord.title,
      questionCount: reviewer.config.questionCount,
      updatedLabel: "Just now",
      questions: clone(questions),
    });
  }

  async getReviewer(id: string) {
    const reviewer = this.reviewers.find((item) => item.id === id);
    return reviewer ? clone(reviewer) : undefined;
  }

  async renameReviewer(id: string, title: string) {
    const reviewer = this.reviewers.find((item) => item.id === id);
    if (!reviewer) throw new Error("Reviewer not found");
    reviewer.title = title;
  }

  async renameModule(id: string, title: string) {
    const parsedTitle = moduleNameSchema.parse(title);
    const moduleRecord = this.modules.find((item) => item.id === id);
    if (!moduleRecord) throw new Error("Module not found");
    moduleRecord.title = parsedTitle;
    moduleRecord.updatedLabel = "Just now";
    this.reviewers
      .filter((reviewer) => reviewer.moduleId === id)
      .forEach((reviewer) => {
        reviewer.moduleTitle = parsedTitle;
      });
    return clone(moduleRecord);
  }

  async deleteModule(id: string) {
    if (!this.modules.some((item) => item.id === id)) throw new Error("Module not found");
    this.modules = this.modules.filter((item) => item.id !== id);
    this.reviewers = this.reviewers.filter((item) => item.moduleId !== id);
  }

  async updateQuestion(reviewerId: string, question: Question) {
    const reviewer = this.reviewers.find((item) => item.id === reviewerId);
    if (!reviewer) throw new Error("Reviewer not found");
    const index = reviewer.questions.findIndex((item) => item.id === question.id);
    if (index < 0) throw new Error("Question not found");
    const revision = questionSchema.parse({
      ...clone(question),
      revisionId: `${question.id}-r${++this.revision}`,
    }) as Question;
    reviewer.questions[index] = revision;
    return clone(revision);
  }

  async deleteQuestion(reviewerId: string, questionId: string) {
    const reviewer = this.reviewers.find((item) => item.id === reviewerId);
    if (!reviewer) throw new Error("Reviewer not found");
    if (!reviewer.questions.some((item) => item.id === questionId))
      throw new Error("Question not found");
    reviewer.questions = reviewer.questions.filter((item) => item.id !== questionId);
  }

  async deleteReviewer(id: string) {
    this.reviewers = this.reviewers.filter((item) => item.id !== id);
    this.attempts = this.attempts.filter((item) => item.reviewerId !== id);
  }

  async getAttempt(id: string) {
    const attempt = this.attempts.find((item) => item.id === id);
    return attempt ? clone(attempt) : undefined;
  }

  async listAttempts() {
    return clone(this.attempts);
  }

  async saveAttempt(attempt: QuizAttempt) {
    const index = this.attempts.findIndex((item) => item.id === attempt.id);
    if (index < 0) this.attempts.push(clone(attempt));
    else this.attempts[index] = clone(attempt);
  }

  async deleteAttempt(id: string) {
    this.attempts = this.attempts.filter((item) => item.id !== id);
  }

  async seedIfEmpty() {}
}
