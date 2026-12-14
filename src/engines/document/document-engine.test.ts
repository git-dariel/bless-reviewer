import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { afterEach, describe, expect, it } from "vitest";
import type { DocumentFormat } from "@/domain/local-data";
import { DocumentProcessingError } from "@/engines/document/errors";
import {
  chunkSource,
  detectTopics,
  identifySections,
  normalizeText,
} from "@/engines/document/normalize";
import { validateBatch, validateImportFile } from "@/engines/document/validation";
import { reconstructPdfText } from "@/engines/document/pdf";
import { DATABASE_VERSION, StudyDatabase } from "@/lib/db/database";
import { DexieDocumentRepository } from "@/services/local/dexie-document-repository";
import { DexieStudyRepository } from "@/services/local/dexie-study-repository";
import { LocalDocumentProcessingService } from "@/services/local/local-document-processing-service";

const databases: StudyDatabase[] = [];

function file(name: string, bytes: number[], type = "application/octet-stream") {
  return new File([new Uint8Array(bytes)], name, { type });
}

const signatures: Array<[string, number[], DocumentFormat]> = [
  ["notes.pdf", [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31], "pdf"],
  ["notes.docx", [0x50, 0x4b, 0x03, 0x04, 0x01], "docx"],
  ["notes.png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "png"],
  ["notes.jpg", [0xff, 0xd8, 0xff, 0xe0], "jpeg"],
  ["notes.txt", [0x44, 0x48, 0x43, 0x50], "txt"],
  ["notes.heic", [0, 0, 0, 20, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63], "heic"],
];

afterEach(() => databases.splice(0).forEach((database) => database.close()));

describe("document import validation", () => {
  it.each(signatures)("validates the signature for %s", async (name, bytes, format) => {
    expect((await validateImportFile(file(name, bytes))).format).toBe(format);
  });

  it("rejects unsupported, disguised, empty, duplicate and oversized files", async () => {
    await expect(validateImportFile(file("notes.exe", [1]))).rejects.toMatchObject({
      code: "unsupported",
    });
    await expect(validateImportFile(file("notes.pdf", [1, 2, 3]))).rejects.toMatchObject({
      code: "corrupted",
    });
    await expect(validateImportFile(file("notes.txt", []))).rejects.toMatchObject({
      code: "empty",
    });
    const selected = file("notes.txt", [65, 66, 67]);
    const validated = await validateImportFile(selected);
    await expect(
      validateImportFile(selected, { pendingHashes: new Set([validated.contentHash]) }),
    ).rejects.toMatchObject({ code: "duplicate" });
    await expect(validateImportFile(selected, { maxBytes: 2 })).rejects.toMatchObject({
      code: "oversized",
    });
    expect(() => validateBatch(Array.from({ length: 21 }, () => selected))).toThrow(
      "no more than 20",
    );
  });
});

describe("document normalization and source references", () => {
  it("reconstructs embedded PDF text into visual lines", () => {
    const text = reconstructPdfText([
      { str: "1. A question?", transform: [1, 0, 0, 1, 72, 700] },
      { str: "A. First", transform: [1, 0, 0, 1, 90, 680] },
      { str: "B. Second", transform: [1, 0, 0, 1, 90, 660] },
    ]);
    expect(text).toBe("1. A question?\nA. First\nB. Second");
  });

  it("cleans text, identifies sections and creates bounded page-aware chunks", () => {
    const cleaned = normalizeText(
      "NETWORK LAYERS\r\nThe trans-\nport layer.\u0000\n\n\nDHCP leases addresses.",
    );
    expect(cleaned).toContain("transport layer");
    const units = [{ text: cleaned.repeat(90), pageNumber: 3, method: "embedded-text" as const }];
    const sections = identifySections(units);
    const chunks = chunkSource({ id: "doc", name: "network.pdf" }, units, { now: "2026-01-01" });
    expect(sections[0].title).toBe("NETWORK LAYERS");
    expect(chunks.length).toBeGreaterThan(1);
    expect(
      chunks.every((chunk) => chunk.pageNumber === 3 && chunk.documentName === "network.pdf"),
    ).toBe(true);
    expect(Math.max(...chunks.map((chunk) => chunk.text.length))).toBeLessThanOrEqual(1200);
    expect(detectTopics(cleaned)).toContain("Layer");
  });
});

describe("local processing orchestration", () => {
  async function environment(format: DocumentFormat = "pdf") {
    const factory = new IDBFactory();
    const name = `documents-${crypto.randomUUID()}`;
    const database = new StudyDatabase(name, {
      indexedDB: factory,
      IDBKeyRange,
    });
    databases.push(database);
    const provider = () => database;
    const study = new DexieStudyRepository(provider);
    const documents = new DexieDocumentRepository(provider);
    await study.seedIfEmpty();
    const now = new Date().toISOString();
    await documents.create({
      id: "to-process",
      moduleId: "networking-fundamentals",
      name: `lesson.${format}`,
      mime: "application/octet-stream",
      size: 4,
      blob: new Blob(["data"]),
      format,
      contentHash: "hash",
      extractionStatus: "pending",
      createdAt: now,
      updatedAt: now,
      schemaVersion: DATABASE_VERSION,
    });
    return { database, documents, factory, name };
  }

  it("persists mixed PDF page methods, progress, topics, text and chunks atomically", async () => {
    const { database, documents, factory, name } = await environment();
    const service = new LocalDocumentProcessingService(documents, {
      extractPdf: async (_blob, options) => {
        options?.onPage?.(1, 2);
        options?.onPage?.(2, 2);
        return {
          pageCount: 2,
          units: [
            {
              text: "NETWORK BASICS\nTCP provides reliable delivery.",
              pageNumber: 1,
              method: "embedded-text",
            },
            { text: "DHCP assigns local network addresses.", pageNumber: 2, method: "ocr" },
          ],
        };
      },
      extractText: async () => "unused",
      recognizeImage: async () => "unused",
      decodeHeic: async () => {
        throw new Error("unused");
      },
    });
    const events: number[] = [];
    const result = await service.process("to-process", {
      onProgress: (progress) => events.push(progress.progress),
    });
    expect(result.extractionStatus).toBe("completed");
    expect(result.pageCount).toBe(2);
    expect(result.extractedText).toContain("DHCP");
    expect(events.at(-1)).toBe(100);
    const chunks = await documents.listChunks("to-process");
    expect(chunks.map((chunk) => [chunk.pageNumber, chunk.extractionMethod])).toEqual([
      [1, "embedded-text"],
      [2, "ocr"],
    ]);
    database.close();
    const reopened = new StudyDatabase(name, { indexedDB: factory, IDBKeyRange });
    databases.push(reopened);
    const restored = new DexieDocumentRepository(() => reopened);
    expect((await restored.get("to-process"))?.extractedText).toContain("DHCP");
    expect(await restored.listChunks("to-process")).toHaveLength(2);
  });

  it("persists cancellation, supports retry, and rebuilds chunks after corrections", async () => {
    const { documents } = await environment("txt");
    let attempts = 0;
    const service = new LocalDocumentProcessingService(documents, {
      extractPdf: async () => ({ units: [], pageCount: 0 }),
      extractText: async () => {
        attempts += 1;
        if (attempts === 1)
          throw new DocumentProcessingError("cancelled", "Document processing was cancelled.");
        return "SECTION ONE\nRetry succeeded with readable content.";
      },
      recognizeImage: async () => "unused",
      decodeHeic: async () => {
        throw new Error("unused");
      },
    });
    await expect(service.process("to-process")).rejects.toMatchObject({ code: "cancelled" });
    expect((await documents.get("to-process"))?.extractionStatus).toBe("cancelled");
    await service.retry("to-process");
    await service.correctExtractedText(
      "to-process",
      "CORRECTED NOTES\nA corrected DHCP explanation.",
    );
    expect((await documents.get("to-process"))?.extractedText).toContain("corrected DHCP");
    expect((await documents.listChunks("to-process"))[0].text).toContain("corrected DHCP");
  });
});
