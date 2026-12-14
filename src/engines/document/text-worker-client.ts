import mammoth from "mammoth";
import type { DocumentFormat } from "@/domain/local-data";
import { DocumentProcessingError, throwIfAborted } from "@/engines/document/errors";

async function extractTextInline(
  blob: Blob,
  format: Extract<DocumentFormat, "txt" | "docx">,
  signal?: AbortSignal,
): Promise<string> {
  throwIfAborted(signal);
  const buffer = await blob.arrayBuffer();
  try {
    if (format === "txt") {
      return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    }
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return result.value;
  } catch {
    throw new DocumentProcessingError(
      "corrupted",
      format === "docx"
        ? "This DOCX file is damaged, encrypted, or does not contain readable text."
        : "This text file is not valid UTF-8 text.",
    );
  }
}

export async function extractTextInWorker(
  blob: Blob,
  format: Extract<DocumentFormat, "txt" | "docx">,
  signal?: AbortSignal,
): Promise<string> {
  throwIfAborted(signal);
  if (typeof Worker === "undefined") {
    return extractTextInline(blob, format, signal);
  }
  const buffer = await blob.arrayBuffer();
  return new Promise<string>((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("../../workers/document-text.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      void extractTextInline(blob, format, signal).then(resolve, reject);
      return;
    }
    const id = crypto.randomUUID();
    const abort = () => {
      worker.terminate();
      reject(new DocumentProcessingError("cancelled", "Document processing was cancelled."));
    };
    signal?.addEventListener("abort", abort, { once: true });
    worker.onmessage = (event: MessageEvent<{ id: string; text?: string; error?: string }>) => {
      if (event.data.id !== id) return;
      signal?.removeEventListener("abort", abort);
      worker.terminate();
      if (event.data.error) {
        reject(
          new DocumentProcessingError(
            "corrupted",
            format === "docx"
              ? "This DOCX file is damaged, encrypted, or does not contain readable text."
              : "This text file is not valid UTF-8 text.",
          ),
        );
      } else {
        resolve(event.data.text ?? "");
      }
    };
    worker.onerror = () => {
      signal?.removeEventListener("abort", abort);
      worker.terminate();
      // Fall back to in-thread extraction if the worker script chunk is unavailable offline.
      void extractTextInline(blob, format, signal).then(resolve, reject);
    };
    worker.postMessage({ id, format, buffer }, [buffer]);
  });
}
