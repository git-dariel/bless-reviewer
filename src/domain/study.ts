export type QuestionType = "mcq" | "multi_select" | "matching" | "true_false";

export type Option = {
  id: string;
  label: string;
};

export type SourceReference = {
  document: string;
  location: string;
  excerpt: string;
};

type BaseQuestion = {
  id: string;
  type: QuestionType;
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

export type Question = ChoiceQuestion | MultiSelectQuestion | MatchingQuestion;

export type ReviewerSummary = {
  id: string;
  title: string;
  moduleTitle: string;
  questionCount: number;
  latestScore?: number;
  updatedLabel: string;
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
