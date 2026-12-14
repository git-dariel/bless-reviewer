export const IMPORT_BATCH_STORAGE_KEY = "study-bloom:active-import-batch";

export type ReviewerWorkflow = "existing-reviewer" | "study-materials";
export type ActiveImportBatch = {
  moduleId: string;
  documentIds: string[];
  workflow?: ReviewerWorkflow;
};

export function saveActiveImportBatch(batch: ActiveImportBatch) {
  try {
    sessionStorage.setItem(IMPORT_BATCH_STORAGE_KEY, JSON.stringify(batch));
  } catch {
    // Processing falls back to pending documents when session storage is unavailable.
  }
}

export function readActiveImportBatch() {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(IMPORT_BATCH_STORAGE_KEY) ?? "[]");
    if (!value || typeof value !== "object") return undefined;
    const candidate = value as Partial<ActiveImportBatch>;
    if (typeof candidate.moduleId !== "string" || !Array.isArray(candidate.documentIds))
      return undefined;
    return {
      moduleId: candidate.moduleId,
      documentIds: candidate.documentIds.filter((id): id is string => typeof id === "string"),
      workflow:
        candidate.workflow === "existing-reviewer" || candidate.workflow === "study-materials"
          ? candidate.workflow
          : undefined,
    };
  } catch {
    return undefined;
  }
}
