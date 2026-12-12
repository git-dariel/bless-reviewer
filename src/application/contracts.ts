import type {
  CapabilitySnapshot,
  GenerationJob,
  ModuleRecord,
  Question,
  QuizAttempt,
  ReviewerConfig,
  ReviewerDetail,
  ReviewerSummary,
} from "@/domain/study";

export interface StudyRepository {
  listModules(): Promise<ModuleRecord[]>;
  listReviewers(): Promise<ReviewerSummary[]>;
  getReviewer(id: string): Promise<ReviewerDetail | undefined>;
  renameModule(id: string, title: string): Promise<ModuleRecord>;
  deleteModule(id: string): Promise<void>;
  updateQuestion(reviewerId: string, question: Question): Promise<Question>;
  deleteQuestion(reviewerId: string, questionId: string): Promise<void>;
  getAttempt(id: string): Promise<QuizAttempt | undefined>;
  listAttempts(): Promise<QuizAttempt[]>;
  saveAttempt(attempt: QuizAttempt): Promise<void>;
}

export interface GenerationService {
  start(config: ReviewerConfig): Promise<GenerationJob>;
  advance(job: GenerationJob): Promise<GenerationJob>;
  fail(job: GenerationJob, message: string): Promise<GenerationJob>;
  cancel(job: GenerationJob): Promise<GenerationJob>;
  retry(job: GenerationJob): Promise<GenerationJob>;
  acceptPartial(job: GenerationJob): Promise<GenerationJob>;
}

export interface CapabilityService {
  getSnapshot(): Promise<CapabilitySnapshot>;
}
