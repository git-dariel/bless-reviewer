import type {
  DocumentProcessingService,
  DocumentRepository,
  ProcessingProgress,
} from "@/application/contracts";
import type { DocumentEntity } from "@/domain/local-data";
import { DocumentProcessingError, throwIfAborted, toDocumentMessage } from "@/engines/document/errors";
import {
  normalizeText,
  detectTopics,
  identifySections,
  chunkSource,
  type SourceUnit,
} from "@/engines/document/normalize";
import { decodeHeic, recognizeImage } from "@/engines/document/ocr";
import { extractPdf } from "@/engines/document/pdf";
import { extractTextInWorker } from "@/engines/document/text-worker-client";
import { DATABASE_VERSION } from "@/lib/db/database";

type ProcessorDependencies = {
  extractPdf: typeof extractPdf;
  extractText: typeof extractTextInWorker;
  recognizeImage: typeof recognizeImage;
  decodeHeic: typeof decodeHeic;
};

const defaultDependencies: ProcessorDependencies = {
  extractPdf,
  extractText: extractTextInWorker,
  recognizeImage,
  decodeHeic,
};

export class LocalDocumentProcessingService implements DocumentProcessingService {
  constructor(
    private readonly documents: DocumentRepository,
    private readonly dependencies: ProcessorDependencies = defaultDependencies,
  ) {}

  private async report(
    document: DocumentEntity,
    progress: number,
    stage: string,
    callback?: (progress: ProcessingProgress) => void,
  ) {
    document.processingProgress = progress;
    document.processingStage = stage;
    document.updatedAt = new Date().toISOString();
    await this.documents.update(document);
    callback?.({ documentId: document.id, progress, stage });
  }

  async process(
    documentId: string,
    options: { signal?: AbortSignal; onProgress?: (progress: ProcessingProgress) => void } = {},
  ) {
    const document = await this.documents.get(documentId);
    if (!document) throw new Error("Document not found");
    document.extractionStatus = "processing";
    document.error = undefined;
    await this.report(document, 2, "Validating local file", options.onProgress);
    try {
      throwIfAborted(options.signal);
      const format = document.format;
      if (!format) {
        throw new DocumentProcessingError(
          "unsupported",
          "This older document has no recognized file type.",
        );
      }
      let units: SourceUnit[] = [];
      let pageCount: number | undefined;
      if (format === "pdf") {
        await this.report(document, 8, "Reading PDF pages", options.onProgress);
        const result = await this.dependencies.extractPdf(document.blob, {
          signal: options.signal,
          onPage: (page, total) => {
            const progress = 10 + Math.round((page / total) * 68);
            options.onProgress?.({
              documentId,
              progress,
              stage: `Reading page ${page} of ${total}`,
            });
          },
          onOcrProgress: (ocrProgress) => {
            options.onProgress?.({
              documentId,
              progress: 45,
              stage: `Running local OCR (${ocrProgress}%)`,
            });
          },
        });
        units = result.units;
        pageCount = result.pageCount;
      } else if (format === "txt" || format === "docx") {
        await this.report(
          document,
          15,
          format === "docx" ? "Reading DOCX structure" : "Reading text",
          options.onProgress,
        );
        units = [
          {
            text: await this.dependencies.extractText(document.blob, format, options.signal),
            method: format === "docx" ? "docx" : "plain-text",
          },
        ];
      } else {
        await this.report(document, 15, "Starting local OCR", options.onProgress);
        const image =
          format === "heic" ? await this.dependencies.decodeHeic(document.blob) : document.blob;
        units = [
          {
            text: await this.dependencies.recognizeImage(image, {
              signal: options.signal,
              onProgress: (progress) =>
                options.onProgress?.({
                  documentId,
                  progress: 15 + Math.round(progress * 0.62),
                  stage: `Running local OCR (${progress}%)`,
                }),
            }),
            method: "ocr",
          },
        ];
        if (image instanceof HTMLCanvasElement) {
          image.width = 0;
          image.height = 0;
        }
      }
      throwIfAborted(options.signal);
      await this.report(document, 82, "Cleaning and organizing text", options.onProgress);
      const normalizedUnits = units
        .map((unit) => ({ ...unit, text: normalizeText(unit.text) }))
        .filter((unit) => unit.text.length > 0);
      const extractedText = normalizedUnits.map((unit) => unit.text).join("\n\n");
      if (!extractedText) {
        throw new DocumentProcessingError(
          "empty",
          "No readable text was found. Try a clearer scan or a document containing selectable text.",
        );
      }
      const sections = identifySections(normalizedUnits);
      const chunkUnits =
        document.format === "docx" && sections.length
          ? sections.map((section) => ({
              text: section.text,
              sectionName: section.title,
              pageNumber: section.pageNumber,
              method: "docx" as const,
            }))
          : normalizedUnits;
      const now = new Date().toISOString();
      const chunks = chunkSource(document, chunkUnits, { now });
      document.extractedText = extractedText;
      document.sections = sections;
      document.topics = detectTopics(extractedText);
      document.pageCount = pageCount;
      document.extractionStatus = "completed";
      document.processingProgress = 100;
      document.processingStage = "Ready to review";
      document.processedAt = now;
      document.updatedAt = now;
      document.schemaVersion = DATABASE_VERSION;
      await this.documents.saveProcessingResult(document, chunks);
      options.onProgress?.({ documentId, progress: 100, stage: "Ready to review" });
      return document;
    } catch (error) {
      const cancelled =
        options.signal?.aborted ||
        (error instanceof DocumentProcessingError && error.code === "cancelled");
      document.extractionStatus = cancelled ? "cancelled" : "failed";
      document.processingStage = cancelled ? "Cancelled" : "Needs attention";
      document.error = toDocumentMessage(error);
      document.updatedAt = new Date().toISOString();
      await this.documents.update(document);
      throw error;
    }
  }

  async retry(
    documentId: string,
    options: { signal?: AbortSignal; onProgress?: (progress: ProcessingProgress) => void } = {},
  ) {
    const document = await this.documents.get(documentId);
    if (!document) throw new Error("Document not found");
    document.extractionStatus = "pending";
    document.processingProgress = 0;
    document.error = undefined;
    await this.documents.update(document);
    return this.process(documentId, options);
  }

  async correctExtractedText(documentId: string, text: string) {
    const document = await this.documents.get(documentId);
    if (!document) throw new Error("Document not found");
    const extractedText = normalizeText(text);
    if (!extractedText) {
      throw new DocumentProcessingError("empty", "Extracted text cannot be empty.");
    }
    const method = document.format === "docx" ? "docx" : "plain-text";
    const units: SourceUnit[] = [{ text: extractedText, method }];
    const now = new Date().toISOString();
    document.extractedText = extractedText;
    document.sections = identifySections(units);
    document.topics = detectTopics(extractedText);
    document.extractionStatus = "completed";
    document.processingProgress = 100;
    document.processingStage = "Corrections saved";
    document.processedAt = now;
    document.updatedAt = now;
    await this.documents.saveProcessingResult(document, chunkSource(document, units, { now }));
    return document;
  }
}
