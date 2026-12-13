/// <reference lib="webworker" />

import * as mammoth from "mammoth";

type Request = { id: string; format: "txt" | "docx"; buffer: ArrayBuffer };

function decodeHtml(value: string) {
  const entities: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
  };
  return value.replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (match, entity: string) => {
    if (entity.startsWith("#x")) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith("#")) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return entities[entity] ?? match;
  });
}

async function extract(request: Request) {
  if (request.format === "txt") {
    return new TextDecoder("utf-8", { fatal: true }).decode(request.buffer);
  }
  const [raw, converted] = await Promise.all([
    mammoth.extractRawText({ arrayBuffer: request.buffer }),
    mammoth.convertToHtml({ arrayBuffer: request.buffer }),
  ]);
  const structured = decodeHtml(
    converted.value
      .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, "\n# $2\n")
      .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
      .replace(/<\/(p|ul|ol|table|tr)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  ).trim();
  return structured || raw.value;
}

self.onmessage = async (event: MessageEvent<Request>) => {
  try {
    const text = await extract(event.data);
    self.postMessage({ id: event.data.id, text });
  } catch (error) {
    self.postMessage({
      id: event.data.id,
      error: error instanceof Error ? error.message : "Unable to read this document.",
    });
  }
};

export {};
