"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type BeforeInstallPromptEvent, usePwaStore } from "@/stores/pwa-store";

declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

export function PwaLifecycle() {
  const pathname = usePathname();
  const setOnline = usePwaStore((state) => state.setOnline);
  const setStandalone = usePwaStore((state) => state.setStandalone);
  const setIosSafari = usePwaStore((state) => state.setIosSafari);
  const setSwState = usePwaStore((state) => state.setSwState);
  const setInstallPrompt = usePwaStore((state) => state.setInstallPrompt);
  const swStatus = usePwaStore((state) => state.swStatus);
  const updateDismissed = usePwaStore((state) => state.updateDismissed);
  const dismissUpdate = usePwaStore((state) => state.dismissUpdate);
  const applyWaitingUpdate = usePwaStore((state) => state.applyWaitingUpdate);

  useEffect(() => {
    setOnline(navigator.onLine);

    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const detectStandalone = () =>
      setStandalone(mediaQuery.matches || Boolean(navigator.standalone));
    detectStandalone();

    const ua = navigator.userAgent;
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome/.test(ua);
    setIosSafari(iosDevice && safari);

    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setStandalone(true);
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    mediaQuery.addEventListener("change", detectStandalone);

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    if (!("serviceWorker" in navigator)) {
      setSwState("unsupported");
    } else if (process.env.NODE_ENV !== "production") {
      // In development, unregister any existing SW so Next.js Turbopack HMR chunks are never served stale.
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      });
      setSwState("unsupported");
    } else {
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          if (registration.waiting) {
            setSwState("waiting", registration.waiting);
          } else if (registration.active) {
            setSwState("active");
          }
          registration.addEventListener("updatefound", () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" && navigator.serviceWorker.controller) {
                setSwState("waiting", installing);
              } else if (installing.state === "activated") {
                setSwState("active");
              }
            });
          });
        })
        .catch((error: unknown) => {
          setSwState(
            "error",
            null,
            error instanceof Error ? error.message : "Service worker registration failed.",
          );
        });
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      mediaQuery.removeEventListener("change", detectStandalone);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      }
    };
  }, [setInstallPrompt, setIosSafari, setOnline, setStandalone, setSwState]);

  // Never interrupt active quizzes or document processing with an update banner
  const isBusyRoute =
    pathname.startsWith("/quiz/") ||
    pathname.startsWith("/import/process") ||
    pathname.startsWith("/reviewers/import-preview");

  if (swStatus !== "waiting" || updateDismissed || isBusyRoute) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky-above-nav fixed inset-x-4 z-30 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-card/95 p-3.5 shadow-lg backdrop-blur"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Update ready for Bless</p>
        <p className="text-xs text-muted-foreground">
          Reload when ready. Your local reviewers and progress stay safe.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" onClick={applyWaitingUpdate}>
          <RefreshCw className="size-3.5" />
          Update
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={dismissUpdate}
          aria-label="Dismiss update notification"
        >
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}
