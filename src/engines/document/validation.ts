import type { DocumentEntity, DocumentFormat } from "@/domain/local-data";
import { DocumentProcessingError, throwIfAborted } from "@/engines/document/errors";

export const DEFAULT_FILE_LIMIT = 25 * 1024 * 1024;
export const DEFAULT_BATCH_LIMIT = 100 * 1024 * 1024;
export const DEFAULT_FILE_COUNT_LIMIT = 20;

export type ValidatedFile = {
  file: File;
  format: DocumentFormat;
  contentHash: string;
};

const extensionFormats: Record<string, DocumentFormat> = {
  pdf: "pdf",
  docx: "docx",
  png: "png",
  jpg: "jpeg",
  jpeg: "jpeg",
  txt: "txt",
  heic: "heic",
  heif: "heic",
};

function hasPrefix(bytes: Uint8Array, expected: number[]) {
  return expected.every((value, index) => bytes[index] === value);
}

function isHeic(bytes: Uint8Array) {
  if (bytes.length < 12 || new TextDecoder("ascii").decode(bytes.slice(4, 8)) !== "ftyp") {
    return false;
  }
  const brand = new TextDecoder("ascii").decode(bytes.slice(8, 12));
  return ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"].includes(brand);
}

function signatureMatches(format: DocumentFormat, bytes: Uint8Array) {
  if (format === "pdf") return new TextDecoder("ascii").decode(bytes.slice(0, 5)) === "%PDF-";
  if (format === "docx") return hasPrefix(bytes, [0x50, 0x4b, 0x03, 0x04]);
  if (format === "png") return hasPrefix(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (format === "jpeg") return hasPrefix(bytes, [0xff, 0xd8, 0xff]);
  if (format === "heic") return isHeic(bytes);
  if (format === "txt") return !bytes.slice(0, 4096).includes(0);
  return false;
}

export async function hashBlob(blob: Blob) {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function validateImportFile(
  file: File,
  options: {
    existing?: DocumentEntity[];
    pendingHashes?: Set<string>;
    maxBytes?: number;
    signal?: AbortSignal;
  } = {},
): Promise<ValidatedFile> {
  throwIfAborted(options.signal);
  if (!file.size) throw new DocumentProcessingError("empty", `${file.name} is empty.`);
  if (file.size > (options.maxBytes ?? DEFAULT_FILE_LIMIT)) {
    throw new DocumentProcessingError(
      "oversized",
      `${file.name} exceeds the 25 MB per-file limit.`,
    );
  }
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const format = extensionFormats[extension];
  if (!format) {
    throw new DocumentProcessingError(
      "unsupported",
      `${file.name} is not supported. Use PDF, DOCX, PNG, JPG, JPEG, TXT, or HEIC.`,
    );
  }
  const header = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
  if (!signatureMatches(format, header)) {
    throw new DocumentProcessingError(
      "corrupted",
      `${file.name} does not match its file type or may be corrupted.`,
    );
  }
  const contentHash = await hashBlob(file);
  if (
    options.pendingHashes?.has(contentHash) ||
    options.existing?.some((document) => document.contentHash === contentHash)
  ) {
    throw new DocumentProcessingError("duplicate", `${file.name} is already in this module.`);
  }
  throwIfAborted(options.signal);
  return { file, format, contentHash };
}

export function validateBatch(files: File[]) {
  if (files.length > DEFAULT_FILE_COUNT_LIMIT) {
    throw new DocumentProcessingError(
      "oversized",
      `Choose no more than ${DEFAULT_FILE_COUNT_LIMIT} files at a time.`,
    );
  }
  if (files.reduce((total, file) => total + file.size, 0) > DEFAULT_BATCH_LIMIT) {
    throw new DocumentProcessingError(
      "oversized",
      "The selected files exceed the 100 MB batch limit.",
    );
  }
}
