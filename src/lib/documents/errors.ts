export type DocumentErrorCode =
  | "cancelled"
  | "corrupted"
  | "duplicate"
  | "empty"
  | "encrypted"
  | "heic_unsupported"
  | "oversized"
  | "too_many_pages"
  | "unsupported";

export class DocumentProcessingError extends Error {
  constructor(
    public readonly code: DocumentErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "DocumentProcessingError";
  }
}

export function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DocumentProcessingError("cancelled", "Document processing was cancelled.");
  }
}

export function toDocumentMessage(error: unknown) {
  if (error instanceof DocumentProcessingError) return error.message;
  if (error instanceof Error && error.name === "AbortError")
    return "Document processing was cancelled.";
  return "This document could not be processed. It may be damaged or use an unsupported encoding.";
}
