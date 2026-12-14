import type { SourceUnit } from "@/engines/document/normalize";
import { DOCUMENT_ASSETS } from "@/engines/document/assets";
import { DocumentProcessingError, throwIfAborted } from "@/engines/document/errors";
import { recognizeImage, type OcrProgress } from "@/engines/document/ocr";

export const MAX_PDF_PAGES = 200;

type PositionedTextItem = {
  str: string;
  transform: number[];
  hasEOL?: boolean;
};

/** Preserve visible PDF lines instead of flattening every text item into one paragraph. */
export function reconstructPdfText(items: unknown[]) {
  const textItems = items.filter(
    (item): item is PositionedTextItem =>
      typeof item === "object" &&
      item !== null &&
      "str" in item &&
      typeof item.str === "string" &&
      "transform" in item &&
      Array.isArray(item.transform),
  );
  const lines: Array<{ y: number; items: Array<{ x: number; text: string }> }> = [];
  for (const item of textItems) {
    const text = item.str.trim();
    if (!text) continue;
    const x = Number(item.transform[4] ?? 0);
    const y = Number(item.transform[5] ?? 0);
    let line = lines.find((candidate) => Math.abs(candidate.y - y) <= 2);
    if (!line) {
      line = { y, items: [] };
      lines.push(line);
    }
    line.items.push({ x, text });
  }
  return lines
    .sort((left, right) => right.y - left.y)
    .map((line) =>
      line.items
        .sort((left, right) => left.x - right.x)
        .map((item) => item.text)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join("\n");
}

export async function extractPdf(
  blob: Blob,
  options: {
    signal?: AbortSignal;
    onPage?: (page: number, total: number) => void;
    onOcrProgress?: OcrProgress;
  } = {},
): Promise<{ units: SourceUnit[]; pageCount: number }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = DOCUMENT_ASSETS.pdfWorker;
  const data = new Uint8Array(await blob.arrayBuffer());
  let loadingTask: ReturnType<typeof pdfjs.getDocument> | undefined;
  try {
    loadingTask = pdfjs.getDocument({ data });
    const pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_PDF_PAGES) {
      await loadingTask.destroy();
      throw new DocumentProcessingError(
        "too_many_pages",
        `This PDF has ${pdf.numPages} pages; the local limit is ${MAX_PDF_PAGES}. Split it into smaller files and retry.`,
      );
    }
    const units: SourceUnit[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      throwIfAborted(options.signal);
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const embeddedText = reconstructPdfText(content.items);
      if (embeddedText.replace(/\W/g, "").length >= 24) {
        units.push({ text: embeddedText, pageNumber, method: "embedded-text" });
      } else {
        const viewport = page.getViewport({ scale: 1.6 });
        const scale = Math.min(1, Math.sqrt(4_000_000 / (viewport.width * viewport.height)));
        const renderViewport = page.getViewport({ scale: 1.6 * scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(renderViewport.width);
        canvas.height = Math.ceil(renderViewport.height);
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("Canvas is unavailable");
        await page.render({ canvas, canvasContext: context, viewport: renderViewport }).promise;
        const text = await recognizeImage(canvas, {
          signal: options.signal,
          onProgress: options.onOcrProgress,
        });
        units.push({ text, pageNumber, method: "ocr" });
        canvas.width = 0;
        canvas.height = 0;
      }
      page.cleanup();
      options.onPage?.(pageNumber, pdf.numPages);
    }
    await loadingTask.destroy();
    return { units, pageCount: pdf.numPages };
  } catch (error) {
    await loadingTask?.destroy().catch(() => undefined);
    if (error instanceof DocumentProcessingError) throw error;
    const name = error instanceof Error ? error.name : "";
    if (name === "PasswordException") {
      throw new DocumentProcessingError(
        "encrypted",
        "This PDF is password-protected. Remove the password and import it again.",
      );
    }
    throw new DocumentProcessingError(
      "corrupted",
      "This PDF is corrupted or uses a feature that cannot be processed locally.",
      { cause: error },
    );
  }
}
