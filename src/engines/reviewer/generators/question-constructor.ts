import type { Difficulty, Question, QuestionType } from "@/domain/study";
import type { EducationalFact } from "../types";
import { similarity, stableId } from "../utils/text";

function source(fact: EducationalFact) {
  return {
    chunkId: fact.chunkId,
    document: fact.documentId,
    location: fact.location,
    excerpt: fact.sourceText,
  };
}

export function estimateCapacity(facts: EducationalFact[], types: QuestionType[]) {
  const definitions = facts.filter(
    (fact) => fact.relationship === "definition" || fact.relationship === "acronym",
  );
  let capacity = 0;
  if (types.includes("true_false")) capacity += definitions.length;
  if (types.includes("mcq"))
    capacity += definitions.filter(
      (fact) =>
        definitions.filter(
          (candidate) => candidate.id !== fact.id && similarity(candidate.value, fact.value) < 0.72,
        ).length >= 3,
    ).length;
  return capacity;
}

export function constructQuestions(
  facts: EducationalFact[],
  requestedTypes: QuestionType[],
  difficulty: Difficulty,
): Question[] {
  const questions: Question[] = [];
  const definitions = facts.filter(
    (fact) => fact.relationship === "definition" || fact.relationship === "acronym",
  );
  for (const [index, fact] of definitions.entries()) {
    const type = requestedTypes[index % requestedTypes.length];
    const resolvedDifficulty =
      difficulty === "mixed" ? (index % 2 ? "medium" : "easy") : difficulty;
    const id = stableId("question", fact.id);
    if (type === "true_false") {
      questions.push({
        id,
        revisionId: `${id}-r1`,
        type,
        difficulty: resolvedDifficulty,
        prompt: `${fact.subject} ${fact.relationship === "definition" ? "is" : "stands for"} ${fact.value}.`,
        explanation: fact.sourceText,
        source: source(fact),
        options: [
          { id: `${id}-true`, label: "True" },
          { id: `${id}-false`, label: "False" },
        ],
        correctOptionId: `${id}-true`,
      });
      continue;
    }
    if (type !== "mcq") continue;
    const distractors = definitions
      .filter(
        (candidate) =>
          candidate.id !== fact.id &&
          candidate.subject.toLowerCase() !== fact.subject.toLowerCase() &&
          similarity(candidate.value, fact.value) < 0.72,
      )
      .slice(0, 3);
    if (distractors.length < 3) continue;
    const optionFacts = [fact, ...distractors].sort((a, b) =>
      stableId("", `${id}:${a.id}`).localeCompare(stableId("", `${id}:${b.id}`)),
    );
    const options = optionFacts.map((candidate, optionIndex) => ({
      id: `${id}-option-${optionIndex + 1}`,
      label: candidate.subject,
    }));
    questions.push({
      id,
      revisionId: `${id}-r1`,
      type,
      difficulty: resolvedDifficulty,
      prompt: `Which term matches this description: ${fact.value}?`,
      explanation: fact.sourceText,
      source: source(fact),
      options,
      correctOptionId: options[optionFacts.findIndex((candidate) => candidate.id === fact.id)].id,
    });
  }
  return questions;
}
