"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Download,
  HardDrive,
  Smartphone,
} from "lucide-react";
import { DemoBadge, PageHeading } from "@/components/study/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { CapabilityStatus } from "@/domain/study";
import type { StorageSnapshot } from "@/domain/local-data";
import { storageService } from "@/services/local";
import { useStudyStore } from "@/stores/study-store";

const statusLabel: Record<CapabilityStatus, string> = {
  ready: "Ready",
  unavailable: "Unavailable",
  not_prepared: "Not prepared",
  unsupported: "Unsupported",
};

export function OfflineScreen() {
  const [full, setFull] = useState(false);
  const [storage, setStorage] = useState<StorageSnapshot>({ supported: false, persisted: false });
  const [storageError, setStorageError] = useState<string>();
  const capabilities = useStudyStore((state) => state.capabilities);
  useEffect(() => {
    void storageService
      .estimate()
      .then(setStorage)
      .catch(() => {
        setStorageError("This browser did not provide a storage estimate.");
      });
  }, []);
  const assets = [
    {
      name: "Offline quiz practice",
      status: capabilities.offlinePractice,
      detail: "Durable IndexedDB records on this device",
    },
    {
      name: "Document parsers",
      status: capabilities.documentParsing,
      detail: "Phase 04 capability",
    },
    { name: "OCR resources", status: capabilities.ocr, detail: "Phase 04 capability" },
    {
      name: "Local quiz generation",
      status: capabilities.offlineGeneration,
      detail: "No model selected",
    },
    {
      name: "Online generation",
      status: capabilities.onlineGeneration,
      detail: "No provider connected",
    },
  ];

  return (
    <div>
      <PageHeading
        eyebrow="Capability preview"
        title="Offline manager"
        description="Quiz records and source files use this browser's local database. No service worker, parser, OCR asset, or model is installed yet."
        actions={<DemoBadge />}
      />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CloudOff className="size-5 text-pink-ink" /> Preparation status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {assets.map((asset) => {
              const ready = asset.status === "ready";
              const Icon = ready ? CheckCircle2 : AlertTriangle;
              return (
                <div key={asset.name} className="flex items-center gap-3 rounded-xl border p-4">
                  <span
                    className={`grid size-9 place-items-center rounded-full ${ready ? "bg-sage-soft text-success-ink" : "bg-muted text-muted-foreground"}`}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="flex-1">
                    <p className="font-bold">{asset.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {statusLabel[asset.status]} · {asset.detail}
                    </p>
                  </div>
                </div>
              );
            })}
            <Button className="mt-2 w-full" disabled>
              <Download /> Prepare for offline (Phase 04)
            </Button>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card id="storage">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="size-5 text-pink-ink" /> Storage preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <p className="text-2xl font-extrabold">
                  {full ? "1.9 GB" : formatBytes(storage.usage)}
                </p>
                <p className="text-sm text-muted-foreground">
                  of {full ? "2 GB" : formatBytes(storage.quota)}
                </p>
              </div>
              <Progress
                value={full ? 95 : (storage.percentage ?? 0)}
                className="mt-3 h-2.5 [&_[data-slot=progress-indicator]]:bg-sage"
              />
              {full ? (
                <div
                  role="alert"
                  className="mt-4 rounded-xl bg-error-soft p-3 text-sm text-error-ink"
                >
                  <strong>Storage almost full.</strong> A real download would pause before risking
                  data loss.
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    void storageService
                      .requestPersistence()
                      .then(setStorage)
                      .catch(() => setStorageError("Persistent storage could not be requested."))
                  }
                >
                  {storage.persisted ? "Persistent storage granted" : "Request persistent storage"}
                </Button>
                <Button variant="ghost" onClick={() => setFull(!full)}>
                  {full ? "Reset preview" : "Preview storage-full state"}
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Browser retention policies still apply. Safari may not expose a persistence request;
                keep backups for important data.
              </p>
              {storageError ? (
                <p role="alert" className="mt-3 text-sm font-bold text-error-ink">
                  {storageError}
                </p>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="size-5 text-pink-ink" /> Install guide
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">
              <p>On iPad Safari, the future PWA can be added with Share → Add to Home Screen.</p>
              <p className="mt-2 font-bold text-foreground">
                Installation is not available until the PWA phase.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function formatBytes(bytes?: number) {
  if (typeof bytes !== "number") return "unknown";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}
