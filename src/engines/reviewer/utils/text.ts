const headingPattern =
  /^(?:part|section)\s+[A-Z0-9IVX]+\b|^(?:multiple choice|true or false|enumeration|identification|matching type|short answer|essay|answer key|correct answers|suggested answers|answer guide|scoring rubric)\b/i;

export function normalizeText(value: string) {
  return value
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t\u00a0]+/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Older PDF imports flattened each page into one line. Restore only explicit
 * examination markers; ordinary prose is left unchanged.
 */
export function restoreReviewerLineBreaks(value: string) {
  const text = normalizeText(value);
  const examinationEvidence =
    /\bPART\s+I[.:]\s*MULTIPLE\s+CHOICE\b/i.test(text) ||
    /\bANSWER\s+KEY(?:\s*&\s*ESSAY\s+GUIDE)?\b/i.test(text) ||
    /\bChoose\s+the\s+best\s+answer\b/i.test(text);
  if (!examinationEvidence) return text;
  return text
    .replace(/\s+(?=Page\s+\d+\b)/gi, "\n")
    .replace(/\s+(?=(?:PART|Part)\s+[IVX]+[.:]\s+)/g, "\n")
    .replace(/\s+(?=ANSWER\s+KEY(?:\s*&\s*ESSAY\s+GUIDE)?\b)/gi, "\n")
    .replace(/\s+(?=Essay\s+\d+\s*(?:\([^\n)]+\))?\s*-\s*\d+\s*points?\b)/gi, "\n")
    .replace(/(Essay\s+\d+\s*(?:\([^\n)]+\))?\s*-\s*\d+\s*points?)\s+/gi, "$1\n")
    .replace(/\s+(?=Essay\s+\d+\s*-\s*Lecture\s+\d+\b)/gi, "\n")
    .replace(/\s+(?=\d{1,3}\.\s+(?:[A-H]\s*-\s+|[A-Z]))/g, "\n")
    .replace(/\s+(?=[A-H]\.\s+[A-Z0-9])/g, "\n")
    .replace(/\s+(?=Suggested\s+scoring\s*\()/gi, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function normalizedKey(value: string) {
  return normalizeText(value)
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Context-aware identity key for answer option uniqueness checks.
 * Preserves programming operators, math/chemical symbols, IP addresses,
 * file extensions, and case-sensitive technical syntax while still catching
 * duplicate natural-language prose options.
 */
export function optionIdentityKey(value: string) {
  const normalized = normalizeText(value);
  if (!normalized) return "";
  const isNaturalProse = /^[\p{L}\s]+[.,;!?]?$/u.test(normalized);
  if (isNaturalProse) {
    return normalized
      .replace(/[.,;!?]+$/u, "")
      .toLocaleLowerCase()
      .trim();
  }
  return normalized;
}

export function splitSentences(value: string) {
  return normalizeText(value)
    .split(/(?<=[.!?])\s+(?=[\p{Lu}\d])/u)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 20 && sentence.length <= 500);
}

export function isHeading(line: string) {
  const trimmed = line.trim();
  return (
    headingPattern.test(trimmed) ||
    (/^[\p{L}\d][\p{L}\d &,:/-]{2,70}$/u.test(trimmed) && trimmed === trimmed.toUpperCase())
  );
}

export function stableId(prefix: string, value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${prefix}-${(hash >>> 0).toString(36)}`;
}

export function similarity(left: string, right: string) {
  const a = new Set(normalizedKey(left).split(" ").filter(Boolean));
  const b = new Set(normalizedKey(right).split(" ").filter(Boolean));
  if (!a.size || !b.size) return 0;
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  return intersection / (a.size + b.size - intersection);
}
