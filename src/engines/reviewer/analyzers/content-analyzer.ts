import type { EducationalFact, ReviewerEngineInput } from "../types";
import { normalizeText, splitSentences, stableId } from "../utils/text";

const definitionPatterns = [
  /^(.{2,80}?)\s+(?:is|are|refers to|means)\s+(.{8,400})[.]?$/i,
  /^(.{2,80}?):\s+(.{8,400})$/,
];

export function analyzeContent(input: ReviewerEngineInput): EducationalFact[] {
  const facts: EducationalFact[] = [];
  for (const chunk of input.chunks) {
    for (const sentence of splitSentences(chunk.text)) {
      const normalized = normalizeText(sentence);
      let matched = false;
      for (const pattern of definitionPatterns) {
        const match = normalized.match(pattern);
        if (!match) continue;
        const subject = match[1].trim();
        const value = match[2].replace(/[.]$/, "").trim();
        facts.push({
          id: stableId("fact", `${chunk.id}:${normalized}`),
          subject,
          relationship: "definition",
          value,
          sourceText: normalized,
          documentId: input.documentId,
          chunkId: chunk.id,
          location: chunk.location,
          method: "definition-pattern",
          confidence: "high",
        });
        matched = true;
        break;
      }
      if (matched) continue;
      const acronym = normalized.match(/^(.{3,100}?)\s+\(([A-Z][A-Z0-9-]{1,10})\)\s+(.{6,300})$/);
      if (acronym)
        facts.push({
          id: stableId("fact", `${chunk.id}:${normalized}`),
          subject: acronym[2],
          relationship: "acronym",
          value: acronym[1],
          sourceText: normalized,
          documentId: input.documentId,
          chunkId: chunk.id,
          location: chunk.location,
          method: "acronym-pattern",
          confidence: "high",
        });
    }
  }
  return [
    ...new Map(
      facts.map((fact) => [`${fact.subject.toLowerCase()}|${fact.value.toLowerCase()}`, fact]),
    ).values(),
  ];
}
