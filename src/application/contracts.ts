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
import type {
  BackupImportMode,
  BackupPreview,
  ChunkEntity,
  DocumentEntity,
  DuplicatePolicy,
  GenerationJobEntity,
  ModuleEntity,
  ReviewerEntity,
  SettingEntity,
  StorageSnapshot,
} from "@/domain/local-data";
export type ProcessingProgress = {
  documentId: string;
  progress: number;
  stage: string;
};

export interface StudyRepository {
  createModule(module: ModuleEntity): Promise<void>;
  listModules(): Promise<ModuleRecord[]>;
  listReviewers(): Promise<ReviewerSummary[]>;
  createReviewer(reviewer: ReviewerEntity, questions: Question[]): Promise<void>;
  getReviewer(id: string): Promise<ReviewerDetail | undefined>;
  renameReviewer(id: string, title: string): Promise<void>;
  renameModule(id: string, title: string): Promise<ModuleRecord>;
  deleteModule(id: string): Promise<void>;
  updateQuestion(reviewerId: string, question: Question): Promise<Question>;
  deleteQuestion(reviewerId: string, questionId: string): Promise<void>;
  deleteReviewer(id: string): Promise<void>;
  getAttempt(id: string): Promise<QuizAttempt | undefined>;
  listAttempts(): Promise<QuizAttempt[]>;
  saveAttempt(attempt: QuizAttempt): Promise<void>;
  deleteAttempt(id: string): Promise<void>;
  seedIfEmpty(): Promise<void>;
}

export interface DocumentRepository {
  create(document: DocumentEntity): Promise<void>;
  get(id: string): Promise<DocumentEntity | undefined>;
  listByModule(moduleId: string): Promise<DocumentEntity[]>;
  findByContentHash(contentHash: string): Promise<DocumentEntity | undefined>;
  update(document: DocumentEntity): Promise<void>;
  delete(id: string): Promise<void>;
  replaceChunks(documentId: string, chunks: ChunkEntity[]): Promise<void>;
  saveProcessingResult(document: DocumentEntity, chunks: ChunkEntity[]): Promise<void>;
  listChunks(documentId: string): Promise<ChunkEntity[]>;
}

export interface DocumentProcessingService {
  process(
    documentId: string,
    options?: { signal?: AbortSignal; onProgress?: (progress: ProcessingProgress) => void },
  ): Promise<DocumentEntity>;
  retry(
    documentId: string,
    options?: { signal?: AbortSignal; onProgress?: (progress: ProcessingProgress) => void },
  ): Promise<DocumentEntity>;
  correctExtractedText(documentId: string, text: string): Promise<DocumentEntity>;
}

export interface GenerationJobRepository {
  get(id: string): Promise<GenerationJobEntity | undefined>;
  list(): Promise<GenerationJobEntity[]>;
  save(job: GenerationJobEntity): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface SettingsRepository {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  list(): Promise<SettingEntity[]>;
}

export interface StorageService {
  estimate(): Promise<StorageSnapshot>;
  requestPersistence(): Promise<StorageSnapshot>;
}

export interface BackupService {
  export(): Promise<Blob>;
  preview(file: Blob): Promise<BackupPreview>;
  import(
    file: Blob,
    options: { mode: BackupImportMode; duplicates: DuplicatePolicy },
  ): Promise<void>;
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
