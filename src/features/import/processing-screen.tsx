"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, FileText, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeading } from "@/components/shared/page-primitives";
import type { DocumentEntity } from "@/domain/local-data";
import { readActiveImportBatch } from "@/engines/document/import-batch";
import { documentProcessingService, documentRepository } from "@/services/local";

export function ProcessingScreen() {
  const [documents, setDocuments] = useState<DocumentEntity[]>([]);
  const [running, setRunning] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [workflow, setWorkflow] = useState<"existing-reviewer" | "study-materials">(
    "study-materials",
  );
  const controller = useRef<AbortController | undefined>(undefined);
  const batchIds = useRef<Set<string>>(new Set());
  const moduleId = useRef<string | undefined>(undefined);

  const selectActiveBatch = useCallback((records: DocumentEntity[]) => {
    if (batchIds.current.size) {
      return records.filter((document) => batchIds.current.has(document.id));
    }
    return records.filter((document) =>
      ["pending", "processing", "failed", "cancelled"].includes(document.extractionStatus),
    );
  }, []);

  const refresh = useCallback(async () => {
    if (!moduleId.current) return [];
    const records = await documentRepository.listByModule(moduleId.current);
    setDocuments(selectActiveBatch(records).filter((document) => document.format));
    setLoaded(true);
    return records;
  }, [selectActiveBatch]);

  const processDocuments = useCallback(
    async (records: DocumentEntity[]) => {
      const pending = selectActiveBatch(records).filter(
        (document) => document.extractionStatus === "pending",
      );
      if (!pending.length) return;
      const abortController = new AbortController();
      controller.current = abortController;
      setRunning(true);
      for (const document of pending) {
        if (abortController.signal.aborted) break;
        try {
          await documentProcessingService.process(document.id, {
            signal: abortController.signal,
            onProgress: (progress) =>
              setDocuments((current) =>
                current.map((item) =>
                  item.id === document.id
                    ? {
                        ...item,
                        extractionStatus: "processing",
                        processingProgress: progress.progress,
                        processingStage: progress.stage,
                      }
                    : item,
                ),
              ),
          });
        } catch {
          // The persisted document state carries a safe, actionable error for the UI.
        }
        await refresh();
      }
      setRunning(false);
      await refresh();
    },
    [refresh, selectActiveBatch],
  );

  useEffect(() => {
    let active = true;
    const batch = readActiveImportBatch();
    moduleId.current = batch?.moduleId;
    if (batch?.workflow) {
      queueMicrotask(() => setWorkflow(batch.workflow ?? "study-materials"));
    }
    batchIds.current = new Set(batch?.documentIds ?? []);
    if (!moduleId.current) {
      setLoaded(true);
      return;
    }
    void documentRepository.listByModule(moduleId.current).then((records) => {
      if (!active) return;
      setDocuments(selectActiveBatch(records).filter((document) => document.format));
      setLoaded(true);
      void processDocuments(records);
    });
    return () => {
      active = false;
      controller.current?.abort();
    };
  }, [processDocuments, selectActiveBatch]);

  async function retry(document: DocumentEntity) {
    setRunning(true);
    const abortController = new AbortController();
    controller.current = abortController;
    try {
      await documentProcessingService.retry(document.id, {
        signal: abortController.signal,
        onProgress: (progress) =>
          setDocuments((current) =>
            current.map((item) =>
              item.id === document.id
                ? {
                    ...item,
                    extractionStatus: "processing",
                    processingProgress: progress.progress,
                    processingStage: progress.stage,
                  }
                : item,
            ),
          ),
      });
    } catch {
      // Error is persisted and displayed below.
    }
    setRunning(false);
    await refresh();
  }

  const processable = documents;
  const activeModuleId = processable[0]?.moduleId;
  const completed = processable.filter(
    (document) => document.extractionStatus === "completed",
  ).length;
  const overall = processable.length
    ? Math.round(
        processable.reduce((total, document) => total + (document.processingProgress ?? 0), 0) /
          processable.length,
      )
    : 0;
  const hasErrors = processable.some((document) =>
    ["failed", "cancelled"].includes(document.extractionStatus),
  );
  const done = processable.length > 0 && completed === processable.length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        eyebrow={
          workflow === "existing-reviewer"
            ? "Import a reviewer · Step 2 of 3"
            : "Create from study materials · Step 2 of 3"
        }
        title={
          workflow === "existing-reviewer"
            ? "Reading reviewer structure"
            : "Preparing your materials"
        }
        description={
          workflow === "existing-reviewer"
            ? "Text extraction and OCR run locally. Next, Study Bloom will classify the document and map questions to explicit answers."
            : "Text extraction and OCR run entirely on this device. You can cancel without changing the original files."
        }
      />
      <Card className="border-0 soft-shadow">
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blush text-pink-ink">
              {hasErrors && !running ? (
                <AlertTriangle />
              ) : done ? (
                <Check />
              ) : (
                <LoaderCircle
                  className={running ? "animate-spin motion-reduce:animate-none" : ""}
                />
              )}
            </span>
            <div className="flex-1">
              <h2 className="text-xl font-bold">
                {!loaded
                  ? "Loading local files"
                  : done
                    ? "Processing complete"
                    : hasErrors && !running
                      ? "Some files need attention"
                      : running
                        ? "Extracting readable text"
                        : "No files waiting to process"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {overall}% · {completed} of {processable.length} ready
              </p>
              <Progress
                value={overall}
                className="mt-5 h-2.5 [&_[data-slot=progress-indicator]]:bg-sage"
              />
            </div>
          </div>
          <div className="mt-7 space-y-3" aria-live="polite">
            {processable.map((document) => (
              <Stage
                key={document.id}
                document={document}
                onRetry={() => void retry(document)}
                disabled={running}
              />
            ))}
            {loaded && !processable.length ? (
              <p className="rounded-xl border p-5 text-sm text-muted-foreground">
                There are no newly imported documents. Return to import to choose files.
              </p>
            ) : null}
          </div>
          <div className="mt-7 flex flex-wrap justify-end gap-3">
            {running ? (
              <Button variant="outline" onClick={() => controller.current?.abort()}>
                <X /> Cancel processing
              </Button>
            ) : null}
            {!running && !done ? (
              <Button variant="outline" asChild>
                <Link href="/import">Choose files</Link>
              </Button>
            ) : null}
            {completed > 0 ? (
              <Button asChild>
                <Link
                  href={
                    workflow === "existing-reviewer"
                      ? `/reviewers/import-preview?moduleId=${activeModuleId}`
                      : `/modules/${activeModuleId}`
                  }
                >
                  {workflow === "existing-reviewer"
                    ? "Review detected questions"
                    : "Review extracted text"}
                </Link>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Stage({
  document,
  onRetry,
  disabled,
}: {
  document: DocumentEntity;
  onRetry: () => void;
  disabled: boolean;
}) {
  const failed =
    document.extractionStatus === "failed" || document.extractionStatus === "cancelled";
  const done = document.extractionStatus === "completed";
  return (
    <div className="flex items-center gap-3 rounded-xl border p-4">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-lg ${failed ? "bg-error-soft text-error-ink" : done ? "bg-sage-soft text-success-ink" : "bg-muted text-muted-foreground"}`}
      >
        {failed ? (
          <AlertTriangle className="size-4" />
        ) : done ? (
          <Check className="size-4" />
        ) : document.extractionStatus === "processing" ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <FileText className="size-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{document.name}</p>
        <p className={`text-sm ${failed ? "text-error-ink" : "text-muted-foreground"}`}>
          {failed ? document.error : (document.processingStage ?? "Waiting to process")}
        </p>
      </div>
      {failed ? (
        <Button variant="outline" size="sm" disabled={disabled} onClick={onRetry}>
          Retry
        </Button>
      ) : (
        <span className="text-sm font-bold text-muted-foreground">
          {document.processingProgress ?? 0}%
        </span>
      )}
    </div>
  );
}
