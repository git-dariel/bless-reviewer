export const IMPORT_BATCH_STORAGE_KEY = "study-bloom:active-import-batch";

export function saveActiveImportBatch(documentIds: string[]) {
  try {
    sessionStorage.setItem(IMPORT_BATCH_STORAGE_KEY, JSON.stringify(documentIds));
  } catch {
    // Processing falls back to pending documents when session storage is unavailable.
  }
}

export function readActiveImportBatch() {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(IMPORT_BATCH_STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}
