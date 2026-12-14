export const BLESS_FORMAT = {
  name: "Bless Reviewer Format",
  version: 1,
  marker: "BLESS_REVIEWER",
  guideMarker: "BLESS_TEMPLATE_GUIDE",
  legacyMarker: "STUDY_BLOOM_REVIEWER",
  legacyGuideMarker: "STUDY_BLOOM_TEMPLATE_GUIDE",
  beginQuestion: "BEGIN_QUESTION",
  endQuestion: "END_QUESTION",
  endReviewer: "END_REVIEWER",
  continuation: "CONTINUATION",
  types: [
    "MULTIPLE_CHOICE",
    "TRUE_FALSE",
    "MULTIPLE_SELECT",
    "ENUMERATION",
    "MATCHING",
    "IDENTIFICATION",
    "SHORT_ANSWER",
    "ESSAY",
  ] as const,
} as const;

/** @deprecated Use BLESS_FORMAT. Retained for backward compatibility. */
export const STUDY_BLOOM_FORMAT = BLESS_FORMAT;

export type StandardQuestionType = (typeof BLESS_FORMAT.types)[number];

export const requiredFields: Record<StandardQuestionType, string[]> = {
  MULTIPLE_CHOICE: ["ID", "TYPE", "POINTS", "QUESTION", "ANSWER"],
  TRUE_FALSE: ["ID", "TYPE", "POINTS", "QUESTION", "ANSWER"],
  MULTIPLE_SELECT: ["ID", "TYPE", "POINTS", "QUESTION", "ANSWER"],
  ENUMERATION: ["ID", "TYPE", "POINTS", "QUESTION", "ANSWER"],
  MATCHING: ["ID", "TYPE", "POINTS", "QUESTION", "ANSWER"],
  IDENTIFICATION: ["ID", "TYPE", "POINTS", "QUESTION", "ANSWER"],
  SHORT_ANSWER: ["ID", "TYPE", "POINTS", "QUESTION", "ANSWER"],
  ESSAY: ["ID", "TYPE", "POINTS", "QUESTION", "RUBRIC"],
};
