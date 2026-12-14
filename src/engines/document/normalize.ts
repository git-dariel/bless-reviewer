import type { ChunkEntity, DocumentSection, ExtractionMethod } from "@/domain/local-data";
import { DATABASE_VERSION } from "@/lib/db/database";

export type SourceUnit = {
  text: string;
  pageNumber?: number;
  sectionName?: string;
  method: ExtractionMethod;
};

const stopWords = new Set(
  "about after again also and are because been before being between both but can could did does each for from had has have how into its may more most not only other our out over should some such than that the their them then there these they this those through under very was were what when where which while who will with would you your".split(
    " ",
  ),
);

export function normalizeText(value: string) {
  return value
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/([A-Za-z])-[ \t]*\n([a-z])/g, "$1$2")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function looksLikeHeading(line: string) {
  const value = line.trim().replace(/^#{1,6}\s*/, "");
  if (!value || value.length > 100 || /[.!?]$/.test(value)) return false;
  return (
    /^#{1,6}\s/.test(line) ||
    /^\d+(?:\.\d+)*[.)]?\s+\S/.test(value) ||
    value === value.toUpperCase()
  );
}

export function identifySections(units: SourceUnit[]): DocumentSection[] {
  const sections: DocumentSection[] = [];
  let current: DocumentSection | undefined;
  for (const unit of units) {
    for (const rawLine of normalizeText(unit.text).split("\n")) {
      const line = rawLine.trim();
      if (!line) continue;
      if (looksLikeHeading(line)) {
        current = {
          id: `section-${sections.length + 1}`,
          title: line.replace(/^#{1,6}\s*/, ""),
          text: "",
          order: sections.length,
          pageNumber: unit.pageNumber,
        };
        sections.push(current);
      } else {
        current ??= {
          id: "section-1",
          title: unit.sectionName ?? (unit.pageNumber ? `Page ${unit.pageNumber}` : "Document"),
          text: "",
          order: sections.length,
          pageNumber: unit.pageNumber,
        };
        if (!sections.includes(current)) sections.push(current);
        current.text = `${current.text}${current.text ? "\n" : ""}${line}`;
      }
    }
  }
  return sections.filter((section) => section.text || sections.length === 1);
}

export function detectTopics(text: string, limit = 8) {
  const counts = new Map<string, number>();
  for (const word of text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}-]{2,}/gu) ?? []) {
    if (stopWords.has(word) || /^\d+$/.test(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word]) => word.replace(/^./, (letter) => letter.toUpperCase()));
}

export function chunkSource(
  document: { id: string; name: string },
  units: SourceUnit[],
  options: { target?: number; overlap?: number; now?: string } = {},
): ChunkEntity[] {
  const target = options.target ?? 1200;
  const overlap = options.overlap ?? 150;
  const createdAt = options.now ?? new Date().toISOString();
  const chunks: ChunkEntity[] = [];
  for (const unit of units) {
    const text = normalizeText(unit.text);
    if (!text) continue;
    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + target, text.length);
      if (end < text.length) {
        const boundary = Math.max(text.lastIndexOf("\n", end), text.lastIndexOf(". ", end));
        if (boundary > start + target / 2) end = boundary + 1;
      }
      const value = text.slice(start, end).trim();
      if (value) {
        chunks.push({
          id: `${document.id}-chunk-${chunks.length + 1}`,
          documentId: document.id,
          documentName: document.name,
          pageNumber: unit.pageNumber,
          sectionName: unit.sectionName,
          pageOrSection:
            unit.sectionName ?? (unit.pageNumber ? `Page ${unit.pageNumber}` : "Document"),
          extractionMethod: unit.method,
          text: value,
          order: chunks.length,
          createdAt,
          schemaVersion: DATABASE_VERSION,
        });
      }
      if (end >= text.length) break;
      start = Math.max(start + 1, end - overlap);
    }
  }
  return chunks;
}
