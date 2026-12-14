export type QuestionType = "mcq" | "multi_select" | "matching" | "true_false" | "essay";

export const questionTypeLabel: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  multi_select: "Multiple select",
  matching: "Matching",
  true_false: "True / False",
  essay: "Essay",
};
export type Difficulty = "mixed" | "easy" | "medium" | "hard";

export type Option = { id: string; label: string };

export type SourceReference = {
  chunkId?: string;
  document: string;
  location: string;
  excerpt: string;
};

type BaseQuestion = {
  id: string;
  revisionId: string;
  type: QuestionType;
  difficulty: Exclude<Difficulty, "mixed">;
  prompt: string;
  explanation: string;
  source: SourceReference;
};

export type ChoiceQuestion = BaseQuestion & {
  type: "mcq" | "true_false";
  options: Option[];
  correctOptionId: string;
};

export type MultiSelectQuestion = BaseQuestion & {
  type: "multi_select";
  options: Option[];
  correctOptionIds: string[];
};

export type MatchingQuestion = BaseQuestion & {
  type: "matching";
  terms: Option[];
  definitions: Option[];
  correctPairs: Record<string, string>;
};

export type EssayQuestion = BaseQuestion & {
  type: "essay";
  points: number;
  suggestedAnswer?: string;
  rubric?: string;
};

export type Question = ChoiceQuestion | MultiSelectQuestion | MatchingQuestion | EssayQuestion;

export type AnswerSelection = string | string[] | Record<string, string>;

export type CommittedAnswer = {
  questionId: string;
  revisionId: string;
  selection: AnswerSelection;
  correct: boolean;
  committedAt: string;
};

export type AttemptMode = "standard" | "retake" | "mistakes";
export type AttemptStatus = "in_progress" | "completed";

export type QuizAttempt = {
  id: string;
  reviewerId: string;
  reviewerTitle: string;
  mode: AttemptMode;
  status: AttemptStatus;
  questions: Question[];
  questionOrder: string[];
  cursor: number;
  answers: Record<string, CommittedAnswer>;
  createdAt: string;
  completedAt?: string;
};

export type ScoreBreakdown = {
  type: QuestionType;
  correct: number;
  total: number;
  percentage: number;
};

export type QuizScore = {
  correct: number;
  incorrect: number;
  total: number;
  percentage: number;
  breakdown: ScoreBreakdown[];
};

export type ReviewerConfig = {
  questionCount: number;
  questionTypes: QuestionType[];
  difficulty: Difficulty;
};

export type ModuleRecord = {
  id: string;
  title: string;
  description: string;
  documentCount: number;
  topicCount: number;
  updatedLabel: string;
};

export type ReviewerSummary = {
  id: string;
  title: string;
  moduleTitle: string;
  questionCount: number;
  latestScore?: number;
  updatedLabel: string;
};

export type ReviewerDetail = ReviewerSummary & {
  moduleId: string;
  questions: Question[];
};

export type AttemptSummary = {
  id: string;
  reviewerId: string;
  title: string;
  score: number;
  correct: number;
  total: number;
  dateLabel: string;
  duration: string;
};

export type GenerationJobStatus =
  "idle" | "running" | "cancelled" | "failed" | "partial" | "completed";

export type GenerationJob = {
  id: string;
  status: GenerationJobStatus;
  targetCount: number;
  completedCount: number;
  batch: number;
  totalBatches: number;
  error?: string;
  moduleId: string;
  reviewerId?: string;
  stage: string;
  validatedQuestions: Question[];
  warnings: string[];
  /** Consecutive batches that produced no valid question; drives early stopping. */
  consecutiveFailedBatches?: number;
  /** Per-chunk failure counts used to deprioritize exhausted source chunks. */
  chunkFailures?: Record<string, number>;
  config: ReviewerConfig;
};

export type CapabilityStatus = "ready" | "unavailable" | "not_prepared" | "unsupported";

export type CapabilitySnapshot = {
  offlinePractice: CapabilityStatus;
  localGeneration: CapabilityStatus;
  documentParsing: CapabilityStatus;
  ocr: CapabilityStatus;
};
