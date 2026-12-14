import type { DocumentFormat } from "@/domain/local-data";
import { DocumentProcessingError, throwIfAborted } from "@/engines/document/errors";

export async function extractTextInWorker(
  blob: Blob,
  format: Extract<DocumentFormat, "txt" | "docx">,
  signal?: AbortSignal,
) {
  throwIfAborted(signal);
  const buffer = await blob.arrayBuffer();
  return new Promise<string>((resolve, reject) => {
    const worker = new Worker(new URL("../../workers/document-text.worker.ts", import.meta.url), {
      type: "module",
    });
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
      reject(
        new DocumentProcessingError("corrupted", "The document text worker stopped unexpectedly."),
      );
    };
    worker.postMessage({ id, format, buffer }, [buffer]);
  });
}
