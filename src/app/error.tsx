"use client";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function ErrorScreen({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div role="alert" className="grid min-h-[60svh] place-items-center text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-error-soft text-error-ink">
          <AlertTriangle />
        </span>
        <h1 className="mt-4 text-2xl font-bold">This sample screen hit a snag</h1>
        <p className="mt-2 text-muted-foreground">
          No study data was changed. Try rendering the screen again.
        </p>
        <Button className="mt-5" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
