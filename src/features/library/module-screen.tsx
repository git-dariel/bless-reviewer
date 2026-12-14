"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookOpenText, Check, FileText, PencilLine, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { PageHeading, RouteScreenSkeleton, StatePanel } from "@/components/shared/page-primitives";
import type { DocumentEntity } from "@/domain/local-data";
import { documentProcessingService, documentRepository } from "@/services/local";
import { useStudyStore } from "@/stores/study-store";

export function ModuleScreen() {
  const params = useParams<{ id: string }>();
  const moduleId = params.id ?? "";
  const initialized = useStudyStore((state) => state.initialized);
  const reload = useStudyStore((state) => state.reload);
  const moduleRecord = useStudyStore((state) => state.modules.find((item) => item.id === moduleId));
  const [documents, setDocuments] = useState<DocumentEntity[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  const [documentToDelete, setDocumentToDelete] = useState<DocumentEntity>();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();

  async function refresh(preferredId?: string) {
    const records = await documentRepository.listByModule(moduleId);
    setDocuments(records);
    const completed = records.filter((document) => document.extractionStatus === "completed");
    const selected = completed.find((document) => document.id === preferredId) ?? completed[0];
    setSelectedId(selected?.id);
    setText(selected?.extractedText ?? "");
  }

  useEffect(() => {
    if (!initialized || moduleRecord || !moduleId) return;
    void reload();
  }, [initialized, moduleId, moduleRecord, reload]);

  useEffect(() => {
    if (!moduleId) return;
    void documentRepository.listByModule(moduleId).then((records) => {
      setDocuments(records);
      const selected = records.find((document) => document.extractionStatus === "completed");
      setSelectedId(selected?.id);
      setText(selected?.extractedText ?? "");
    });
  }, [moduleId]);

  const selected = documents.find((document) => document.id === selectedId);
  const topics = useMemo(
    () => [...new Set(documents.flatMap((document) => document.topics ?? []))].slice(0, 12),
    [documents],
  );

  function selectDocument(document: DocumentEntity) {
    if (document.extractionStatus !== "completed") return;
    setSelectedId(document.id);
    setText(document.extractedText ?? "");
    setEditing(false);
    setSaved(false);
    setError(undefined);
  }

  async function saveCorrections() {
    if (!selected) return;
    setSaving(true);
    setError(undefined);
    try {
      await documentProcessingService.correctExtractedText(selected.id, text);
      await refresh(selected.id);
      setEditing(false);
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Corrections could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteDocument() {
    if (!documentToDelete) return;
    setDeleting(true);
    setDeleteError(undefined);
    try {
      const deletedId = documentToDelete.id;
      await documentRepository.delete(deletedId);
      await refresh(selectedId === deletedId ? undefined : selectedId);
      setEditing(false);
      setSaved(false);
      setDocumentToDelete(undefined);
    } catch (caught) {
      setDeleteError(
        caught instanceof Error ? caught.message : "The document could not be deleted.",
      );
    } finally {
      setDeleting(false);
    }
  }

  if (!initialized) {
    return <RouteScreenSkeleton label="Loading module" />;
  }

  if (!moduleRecord) {
    return (
      <StatePanel
        title="Module not found"
        description="This module is not in your local library."
        action={
          <Button asChild variant="outline">
            <Link href="/library">Back to library</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <PageHeading
        eyebrow="Module"
        title={moduleRecord.title}
        description={moduleRecord.description}
        actions={
          <Button asChild>
            <Link href={`/reviewers/new?moduleId=${encodeURIComponent(moduleId)}`}>
              Create reviewer
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
        <Card className="border-0 soft-shadow">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BookOpenText className="size-5 text-pink-ink" /> Source preview
            </CardTitle>
            {selected ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditing(!editing);
                  setSaved(false);
                }}
              >
                <PencilLine /> {editing ? "Cancel editing" : "Correct text"}
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            {selected ? (
              editing ? (
                <>
                  <Textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    className="min-h-72 leading-7"
                    aria-label={`Extracted text for ${selected.name}`}
                  />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">
                      Saving rebuilds this document&apos;s searchable chunks locally.
                    </p>
                    <Button
                      size="sm"
                      disabled={saving || !text.trim()}
                      onClick={() => void saveCorrections()}
                    >
                      {saving ? "Saving…" : "Save corrections"}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="min-h-72 rounded-xl bg-muted/70 p-5 leading-8">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {selected.name}
                    {selected.pageCount ? ` · ${selected.pageCount} pages` : ""}
                  </p>
                  <p className="whitespace-pre-wrap">{text}</p>
                </div>
              )
            ) : (
              <div className="grid min-h-72 place-items-center rounded-xl bg-muted/70 p-5 text-center text-sm text-muted-foreground">
                Import and process a document to review its extracted text here.
              </div>
            )}
            {saved ? (
              <p className="mt-3 flex items-center gap-1 text-sm font-bold text-success-ink">
                <Check className="size-4" /> Corrections and chunks saved locally.
              </p>
            ) : null}
            {error ? (
              <p
                className="mt-3 rounded-xl bg-error-soft p-3 text-sm font-bold text-error-ink"
                role="alert"
              >
                {error}
              </p>
            ) : null}
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-[21.75rem] space-y-3 overflow-y-auto pr-1">
                {documents.map((document) => (
                  <div
                    key={document.id}
                    className={`flex min-h-[4.75rem] items-center gap-2 rounded-xl border p-3 transition-colors ${selectedId === document.id ? "border-primary bg-blush/40" : "hover:bg-muted/60"}`}
                  >
                    <button
                      type="button"
                      disabled={document.extractionStatus !== "completed"}
                      onClick={() => selectDocument(document)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
                    >
                      <FileText className="size-5 shrink-0 text-pink-ink" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{document.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {formatBytes(document.size)} · {statusLabel(document)}
                        </span>
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 text-muted-foreground hover:bg-error-soft hover:text-error-ink"
                      aria-label={`Delete ${document.name}`}
                      onClick={() => {
                        setDeleteError(undefined);
                        setDocumentToDelete(document);
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                {!documents.length ? (
                  <p className="text-sm text-muted-foreground">No documents in this module.</p>
                ) : null}
              </div>
              {deleteError ? (
                <p
                  className="mt-3 rounded-xl bg-error-soft p-3 text-sm font-bold text-error-ink"
                  role="alert"
                >
                  {deleteError}
                </p>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Topic summary</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {topics.length > 0 ? (
                topics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-full bg-sage-soft px-3 py-1.5 text-sm font-bold text-success-ink"
                  >
                    {topic}
                  </span>
                ))
              ) : (
                <p className="w-full text-xs text-muted-foreground">
                  Topics will appear here once documents in this module are processed.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <AlertDialog
        open={Boolean(documentToDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDocumentToDelete(undefined);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this document?</AlertDialogTitle>
            <AlertDialogDescription>
              {documentToDelete?.name} and its extracted text will be removed from this device. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={() => void deleteDocument()}
            >
              {deleting ? "Deleting…" : "Delete document"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function statusLabel(document: DocumentEntity) {
  if (document.extractionStatus === "completed") return "text ready";
  if (document.extractionStatus === "failed") return "processing failed";
  if (document.extractionStatus === "cancelled") return "processing cancelled";
  return "stored locally";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
