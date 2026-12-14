import type { ReviewerDocument, ReviewerQuestionRecord } from "../types";
import { restoreReviewerLineBreaks } from "../utils/text";

const questionStart = /^(?:\(?([0-9]{1,4})\)?[.)]|question\s+([0-9]{1,4})|q([0-9]{1,4}))\s+(.+)$/i;
const optionStart = /^\(?([A-Ha-h])\)?[.)]\s+(.+)$/;
const answerHeading = /^(?:answer key|correct answers|mga sagot|answer guide)\b/i;
const inlineAnswer = /^(?:answer|correct answer|sagot)\s*:\s*(.+)$/i;
const answerPairs =
  /(?:^|[,;]\s*)(\d{1,4})\s*[.)-]?\s*(?:answer\s*:\s*)?([A-H]|TRUE|FALSE|TAMA|MALI)(?=\b|[,;])/gi;

type Draft = ReviewerQuestionRecord & { number: string };

export function parseExamination(raw: string): ReviewerDocument {
  const normalized = restoreReviewerLineBreaks(raw);
  const lines = normalized.split("\n").map((line) => line.trim());
  const drafts: Draft[] = [];
  const answerMap = new Map<string, string[]>();
  const warnings: string[] = [];
  let current: Draft | undefined;
  let currentOption: { id: string; text: string } | undefined;
  let inAnswers = false;

  function finish() {
    if (current) drafts.push(current);
    current = undefined;
    currentOption = undefined;
  }
  for (const line of lines) {
    if (!line || /^[-_=]{3,}$/.test(line) || /^page\s+\d+(?:\s+of\s+\d+)?$/i.test(line)) continue;
    if (answerHeading.test(line)) {
      finish();
      inAnswers = true;
      continue;
    }
    if (inAnswers) {
      let matched = false;
      for (const match of line.matchAll(answerPairs)) {
        answerMap.set(match[1], [match[2].toUpperCase()]);
        matched = true;
      }
      const full = line.match(/^(\d{1,4})\s*[.)-]\s*(.+)$/);
      if (!matched && full) answerMap.set(full[1], [full[2].trim()]);
      continue;
    }
    const question = line.match(questionStart);
    if (question) {
      finish();
      const number = question[1] ?? question[2] ?? question[3];
      current = {
        originalId: `Q${number}`,
        number,
        type: "identification",
        prompt: question[4],
        options: [],
        answers: [],
        acceptedAnswers: [],
        points: 1,
        provenance: "extracted",
        status: "requires_review",
        warnings: [],
      };
      continue;
    }
    if (!current) continue;
    const option = line.match(optionStart);
    if (option) {
      currentOption = { id: option[1].toUpperCase(), text: option[2] };
      current.options.push(currentOption);
      current.type = "mcq";
      continue;
    }
    const inline = line.match(inlineAnswer);
    if (inline) {
      current.answers = [inline[1].trim().toUpperCase()];
      continue;
    }
    if (currentOption) currentOption.text += ` ${line}`;
    else current.prompt += ` ${line}`;
  }
  finish();

  const mainBody = normalized.split(/\nANSWER KEY(?:\s*&\s*ESSAY GUIDE)?\b/i)[0] ?? normalized;
  const essayMatches = [
    ...mainBody.matchAll(
      /^Essay\s+(\d+)\s*(?:\(([^\n]+)\))?\s*-\s*(\d+)\s*points?\s*\n([\s\S]*?)(?=\nEssay\s+\d+|$)/gim,
    ),
  ];
  const guideBody = normalized.split(/Part II\.\s*Essay\s*-\s*Suggested Key Points/i)[1] ?? "";
  const guideMatches = [
    ...guideBody.matchAll(
      /^Essay\s+(\d+)\s*-\s*([\s\S]*?)(?=\nEssay\s+\d+|\nSuggested scoring|$)/gim,
    ),
  ];
  const guides = new Map(
    guideMatches.map((match) => [match[1], match[2].replace(/^Page\s+\d+\s*/i, "").trim()]),
  );
  const rubric = guideBody
    .match(/Suggested scoring\s*\(5 points each\)\s*:\s*([^\n]+)/i)?.[1]
    ?.trim();
  for (const match of essayMatches) {
    const number = match[1];
    const prompt = match[4]
      .replace(/^Page\s+\d+\s*/gim, "")
      .replace(/^_{3,}$/gm, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!prompt) continue;
    const suggestedAnswer = guides.get(number);
    drafts.push({
      originalId: `ESSAY-${number}`,
      number: `ESSAY-${number}`,
      type: "essay",
      prompt,
      options: [],
      answers: [],
      acceptedAnswers: [],
      suggestedAnswer,
      rubric,
      source: match[2]?.trim(),
      points: Number(match[3]) || 1,
      provenance: "extracted",
      status: suggestedAnswer && rubric ? "structurally_validated" : "requires_review",
      warnings: [
        ...(!suggestedAnswer ? ["No suggested essay answer was mapped."] : []),
        ...(!rubric ? ["No essay scoring rubric was mapped."] : []),
      ],
    });
  }

  for (const draft of drafts) {
    const keyed = answerMap.get(draft.number);
    if (keyed && draft.answers.length && keyed.join("|") !== draft.answers.join("|")) {
      draft.status = "conflicting_answer";
      draft.warnings.push("Inline answer conflicts with the separate answer key.");
    } else if (keyed) draft.answers = keyed;
    if (draft.type === "essay") continue;
    if (!draft.answers.length) {
      draft.status = "missing_answer";
      draft.warnings.push("No answer was mapped; manual review is required.");
    } else if (
      draft.type === "mcq" &&
      !draft.options.some(
        (option) => draft.answers.includes(option.id) || draft.answers.includes(option.text),
      )
    ) {
      draft.status = "requires_review";
      draft.warnings.push("The mapped answer does not identify a known option.");
    } else draft.status = "structurally_validated";
  }
  for (const number of answerMap.keys())
    if (!drafts.some((draft) => draft.number === number))
      warnings.push(`Answer key entry ${number} has no matching question.`);
  return {
    questions: drafts.map(({ number, ...question }) => {
      void number;
      return question;
    }),
    warnings,
    errors: [],
  };
}
