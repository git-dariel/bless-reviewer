"use client";

import { useState } from "react";
import { CheckCircle2, Download, PlusSquare, Share, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePwaStore } from "@/stores/pwa-store";

export function InstallBlessDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isStandalone = usePwaStore((state) => state.isStandalone);
  const isIosSafari = usePwaStore((state) => state.isIosSafari);
  const installPrompt = usePwaStore((state) => state.installPrompt);
  const triggerInstall = usePwaStore((state) => state.triggerInstall);
  const [installOutcome, setInstallOutcome] = useState<string>();

  async function handleInstall() {
    const outcome = await triggerInstall();
    if (outcome === "accepted") {
      setInstallOutcome("Bless installation started.");
    } else if (outcome === "dismissed") {
      setInstallOutcome("Installation was dismissed. You can install Bless anytime from Settings.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-xl font-extrabold">
            <Smartphone className="size-5 text-pink-ink" aria-hidden="true" />
            Install Bless
          </DialogTitle>
          <DialogDescription>
            Install Bless on your device for full-screen studying and reliable offline access.
          </DialogDescription>
        </DialogHeader>

        {isStandalone ? (
          <div className="flex items-start gap-3 rounded-2xl bg-sage-soft p-4 text-sm text-success-ink">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">Bless is already installed</p>
              <p className="mt-1 text-xs leading-5">
                You are currently running Bless in standalone app mode.
              </p>
            </div>
          </div>
        ) : installPrompt ? (
          <div className="space-y-4">
            <p className="text-sm leading-6 text-muted-foreground">
              Your browser supports direct app installation. Installed apps launch cleanly without
              browser toolbars and keep your local reviewers close at hand.
            </p>
            <Button className="w-full" size="lg" onClick={() => void handleInstall()}>
              <Download className="size-4" />
              Install Bless
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-semibold">
              {isIosSafari
                ? "Add Bless to your iPad or iPhone Home Screen:"
                : "How to install Bless on Safari, iPadOS, or desktop:"}
            </p>
            <ol className="space-y-2.5 rounded-2xl border bg-background p-4 text-sm">
              <li className="flex items-start gap-2.5">
                <Share className="mt-0.5 size-4 shrink-0 text-pink-ink" aria-hidden="true" />
                <span>
                  In Safari on iPad or iPhone, tap the <strong>Share</strong> button in the browser
                  toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <PlusSquare className="mt-0.5 size-4 shrink-0 text-pink-ink" aria-hidden="true" />
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success-ink" aria-hidden="true" />
                <span>
                  Tap <strong>Add</strong>. Launch Bless from your Home Screen icon.
                </span>
              </li>
            </ol>
            <p className="text-xs leading-5 text-muted-foreground">
              On Chrome or Edge desktop, you can also use the install icon in the browser address
              bar.
            </p>
          </div>
        )}

        {installOutcome ? (
          <p role="status" className="text-xs font-semibold text-muted-foreground">
            {installOutcome}
          </p>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
