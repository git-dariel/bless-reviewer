import type {
  AnswerSelection,
  AttemptMode,
  AttemptStatus,
  GenerationJob,
  Question,
  ReviewerConfig,
} from "@/domain/study";

export type ModuleEntity = {
  id: string;
  title: string;
  description: string;
  topicCount: number;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
};

export type ExtractionStatus =
  "stored" | "pending" | "processing" | "completed" | "cancelled" | "failed";

export type DocumentFormat = "pdf" | "docx" | "png" | "jpeg" | "txt" | "heic";
export type ExtractionMethod = "embedded-text" | "ocr" | "plain-text" | "docx";

export type DocumentSection = {
  id: string;
  title: string;
  text: string;
  order: number;
  pageNumber?: number;
};

export type DocumentEntity = {
  id: string;
  moduleId: string;
  name: string;
  mime: string;
  size: number;
  blob: Blob;
  format?: DocumentFormat;
  contentHash?: string;
  extractionStatus: ExtractionStatus;
  processingProgress?: number;
  processingStage?: string;
  pageCount?: number;
  extractedText?: string;
  sections?: DocumentSection[];
  topics?: string[];
  processedAt?: string;
  createdAt: string;
  updatedAt: string;
  error?: string;
  schemaVersion: number;
};

export type ChunkEntity = {
  id: string;
  documentId: string;
  pageOrSection: string;
  documentName?: string;
  pageNumber?: number;
  sectionName?: string;
  extractionMethod?: ExtractionMethod;
  text: string;
  order: number;
  createdAt: string;
  schemaVersion: number;
};

export type ReviewerEntity = {
  id: string;
  moduleId: string;
  title: string;
  config: ReviewerConfig;
  questionRevisionIds: string[];
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
};

export type QuestionRevisionEntity = {
  id: string;
  questionId: string;
  reviewerId: string;
  question: Question;
  createdAt: string;
  schemaVersion: number;
};

export type AttemptEntity = {
  id: string;
  reviewerId: string;
  reviewerTitle: string;
  mode: AttemptMode;
  status: AttemptStatus;
  revisionIds: string[];
  questionSnapshots: Question[];
  questionOrder: string[];
  optionOrders: Record<string, string[]>;
  pairOrders: Record<string, string[]>;
  cursor: number;
  activeDuration: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  schemaVersion: number;
};

export type AnswerEntity = {
  attemptId: string;
  revisionId: string;
  questionId: string;
  selection: AnswerSelection;
  correct: boolean;
  committedAt: string;
  schemaVersion: number;
};

export type GenerationJobEntity = GenerationJob & {
  moduleId?: string;
  reviewerId?: string;
  errors: string[];
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
};

export type SettingEntity = {
  key: string;
  value: unknown;
  updatedAt: string;
  schemaVersion: number;
};

export type StorageSnapshot = {
  supported: boolean;
  persisted: boolean;
  usage?: number;
  quota?: number;
  percentage?: number;
};

export type BackupImportMode = "merge" | "replace";
export type DuplicatePolicy = "skip" | "overwrite";

export type BackupPreview = {
  version: number;
  exportedAt: string;
  counts: Record<string, number>;
  duplicates: Record<string, number>;
  bytes: number;
};
