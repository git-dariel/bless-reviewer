"use client";

import { Suspense, useEffect } from "react";
import { PwaLifecycle } from "@/components/shared/pwa-lifecycle";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useStudyStore } from "@/stores/study-store";

export function Providers({ children }: { children: React.ReactNode }) {
  const initialize = useStudyStore((state) => state.initialize);
  useEffect(() => {
    void initialize();
  }, [initialize]);
  return (
    <TooltipProvider>
      {children}
      <Suspense fallback={null}>
        <PwaLifecycle />
      </Suspense>
    </TooltipProvider>
  );
}
