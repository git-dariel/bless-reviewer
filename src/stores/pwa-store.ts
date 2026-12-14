"use client";

import { create } from "zustand";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

export type ServiceWorkerStatus =
  | "unsupported"
  | "registering"
  | "active"
  | "waiting"
  | "error";

type PwaState = {
  isOnline: boolean;
  isStandalone: boolean;
  isIosSafari: boolean;
  swStatus: ServiceWorkerStatus;
  swError?: string;
  waitingWorker: ServiceWorker | null;
  installPrompt: BeforeInstallPromptEvent | null;
  updateDismissed: boolean;
  setOnline: (online: boolean) => void;
  setStandalone: (standalone: boolean) => void;
  setIosSafari: (iosSafari: boolean) => void;
  setSwState: (status: ServiceWorkerStatus, waitingWorker?: ServiceWorker | null, error?: string) => void;
  setInstallPrompt: (event: BeforeInstallPromptEvent | null) => void;
  dismissUpdate: () => void;
  triggerInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
  applyWaitingUpdate: () => void;
};

export const usePwaStore = create<PwaState>((set, get) => ({
  isOnline: true,
  isStandalone: false,
  isIosSafari: false,
  swStatus: "registering",
  waitingWorker: null,
  installPrompt: null,
  updateDismissed: false,

  setOnline: (isOnline) => set({ isOnline }),
  setStandalone: (isStandalone) => set({ isStandalone }),
  setIosSafari: (isIosSafari) => set({ isIosSafari }),
  setSwState: (swStatus, waitingWorker = null, swError) =>
    set({
      swStatus,
      waitingWorker,
      swError,
      updateDismissed: swStatus === "waiting" ? false : get().updateDismissed,
    }),
  setInstallPrompt: (installPrompt) => set({ installPrompt }),
  dismissUpdate: () => set({ updateDismissed: true }),

  triggerInstall: async () => {
    const promptEvent = get().installPrompt;
    if (!promptEvent) return "unavailable";
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "accepted") {
      set({ installPrompt: null, isStandalone: true });
    } else {
      set({ installPrompt: null });
    }
    return outcome;
  },

  applyWaitingUpdate: () => {
    const worker = get().waitingWorker;
    if (!worker) return;
    worker.postMessage({ type: "SKIP_WAITING" });
  },
}));
