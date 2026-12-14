"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Check,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  UploadCloud,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeading } from "@/components/shared/page-primitives";
import type { DocumentFormat } from "@/domain/local-data";
import { DATABASE_VERSION } from "@/lib/db/database";
import { toDocumentMessage } from "@/engines/document/errors";
import { saveActiveImportBatch, type ReviewerWorkflow } from "@/engines/document/import-batch";
import { validateBatch, validateImportFile } from "@/engines/document/validation";
import { documentRepository, studyRepository } from "@/services/local";
import { useStudyStore } from "@/stores/study-store";

type QueueFile = {
  id: string;
  file: File;
  state: "checking" | "ready" | "invalid";
  format?: DocumentFormat;
  contentHash?: string;
  error?: string;
};

export function ImportScreen() {
  const router = useRouter();
  const requestedWorkflow = useSearchParams().get("workflow");
  const workflow: ReviewerWorkflow =
    requestedWorkflow === "existing-reviewer" ? "existing-reviewer" : "study-materials";
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<QueueFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function addFiles(selected: FileList | File[]) {
    const incoming = Array.from(selected);
    if (!incoming.length) return;
    setError(undefined);
    try {
      validateBatch([...files.map((item) => item.file), ...incoming]);
    } catch (caught) {
      setError(toDocumentMessage(caught));
      return;
    }
    const queued = incoming.map((file) => ({
      id: crypto.randomUUID(),
      file,
      state: "checking" as const,
    }));
    setFiles((current) => [...current, ...queued]);
    const existing: never[] = [];
    const hashes = new Set(files.flatMap((item) => (item.contentHash ? [item.contentHash] : [])));
    for (const item of queued) {
      try {
        const validated = await validateImportFile(item.file, { existing, pendingHashes: hashes });
        hashes.add(validated.contentHash);
        setFiles((current) =>
          current.map((file) =>
            file.id === item.id ? { ...file, state: "ready", ...validated } : file,
          ),
        );
      } catch (caught) {
        setFiles((current) =>
          current.map((file) =>
            file.id === item.id
              ? { ...file, state: "invalid", error: toDocumentMessage(caught) }
              : file,
          ),
        );
      }
    }
  }

  async function storeFiles() {
    const selected = files.filter(
      (item): item is QueueFile & { format: DocumentFormat; contentHash: string } =>
        item.state === "ready" && Boolean(item.format && item.contentHash),
    );
    if (!selected.length) return;
    setBusy(true);
    setError(undefined);
    try {
      const timestamp = new Date().toISOString();
      const moduleId = crypto.randomUUID();
      const firstName = selected[0].file.name.replace(/\.[^.]+$/, "").trim();
      await studyRepository.createModule({
        id: moduleId,
        title: firstName || "Study materials",
        description:
          workflow === "existing-reviewer"
            ? "Imported reviewer awaiting question and answer extraction"
            : `${selected.length} imported study document${selected.length === 1 ? "" : "s"}`,
        topicCount: 0,
        createdAt: timestamp,
        updatedAt: timestamp,
        schemaVersion: DATABASE_VERSION,
      });
      for (const item of selected) {
        await documentRepository.create({
          id: item.id,
          moduleId,
          name: item.file.name,
          mime: item.file.type || "application/octet-stream",
          size: item.file.size,
          blob: item.file,
          format: item.format,
          contentHash: item.contentHash,
          extractionStatus: "pending",
          processingProgress: 0,
          processingStage: "Waiting to process",
          createdAt: timestamp,
          updatedAt: timestamp,
          schemaVersion: DATABASE_VERSION,
        });
      }
      saveActiveImportBatch({
        moduleId,
        documentIds: selected.map((item) => item.id),
        workflow,
      });
      await useStudyStore.getState().reload();
      router.push("/import/process");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The files could not be stored locally.");
      setBusy(false);
    }
  }

  const readyCount = files.filter((file) => file.state === "ready").length;
  return (
    <div>
      <PageHeading
        eyebrow={
          workflow === "existing-reviewer"
            ? "Import a reviewer · Step 1 of 3"
            : "Create from study materials · Step 1 of 3"
        }
        title={
          workflow === "existing-reviewer"
            ? "Choose your examination or reviewer"
            : "Import study materials"
        }
        description={
          workflow === "existing-reviewer"
            ? "Upload an examination, questionnaire, or reviewer. Study Bloom will preserve its wording, detect questions, and map explicit answers for review."
            : "Choose one or more learning materials. Study Bloom will analyze explicit concepts and relationships locally without a generative model."
        }
      />
      <Card
        className="border-2 border-dashed border-primary/70 bg-blush/35"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void addFiles(event.dataTransfer.files);
        }}
      >
        <CardContent className="grid min-h-60 place-items-center p-6 text-center">
          <div>
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <UploadCloud />
            </span>
            <h2 className="mt-4 text-xl font-bold">
              {workflow === "existing-reviewer"
                ? "Drop your reviewer here, or choose from your device"
                : "Drop learning materials here, or choose from your device"}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              PDF, DOCX, PNG, JPEG, TXT, or HEIC · 25 MB each · 100 MB per batch
            </p>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.png,.jpg,.jpeg,.txt,.heic,.heif"
              className="sr-only"
              aria-label="Choose study files"
              onChange={(event) => void addFiles(event.target.files ?? [])}
            />
            <Button className="mt-5" onClick={() => inputRef.current?.click()}>
              Choose files
            </Button>
          </div>
        </CardContent>
      </Card>
      <section className="mt-7" aria-live="polite">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">File queue</h2>
          <span className="text-sm text-muted-foreground">
            {files.length} files · {readyCount} ready
          </span>
        </div>
        {files.length ? (
          <div className="space-y-3">
            {files.map((item) => (
              <div
                key={item.id}
                className="flex min-h-20 items-center gap-4 rounded-2xl border bg-card p-4"
              >
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-xl ${item.state === "invalid" ? "bg-error-soft text-error-ink" : "bg-blush text-pink-ink"}`}
                >
                  {item.format === "png" || item.format === "jpeg" || item.format === "heic" ? (
                    <ImageIcon />
                  ) : (
                    <FileText />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{item.file.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatBytes(item.file.size)}
                  </p>
                  {item.state === "checking" ? (
                    <p className="mt-1 flex items-center gap-1 text-xs font-bold text-muted-foreground">
                      <LoaderCircle className="size-3.5 animate-spin" /> Checking type and duplicate
                      content…
                    </p>
                  ) : item.state === "invalid" ? (
                    <p className="mt-1 flex items-center gap-1 text-xs font-bold text-error-ink">
                      <AlertCircle className="size-3.5" /> {item.error}
                    </p>
                  ) : (
                    <p className="mt-1 flex items-center gap-1 text-xs font-bold text-success-ink">
                      <Check className="size-3.5" /> Ready for local processing
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${item.file.name}`}
                  onClick={() =>
                    setFiles((current) => current.filter((file) => file.id !== item.id))
                  }
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
            No files selected yet.
          </p>
        )}
      </section>
      {error ? (
        <p
          className="mt-4 rounded-xl bg-error-soft p-3 text-sm font-bold text-error-ink"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href="/">Cancel</Link>
        </Button>
        <Button
          disabled={busy || readyCount === 0 || files.some((file) => file.state === "checking")}
          onClick={() => void storeFiles()}
        >
          {busy
            ? "Saving locally…"
            : `Import ${readyCount} valid file${readyCount === 1 ? "" : "s"}`}
        </Button>
      </div>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
