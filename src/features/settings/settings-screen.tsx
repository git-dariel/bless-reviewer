"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, CloudOff, Download, LockKeyhole, Smartphone, Trash2, Upload } from "lucide-react";
import { InstallBlessDialog } from "@/components/shared/install-bless-dialog";
import { PageHeading } from "@/components/shared/page-primitives";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import type { BackupPreview } from "@/domain/local-data";
import { backupService, settingsRepository } from "@/services/local";
import { useStudyStore } from "@/stores/study-store";

export function SettingsScreen() {
  const inputRef = useRef<HTMLInputElement>(null);
  const modules = useStudyStore((state) => state.modules.length);
  const reviewers = useStudyStore((state) => state.reviewers.length);
  const attempts = useStudyStore((state) => Object.keys(state.attempts).length);
  const reload = useStudyStore((state) => state.reload);
  const clearAllData = useStudyStore((state) => state.clearAllData);
  const [feedback, setFeedback] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [backupFile, setBackupFile] = useState<File>();
  const [preview, setPreview] = useState<BackupPreview>();
  const [clearOpen, setClearOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);

  useEffect(() => {
    void settingsRepository.get<boolean>("immediate-feedback").then((value) => {
      if (typeof value === "boolean") setFeedback(value);
    });
  }, []);

  async function updateFeedback(value: boolean) {
    setFeedback(value);
    try {
      await settingsRepository.set("immediate-feedback", value);
    } catch (caught) {
      setFeedback(!value);
      setError(caught instanceof Error ? caught.message : "The preference could not be saved.");
    }
  }

  async function exportBackup() {
    setBusy(true);
    setError(undefined);
    try {
      const blob = await backupService.export();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `bless-backup-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(
        "Backup export prepared. Keep it private because it contains your local study data.",
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The backup could not be exported.");
    } finally {
      setBusy(false);
    }
  }

  async function selectBackup(file?: File) {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    try {
      setPreview(await backupService.preview(file));
      setBackupFile(file);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The backup could not be validated.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function restore(mode: "merge" | "replace") {
    if (!backupFile) return;
    setBusy(true);
    setError(undefined);
    try {
      await backupService.import(backupFile, {
        mode,
        duplicates: mode === "merge" ? "skip" : "overwrite",
      });
      await reload();
      setMessage(
        mode === "merge"
          ? "Backup merged; duplicate records were kept unchanged."
          : "Local data was replaced from the validated backup.",
      );
      setBackupFile(undefined);
      setPreview(undefined);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The backup could not be restored.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeading title="Settings" />
      <InstallBlessDialog open={installOpen} onOpenChange={setInstallOpen} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Study preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex min-h-16 items-center justify-between gap-4 rounded-xl border p-4">
              <span>
                <span className="block font-bold">Immediate answer feedback</span>
                <span className="text-sm text-muted-foreground">
                  Show explanation after committing
                </span>
              </span>
              <Switch checked={feedback} onCheckedChange={(value) => void updateFeedback(value)} />
            </label>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Device & privacy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <SettingsLink
              href="/settings/offline"
              icon={CloudOff}
              title="Offline & storage"
              detail={`${modules} modules, ${reviewers} reviewers, and ${attempts} attempts saved locally`}
            />
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="flex min-h-16 w-full items-center gap-3 rounded-xl border p-4 text-left transition hover:border-primary hover:bg-blush/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink"
            >
              <Smartphone className="size-5 shrink-0 text-pink-ink" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Install Bless</span>
                <span className="block text-sm text-muted-foreground">
                  Add Bless to your Home Screen or desktop for offline studying
                </span>
              </span>
            </button>
            <div className="flex min-h-16 items-center gap-3 rounded-xl border p-4">
              <LockKeyhole className="size-5 text-pink-ink" />
              <div>
                <p className="font-bold">Private by design</p>
                <p className="text-sm text-muted-foreground">
                  No account; source files and reviewer processing never leave this device
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Backup</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-6 text-muted-foreground">
              Export a validated, versioned copy of local records and document blobs. Imports are
              checked before merge or replacement. Backup files contain private study content.
            </p>
            <input
              ref={inputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Choose Bless backup"
              onChange={(event) => void selectBackup(event.target.files?.[0])}
            />
            <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy} onClick={() => void exportBackup()}>
                  <Download /> Export backup
                </Button>
                <Button variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}>
                  <Upload /> Import backup
                </Button>
              </div>
              <Button variant="destructive" disabled={busy} onClick={() => setClearOpen(true)}>
                <Trash2 /> Remove all data
              </Button>
            </div>
            {message ? (
              <p
                role="status"
                className="mt-4 rounded-xl bg-sage-soft p-3 text-sm font-bold text-success-ink"
              >
                {message}
              </p>
            ) : null}
            {error ? (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-error-soft p-3 text-sm font-bold text-error-ink"
              >
                {error}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) {
            setPreview(undefined);
            setBackupFile(undefined);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Validated backup ready</DialogTitle>
            <DialogDescription>
              Exported {preview ? new Date(preview.exportedAt).toLocaleString() : ""}. Review the
              record count and choose how duplicates are handled.
            </DialogDescription>
          </DialogHeader>
          {preview ? (
            <div className="rounded-xl bg-muted p-4 text-sm">
              <p className="font-bold">
                {Object.values(preview.counts).reduce((total, count) => total + count, 0)} records ·{" "}
                {formatBytes(preview.bytes)}
              </p>
              <p className="mt-1 text-muted-foreground">
                Known duplicates:{" "}
                {Object.values(preview.duplicates).reduce((total, count) => total + count, 0)}
              </p>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => void restore("merge")}>
              Merge and skip duplicates
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => void restore("replace")}>
              Replace local data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={clearOpen}
        onOpenChange={(open) => {
          if (!open && !busy) setClearOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove all local data?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all modules, imported documents, reviewers, quiz
              attempts, and preferences stored on this device. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={async (event) => {
                event.preventDefault();
                setBusy(true);
                setError(undefined);
                setMessage(undefined);
                try {
                  await clearAllData();
                  setMessage("All local data has been removed from this device.");
                  setClearOpen(false);
                } catch (caught) {
                  setError(
                    caught instanceof Error ? caught.message : "Unable to remove local data.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Removing…" : "Remove all data"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SettingsLink({
  href,
  icon: Icon,
  title,
  detail,
}: {
  href: string;
  icon: typeof CloudOff;
  title: string;
  detail: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-16 items-center gap-3 rounded-xl border p-4 hover:bg-muted"
    >
      <Icon className="size-5 text-pink-ink" />
      <span className="flex-1">
        <span className="block font-bold">{title}</span>
        <span className="text-sm text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight className="size-4" />
    </Link>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
