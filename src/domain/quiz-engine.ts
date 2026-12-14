import type {
  AnswerSelection,
  CommittedAnswer,
  Question,
  QuestionType,
  QuizAttempt,
  QuizScore,
} from "@/domain/study";

const clone = <T>(value: T): T => structuredClone(value);
const sameSet = (left: string[], right: string[]) =>
  left.length === right.length && left.every((item) => right.includes(item));

export function seededRandom(seed: string) {
  let state = Array.from(seed).reduce((value, character) => {
    return Math.imul(value ^ character.charCodeAt(0), 16777619);
  }, 2166136261);
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(values: T[], random: () => number): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function shuffleQuestion(question: Question, random: () => number): Question {
  if (question.type === "essay") return question;
  if (question.type === "matching") {
    return { ...question, definitions: shuffle(question.definitions, random) };
  }
  return { ...question, options: shuffle(question.options, random) };
}

export function createAttempt(input: {
  id: string;
  reviewerId: string;
  reviewerTitle: string;
  questions: Question[];
  mode?: QuizAttempt["mode"];
  seed?: string;
  createdAt?: string;
}): QuizAttempt {
  const mode = input.mode ?? "standard";
  const random = seededRandom(input.seed ?? input.id);
  const snapshots = clone(input.questions);
  let ordered = mode === "retake" ? shuffle(snapshots, random) : snapshots;
  if (
    mode === "retake" &&
    ordered.length > 1 &&
    ordered.every((question, index) => question.id === snapshots[index].id)
  ) {
    ordered = [...ordered.slice(1), ordered[0]];
  }
  if (mode === "retake") ordered = ordered.map((question) => shuffleQuestion(question, random));
  return {
    id: input.id,
    reviewerId: input.reviewerId,
    reviewerTitle: input.reviewerTitle,
    mode,
    status: "in_progress",
    questions: ordered,
    questionOrder: ordered.map((question) => question.id),
    cursor: 0,
    answers: {},
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

export function evaluateAnswer(question: Question, selection: AnswerSelection): boolean {
  if (question.type === "essay") return false;
  if (question.type === "matching") {
    if (typeof selection !== "object" || Array.isArray(selection)) return false;
    return Object.entries(question.correctPairs).every(([termId, definitionId]) => {
      return selection[termId] === definitionId;
    });
  }
  if (question.type === "multi_select") {
    return Array.isArray(selection) && sameSet(selection, question.correctOptionIds);
  }
  return typeof selection === "string" && selection === question.correctOptionId;
}

export function commitAnswer(
  attempt: QuizAttempt,
  questionId: string,
  selection: AnswerSelection,
  committedAt = new Date().toISOString(),
): QuizAttempt {
  if (attempt.answers[questionId]) throw new Error("Answer is already committed");
  const question = attempt.questions.find((item) => item.id === questionId);
  if (!question) throw new Error("Question does not belong to this attempt");
  const answer: CommittedAnswer = {
    questionId,
    revisionId: question.revisionId,
    selection: clone(selection),
    correct: evaluateAnswer(question, selection),
    committedAt,
  };
  return { ...attempt, answers: { ...attempt.answers, [questionId]: answer } };
}

export function setAttemptCursor(attempt: QuizAttempt, cursor: number): QuizAttempt {
  const bounded = Math.max(0, Math.min(cursor, attempt.questions.length - 1));
  return { ...attempt, cursor: bounded };
}

export function completeAttempt(
  attempt: QuizAttempt,
  completedAt = new Date().toISOString(),
): QuizAttempt {
  if (Object.keys(attempt.answers).length !== attempt.questions.length) {
    throw new Error("Every question must be answered before viewing results");
  }
  return { ...attempt, status: "completed", completedAt };
}

export function scoreAttempt(attempt: QuizAttempt): QuizScore {
  const types: QuestionType[] = ["mcq", "multi_select", "matching", "true_false", "essay"];
  const correct = Object.values(attempt.answers).filter((answer) => answer.correct).length;
  const total = attempt.questions.length;
  return {
    correct,
    incorrect: total - correct,
    total,
    percentage: total === 0 ? 0 : Math.round((correct / total) * 100),
    breakdown: types
      .map((type) => {
        const questions = attempt.questions.filter((question) => question.type === type);
        const typeCorrect = questions.filter(
          (question) => attempt.answers[question.id]?.correct,
        ).length;
        return {
          type,
          correct: typeCorrect,
          total: questions.length,
          percentage:
            questions.length === 0 ? 0 : Math.round((typeCorrect / questions.length) * 100),
        };
      })
      .filter((item) => item.total > 0),
  };
}

export function createRetake(source: QuizAttempt, id: string): QuizAttempt {
  return createAttempt({
    id,
    reviewerId: source.reviewerId,
    reviewerTitle: source.reviewerTitle,
    questions: source.questions,
    mode: "retake",
    seed: id,
  });
}

export function createMistakeAttempt(source: QuizAttempt, id: string): QuizAttempt {
  const questions = source.questions.filter((question) => !source.answers[question.id]?.correct);
  return createAttempt({
    id,
    reviewerId: source.reviewerId,
    reviewerTitle: `${source.reviewerTitle} · Mistakes`,
    questions,
    mode: "mistakes",
    seed: id,
  });
}
