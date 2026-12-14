import type { Question, QuestionType } from "@/domain/study";

export type DocumentClassification =
  | "study_bloom_reviewer"
  | "examination_with_answer_key"
  | "examination_without_answer_key"
  | "existing_reviewer"
  | "questionnaire"
  | "question_and_answer"
  | "lecture_module"
  | "presentation"
  | "glossary"
  | "structured_notes"
  | "textbook"
  | "mixed_content"
  | "unknown";

export type ProcessingStrategy =
  | "standardized_template"
  | "question_extraction"
  | "question_construction"
  | "mixed"
  | "manual_review";

export type ValidationStatus =
  | "structurally_validated"
  | "source_supported"
  | "requires_review"
  | "manually_approved"
  | "manually_corrected"
  | "blocking_error"
  | "missing_answer"
  | "conflicting_answer"
  | "unsupported_structure"
  | "rejected";

export type ClassificationEvidence = {
  rule: string;
  weight: number;
  excerpt?: string;
};

export type DetectedSection = {
  id: string;
  title: string;
  startLine: number;
  endLine: number;
  classification?: DocumentClassification;
};

export type ClassificationResult = {
  classification: DocumentClassification;
  confidence: number;
  evidence: ClassificationEvidence[];
  sections: DetectedSection[];
  strategy: ProcessingStrategy;
  warnings: string[];
};

export type QuestionProvenance = "extracted" | "constructed" | "standardized" | "manual";

export type ReviewerQuestionRecord = {
  originalId: string;
  type: QuestionType | "enumeration" | "identification" | "short_answer" | "essay";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  answers: string[];
  acceptedAnswers: string[];
  explanation?: string;
  source?: string;
  suggestedAnswer?: string;
  rubric?: string;
  points: number;
  difficulty?: "easy" | "medium" | "hard";
  sectionId?: string;
  provenance: QuestionProvenance;
  status: ValidationStatus;
  warnings: string[];
  blockingErrors?: string[];
  manualApproval?: {
    approvedAt: string;
    acknowledgedWarnings: string[];
  };
  applicationQuestion?: Question;
};

export type ReviewerDocument = {
  formatVersion?: number;
  title?: string;
  subject?: string;
  language?: string;
  declaredQuestionCount?: number;
  declaredTotalPoints?: number;
  questions: ReviewerQuestionRecord[];
  warnings: string[];
  errors: string[];
};

export type EducationalFact = {
  id: string;
  subject: string;
  relationship: "definition" | "acronym" | "function" | "list" | "fact";
  value: string;
  sourceText: string;
  documentId: string;
  chunkId: string;
  location: string;
  method: string;
  confidence: "high" | "medium";
};

export type ReviewerEngineInput = {
  documentId: string;
  documentName: string;
  text: string;
  chunks: Array<{ id: string; text: string; location: string }>;
};

export type ReviewerEngineResult = {
  classification: ClassificationResult;
  reviewer: ReviewerDocument;
  strategy: ProcessingStrategy;
  durationMs: number;
};
