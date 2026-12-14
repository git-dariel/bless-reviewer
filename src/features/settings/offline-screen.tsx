"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Database,
  Download,
  FileText,
  RefreshCw,
  ScanText,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { InstallBlessDialog } from "@/components/shared/install-bless-dialog";
import { PageHeading } from "@/components/shared/page-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import type { StorageSnapshot } from "@/domain/local-data";
import {
  clearAppCachesOnly,
  inspectOfflineDiagnostics,
  prepareOfflineResources,
  type OfflineDiagnostics,
  type OfflineReadinessLevel,
  type PreparationProgress,
} from "@/lib/pwa/offline-manager";
import { backupService, storageService } from "@/services/local";
import { usePwaStore } from "@/stores/pwa-store";
import { useStudyStore } from "@/stores/study-store";

function formatBytes(value?: number) {
  if (value === undefined) return "Not reported";
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

const readinessCopy: Record<
  OfflineReadinessLevel,
  { label: string; detail: string; tone: "success" | "warn" | "neutral" }
> = {
  ready_full: {
    label: "Ready for offline studying, importing & OCR",
    detail:
      "App shell, routes, PDF worker, and English OCR resources are verified in browser cache.",
    tone: "success",
  },
  ready_import: {
    label: "Ready for offline studying & reviewer importing",
    detail:
      "App shell, routes, and PDF/DOCX/TXT tools are cached. Prepare OCR resources for scanned images.",
    tone: "success",
  },
  ready_study: {
    label: "Ready for offline studying",
    detail:
      "Saved reviewers and quizzes work offline. Prepare PDF and OCR resources for offline imports.",
    tone: "warn",
  },
  partial: {
    label: "Partially prepared",
    detail:
      "Some offline assets are missing or were evicted by the browser. Repair to restore full offline support.",
    tone: "warn",
  },
  not_prepared: {
    label: "Offline preparation required",
    detail:
      "Prepare Bless while online so routes, PDF processing, and OCR stay available without internet.",
    tone: "neutral",
  },
  unsupported: {
    label: "Offline cache unavailable",
    detail: "This browser context does not expose Cache Storage (for example, restricted private mode).",
    tone: "warn",
  },
};

export function OfflineScreen() {
  const isOnline = usePwaStore((state) => state.isOnline);
  const isStandalone = usePwaStore((state) => state.isStandalone);
  const swStatus = usePwaStore((state) => state.swStatus);
  const swError = usePwaStore((state) => state.swError);
  const applyWaitingUpdate = usePwaStore((state) => state.applyWaitingUpdate);

  const moduleCount = useStudyStore((state) => state.modules.length);
  const reviewerCount = useStudyStore((state) => state.reviewers.length);
  const attemptCount = useStudyStore((state) => Object.keys(state.attempts).length);

  const [storage, setStorage] = useState<StorageSnapshot>();
  const [diagnostics, setDiagnostics] = useState<OfflineDiagnostics>();
  const [includeOcr, setIncludeOcr] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [progress, setProgress] = useState<PreparationProgress>();
  const [prepError, setPrepError] = useState<string>();
  const [statusMessage, setStatusMessage] = useState<string>();
  const [installOpen, setInstallOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const refreshStatus = useCallback(async () => {
    const [est, diag] = await Promise.all([
      storageService.estimate(),
      inspectOfflineDiagnostics(),
    ]);
    setStorage(est);
    setDiagnostics(diag);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([storageService.estimate(), inspectOfflineDiagnostics()]).then(
      ([est, diag]) => {
        if (!active) return;
        setStorage(est);
        setDiagnostics(diag);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  async function handlePrepare() {
    if (preparing) return;
    if (!navigator.onLine) {
      setPrepError("Reconnect to the internet to download missing offline resources.");
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setPreparing(true);
    setPrepError(undefined);
    setStatusMessage(undefined);
    try {
      const result = await prepareOfflineResources({
        includeOcr,
        signal: controller.signal,
        onProgress: setProgress,
      });
      if (result.failed.length > 0) {
        setPrepError(
          `${result.failed.length} resource${result.failed.length === 1 ? "" : "s"} could not be cached. Retry when your connection is stable.`,
        );
      } else {
        setStatusMessage("Offline resources verified and cached.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setPrepError("Offline preparation was cancelled. Previously cached resources remain intact.");
      } else {
        setPrepError(
          error instanceof Error ? error.message : "Offline preparation failed. Please try again.",
        );
      }
    } finally {
      abortRef.current = null;
      setPreparing(false);
      await refreshStatus();
    }
  }

  function handleCancelPrepare() {
    abortRef.current?.abort();
  }

  async function handleClearAppCaches() {
    const removed = await clearAppCachesOnly();
    setProgress(undefined);
    setPrepError(undefined);
    setStatusMessage(
      removed > 0
        ? "Cleared cached application files. Your saved reviewers, documents, and quiz history were not touched."
        : "No application caches needed clearing.",
    );
    await refreshStatus();
  }

  async function exportBackup() {
    const blob = await backupService.export();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bless-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Backup exported.");
  }

  const readiness = diagnostics?.readiness ?? "not_prepared";
  const readinessInfo = readinessCopy[readiness];
  const progressPercent =
    progress && progress.total > 0 ? Math.round((progress.completed / progress.total) * 100) : 0;
  const hasMissing =
    diagnostics !== undefined &&
    (diagnostics.shell.missing.length > 0 ||
      diagnostics.pdf.missing.length > 0 ||
      (includeOcr && diagnostics.ocr.missing.length > 0));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeading
        title="Offline Manager"
        actions={
          <Button variant="outline" onClick={() => setInstallOpen(true)}>
            <Smartphone className="size-4" />
            {isStandalone ? "Installed" : "Install Bless"}
          </Button>
        }
      />

      <InstallBlessDialog open={installOpen} onOpenChange={setInstallOpen} />

      {/* Primary Offline Readiness & Preparation Card */}
      <Card className="border-primary/35 soft-shadow">
        <CardContent className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={readinessInfo.tone === "success" ? "default" : "outline"}
                  className={
                    readinessInfo.tone === "success"
                      ? "bg-sage-soft text-success-ink hover:bg-sage-soft"
                      : undefined
                  }
                >
                  {readinessInfo.label}
                </Badge>
                <Badge variant="outline" className="gap-1">
                  {isOnline ? (
                    <>
                      <Wifi className="size-3.5 text-success-ink" /> Online
                    </>
                  ) : (
                    <>
                      <WifiOff className="size-3.5 text-error-ink" /> Offline
                    </>
                  )}
                </Badge>
                <Badge variant="secondary">
                  {isStandalone ? "Standalone app" : "Browser mode"}
                </Badge>
              </div>
              <p className="pt-1 text-sm leading-6 text-muted-foreground">
                {readinessInfo.detail}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 self-start"
              onClick={() => void refreshStatus()}
              disabled={preparing}
            >
              <RefreshCw className="size-4" />
              Recheck
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <ResourceTile
              title="App shell & routes"
              cached={diagnostics?.shell.cached ?? 0}
              total={diagnostics?.shell.total ?? 0}
            />
            <ResourceTile
              title="PDF & document tools"
              cached={diagnostics?.pdf.cached ?? 0}
              total={diagnostics?.pdf.total ?? 0}
            />
            <ResourceTile
              title="OCR & English data"
              cached={diagnostics?.ocr.cached ?? 0}
              total={diagnostics?.ocr.total ?? 0}
            />
          </div>

          <label className="flex items-center justify-between gap-4 rounded-xl border bg-background px-4 py-3 text-sm">
            <div>
              <p className="font-bold">Include offline OCR language & engine files</p>
              <p className="text-xs text-muted-foreground">
                Needed only for scanning image-based or scanned PDFs while offline.
              </p>
            </div>
            <Switch checked={includeOcr} onCheckedChange={setIncludeOcr} disabled={preparing} />
          </label>

          {preparing && progress ? (
            <div className="space-y-2 rounded-xl border bg-muted/40 p-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate">{progress.currentLabel}</span>
                <span className="shrink-0">
                  {progress.completed}/{progress.total} ({progressPercent}%)
                </span>
              </div>
              <Progress
                value={progressPercent}
                className="h-2 [&_[data-slot=progress-indicator]]:bg-sage"
              />
            </div>
          ) : null}

          {prepError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl bg-error-soft p-3 text-xs font-semibold text-error-ink"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>{prepError}</span>
            </div>
          ) : null}

          {statusMessage ? (
            <p role="status" className="text-xs font-semibold text-success-ink">
              {statusMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2.5">
            {preparing ? (
              <Button variant="outline" onClick={handleCancelPrepare}>
                Cancel preparation
              </Button>
            ) : (
              <Button onClick={() => void handlePrepare()} disabled={!isOnline}>
                <Download className="size-4" />
                {hasMissing && (diagnostics?.shell.cached ?? 0) > 0
                  ? "Repair missing resources"
                  : "Prepare for offline use"}
              </Button>
            )}
            {swStatus === "waiting" ? (
              <Button variant="secondary" onClick={applyWaitingUpdate}>
                <RefreshCw className="size-4" />
                Install app update
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleClearAppCaches()}
              disabled={preparing}
            >
              <Trash2 className="size-4" />
              Clear app caches
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="size-5 text-pink-ink" />
              Local storage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              Saved content:{" "}
              <strong>
                {reviewerCount} reviewers, {moduleCount} modules, {attemptCount} attempts
              </strong>
            </p>
            <p>
              Estimated usage: <strong>{formatBytes(storage?.usage)}</strong>
            </p>
            <p>
              Available quota: <strong>{formatBytes(storage?.quota)}</strong>
            </p>
            <p>
              Persistent storage:{" "}
              <strong>{storage?.persisted ? "Granted" : "Not guaranteed"}</strong>
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              Safari and iPadOS may still evict caches under low storage. Export backups regularly.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void storageService.requestPersistence().then(setStorage)}
            >
              Request persistent storage
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-5 text-pink-ink" />
              Service worker & updates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              Service worker:{" "}
              <strong className="capitalize">
                {swStatus === "waiting" ? "Update ready" : swStatus}
              </strong>
            </p>
            {swError ? <p className="text-xs font-semibold text-error-ink">{swError}</p> : null}
            <p className="text-xs leading-5 text-muted-foreground">
              App updates never run automatically during active quizzes or document processing and
              never delete IndexedDB study records.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScanText className="size-5 text-pink-ink" />
              Offline capabilities
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm text-muted-foreground">
            <p className="flex items-center gap-2 text-foreground">
              <CheckCircle2 className="size-4 shrink-0 text-success-ink" />
              Saved reviewers, quizzes, results, retakes &amp; mistake practice
            </p>
            <p className="flex items-center gap-2 text-foreground">
              <CheckCircle2 className="size-4 shrink-0 text-success-ink" />
              PDF, DOCX, TXT &amp; Bless Format v1 importing
            </p>
            <p className="flex items-center gap-2 text-foreground">
              <CheckCircle2 className="size-4 shrink-0 text-success-ink" />
              Reviewer Prompt Builder &amp; PDF/TXT guide downloads
            </p>
            <p className="pt-1 text-xs">
              External AI assistants (ChatGPT, Gemini, Claude) require their own internet
              connection.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Archive className="size-5 text-pink-ink" />
              Backup &amp; restore
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Export a versioned local backup of your documents, reviewers, and study history.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void exportBackup()}>Export backup</Button>
              <Button variant="outline" asChild>
                <Link href="/settings">Restore in Settings</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ResourceTile({
  title,
  cached,
  total,
}: {
  title: string;
  cached: number;
  total: number;
}) {
  const ready = total > 0 && cached === total;
  return (
    <div className="min-w-0 rounded-xl border bg-background p-3.5">
      <p className="truncate text-xs font-bold text-muted-foreground">{title}</p>
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <span className="font-heading text-lg font-extrabold">
          {cached}/{total}
        </span>
        <span
          className={
            ready ? "text-xs font-bold text-success-ink" : "text-xs font-semibold text-muted-foreground"
          }
        >
          {ready ? "Verified" : "Pending"}
        </span>
      </div>
    </div>
  );
}
