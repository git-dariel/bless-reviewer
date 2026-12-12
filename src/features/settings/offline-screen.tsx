"use client";
import { useState } from "react";
import { AlertTriangle, CloudOff, Download, HardDrive, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DemoBadge, PageHeading } from "@/components/study/shared";

const assets = [
  { name: "Application shell", status: "Not implemented", size: "Size unknown" },
  { name: "Document parsers", status: "Not installed", size: "Size not measured" },
  { name: "OCR resources", status: "Not installed", size: "Size not measured" },
  { name: "Local AI model", status: "Unsupported in UI phase", size: "No model selected" },
];
export function OfflineScreen() {
  const [full, setFull] = useState(false);
  return (
    <div>
      <PageHeading
        eyebrow="Capability preview"
        title="Offline manager"
        description="Truthful placeholder states only. No service worker, parser, OCR asset, or model is downloaded."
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
            {assets.map((asset) => (
              <div key={asset.name} className="flex items-center gap-3 rounded-xl border p-4">
                <span className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground">
                  <AlertTriangle className="size-4" />
                </span>
                <div className="flex-1">
                  <p className="font-bold">{asset.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {asset.status} · {asset.size}
                  </p>
                </div>
              </div>
            ))}
            <Button className="mt-2 w-full" disabled>
              <Download /> Prepare for offline (unavailable)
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
                <p className="text-2xl font-extrabold">{full ? "1.9 GB" : "84 MB"}</p>
                <p className="text-sm text-muted-foreground">
                  of {full ? "2 GB" : "unknown quota"}
                </p>
              </div>
              <Progress
                value={full ? 95 : 18}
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
              <Button variant="outline" className="mt-4" onClick={() => setFull(!full)}>
                {full ? "Reset demo status" : "Preview storage-full state"}
              </Button>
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
