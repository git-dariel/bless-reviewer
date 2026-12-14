import {
  STUDY_BLOOM_FORMAT,
  requiredFields,
  type StandardQuestionType,
} from "../templates/format-specification";
import type { ReviewerDocument, ReviewerQuestionRecord } from "../types";
import { normalizeText } from "../utils/text";

const field = /^([A-Z][A-Z0-9_]*):\s*(.*)$/;
const typeMap: Record<StandardQuestionType, ReviewerQuestionRecord["type"]> = {
  MULTIPLE_CHOICE: "mcq",
  TRUE_FALSE: "true_false",
  MULTIPLE_SELECT: "multi_select",
  ENUMERATION: "enumeration",
  MATCHING: "matching",
  IDENTIFICATION: "identification",
  SHORT_ANSWER: "short_answer",
  ESSAY: "essay",
};

function collectFields(block: string, errors: string[]) {
  const values = new Map<string, string[]>();
  let current: string | undefined;
  for (const line of block.split("\n")) {
    const match = line.match(field);
    if (match) {
      current = match[1];
      const existing = values.get(current) ?? [];
      existing.push(match[2].trim());
      values.set(current, existing);
    } else if (current && line.trim()) {
      const entries = values.get(current)!;
      entries[entries.length - 1] += `\n${line.trim()}`;
    }
  }
  for (const [key, entries] of values)
    if (entries.length > 1 && key !== "ACCEPTED_ANSWER") errors.push(`Duplicate ${key} field.`);
  return values;
}

export function parseStandardizedReviewer(raw: string): ReviewerDocument {
  const text = normalizeText(raw);
  const errors: string[] = [];
  const warnings: string[] = [];
  if (
    new RegExp(
      `^(?:${STUDY_BLOOM_FORMAT.guideMarker}|${STUDY_BLOOM_FORMAT.legacyGuideMarker}):`,
      "im",
    ).test(text)
  )
    return {
      questions: [],
      warnings,
      errors: ["Template guides cannot be imported as completed reviewers."],
    };
  const version = Number(
    text.match(/^(?:BLESS[_ ]REVIEWER|STUDY[_ ]BLOOM[_ ]REVIEWER)\s*:\s*(\d+)/im)?.[1],
  );
  if (!version) errors.push("Missing Bless Reviewer Format marker.");
  else if (version !== STUDY_BLOOM_FORMAT.version)
    errors.push(`Unsupported Bless Reviewer Format v${version}. This app supports v1.`);
  if (!new RegExp(`^${STUDY_BLOOM_FORMAT.endReviewer}$`, "im").test(text))
    errors.push("Missing END_REVIEWER marker.");

  const metadata = collectFields(text.split(STUDY_BLOOM_FORMAT.beginQuestion)[0] ?? "", errors);
  const questions: ReviewerQuestionRecord[] = [];
  const ids = new Set<string>();
  const blocks = text.split(STUDY_BLOOM_FORMAT.beginQuestion).slice(1);
  for (const [index, tail] of blocks.entries()) {
    const end = tail.indexOf(STUDY_BLOOM_FORMAT.endQuestion);
    if (end < 0) {
      errors.push(`Question block ${index + 1} is missing END_QUESTION.`);
      continue;
    }
    const localErrors: string[] = [];
    const fields = collectFields(tail.slice(0, end), localErrors);
    const get = (key: string) => fields.get(key)?.[0]?.trim();
    const originalId = get("ID") ?? `UNRESOLVED-${index + 1}`;
    const canonicalType = get("TYPE") as StandardQuestionType | undefined;
    if (!canonicalType || !STUDY_BLOOM_FORMAT.types.includes(canonicalType)) {
      errors.push(`${originalId}: unsupported or missing TYPE.`);
      continue;
    }
    for (const required of requiredFields[canonicalType])
      if (!get(required)) localErrors.push(`Missing ${required}.`);
    if (ids.has(originalId)) localErrors.push("Duplicate question ID.");
    ids.add(originalId);
    const parsedOptions = [...fields.entries()]
      .filter(([key]) => /^OPTION_[A-Z0-9]+$/.test(key))
      .map(([key, value]) => ({ id: key.replace("OPTION_", ""), text: value[0] }));
    const options =
      canonicalType === "TRUE_FALSE" && parsedOptions.length === 0
        ? [
            { id: "TRUE", text: "True" },
            { id: "FALSE", text: "False" },
          ]
        : parsedOptions;
    const answers = (get("ANSWER") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const points = Number(get("POINTS"));
    if (!Number.isFinite(points) || points <= 0)
      localErrors.push("POINTS must be a positive number.");
    questions.push({
      originalId,
      type: typeMap[canonicalType],
      prompt: get("QUESTION") ?? "",
      options,
      answers,
      acceptedAnswers: fields.get("ACCEPTED_ANSWER") ?? [],
      explanation: get("EXPLANATION"),
      source: get("SOURCE"),
      suggestedAnswer: get("SUGGESTED_ANSWER"),
      rubric: get("RUBRIC"),
      points: Number.isFinite(points) && points > 0 ? points : 1,
      difficulty: get("DIFFICULTY")?.toLowerCase() as ReviewerQuestionRecord["difficulty"],
      provenance: "standardized",
      status: localErrors.length ? "requires_review" : "structurally_validated",
      warnings: localErrors,
    });
    errors.push(...localErrors.map((message) => `${originalId}: ${message}`));
  }
  const declaredQuestionCount = Number(metadata.get("TOTAL_QUESTIONS")?.[0]);
  const declaredTotalPoints = Number(metadata.get("TOTAL_POINTS")?.[0]);
  if (Number.isFinite(declaredQuestionCount) && declaredQuestionCount !== questions.length)
    errors.push(`Declared ${declaredQuestionCount} questions but parsed ${questions.length}.`);
  const actualPoints = questions.reduce((sum, question) => sum + question.points, 0);
  if (Number.isFinite(declaredTotalPoints) && declaredTotalPoints !== actualPoints)
    errors.push(`Declared ${declaredTotalPoints} points but parsed ${actualPoints}.`);
  return {
    formatVersion: version || undefined,
    title: metadata.get("TITLE")?.[0],
    subject: metadata.get("SUBJECT")?.[0],
    language: metadata.get("LANGUAGE")?.[0],
    declaredQuestionCount: Number.isFinite(declaredQuestionCount)
      ? declaredQuestionCount
      : undefined,
    declaredTotalPoints: Number.isFinite(declaredTotalPoints) ? declaredTotalPoints : undefined,
    questions,
    warnings,
    errors,
  };
}
