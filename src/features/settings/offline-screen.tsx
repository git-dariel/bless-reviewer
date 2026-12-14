"use client";
import { useEffect, useState } from "react";
import { Archive, Database, FileText, ScanText } from "lucide-react";
import { PageHeading } from "@/components/shared/page-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { StorageSnapshot } from "@/domain/local-data";
import { backupService, storageService } from "@/services/local";

function size(value?: number) {
  if (value === undefined) return "Not reported";
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
export function OfflineScreen() {
  const [storage, setStorage] = useState<StorageSnapshot>();
  const [message, setMessage] = useState<string>();
  useEffect(() => {
    void storageService.estimate().then(setStorage);
  }, []);
  async function exportBackup() {
    const blob = await backupService.export();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `study-bloom-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Backup exported.");
  }
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeading
        eyebrow="Local resources"
        title="Offline Manager"
        description="Review browser storage, document tools, backups, and current offline readiness. No model download or GPU is required."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database />
              Local storage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              Used: <strong>{size(storage?.usage)}</strong>
            </p>
            <p>
              Available quota: <strong>{size(storage?.quota)}</strong>
            </p>
            <p>
              Persistent: <strong>{storage?.persisted ? "Yes" : "Not guaranteed"}</strong>
            </p>
            <Button
              variant="outline"
              onClick={() => void storageService.requestPersistence().then(setStorage)}
            >
              Request persistent storage
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText />
              Reviewer engine
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Document classification, question extraction, answer mapping, standardized parsing, and
            rule-based construction run locally. Advanced offline app-shell caching remains Phase
            07.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScanText />
              OCR resources
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            English OCR resources are bundled for scanned imports. Accuracy depends on scan quality,
            layout, and handwriting.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Archive />
              Backup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Export a versioned local backup before clearing browser data. Restoration remains
              available from Settings.
            </p>
            <Button onClick={() => void exportBackup()}>Export backup</Button>
            {message ? <p role="status">{message}</p> : null}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="pt-6 text-sm text-muted-foreground">
          <strong>Obsolete AI resources:</strong> Study Bloom no longer creates or manages model
          downloads. Existing browser cache entries from earlier development builds are not deleted
          automatically because ownership cannot be proven safely; clearing site cache through
          browser settings may remove app resources and should be done only after exporting a
          backup.
        </CardContent>
      </Card>
    </div>
  );
}
