import { OEM, createWorker, type Worker } from "tesseract.js";
import { DOCUMENT_ASSETS } from "@/engines/document/assets";
import { DocumentProcessingError, throwIfAborted } from "@/engines/document/errors";

export type OcrProgress = (progress: number, status: string) => void;

export async function recognizeImage(
  image: Blob | HTMLCanvasElement,
  options: { signal?: AbortSignal; onProgress?: OcrProgress } = {},
) {
  throwIfAborted(options.signal);
  let worker: Worker | undefined;
  const terminate = () => void worker?.terminate();
  options.signal?.addEventListener("abort", terminate, { once: true });
  try {
    worker = await createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: DOCUMENT_ASSETS.tesseractWorker,
      corePath: DOCUMENT_ASSETS.tesseractCore,
      langPath: DOCUMENT_ASSETS.tesseractLanguage,
      gzip: true,
      logger: (message) => {
        if (message.status === "recognizing text") {
          options.onProgress?.(Math.round(message.progress * 100), message.status);
        }
      },
    });
    throwIfAborted(options.signal);
    const result = await worker.recognize(image);
    throwIfAborted(options.signal);
    return result.data.text;
  } catch (error) {
    if (options.signal?.aborted) {
      throw new DocumentProcessingError("cancelled", "Document processing was cancelled.");
    }
    throw new DocumentProcessingError(
      "corrupted",
      "Local OCR could not read this image. Try a sharper PNG or JPEG with clear, upright text.",
      { cause: error },
    );
  } finally {
    options.signal?.removeEventListener("abort", terminate);
    await worker?.terminate().catch(() => undefined);
  }
}

export async function decodeHeic(blob: Blob) {
  if (typeof createImageBitmap !== "function") {
    throw new DocumentProcessingError(
      "heic_unsupported",
      "This browser cannot decode HEIC locally. On iPad, export the image as JPEG or PNG and retry.",
    );
  }
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
    bitmap.close();
    return canvas;
  } catch (error) {
    throw new DocumentProcessingError(
      "heic_unsupported",
      "HEIC decoding is not available in this browser. Convert the image to JPEG or PNG and retry.",
      { cause: error },
    );
  }
}
