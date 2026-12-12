"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, FileText, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DemoBadge, PageHeading } from "@/components/study/shared";

export function ProcessingScreen() {
  const [state, setState] = useState<"processing" | "error" | "done">("processing");
  const value = state === "processing" ? 58 : state === "error" ? 66 : 100;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        eyebrow="Step 2 of 3"
        title="Preparing your materials"
        description="This is a deterministic progress preview. No parsing or OCR is running."
        actions={<DemoBadge />}
      />
      <Card className="border-0 soft-shadow">
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blush text-pink-ink">
              {state === "error" ? (
                <AlertTriangle />
              ) : state === "done" ? (
                <Check />
              ) : (
                <LoaderCircle className="animate-spin motion-reduce:animate-none" />
              )}
            </span>
            <div className="flex-1">
              <h2 className="text-xl font-bold">
                {state === "error"
                  ? "One sample stage needs attention"
                  : state === "done"
                    ? "Sample processing complete"
                    : "Extracting readable text"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{value}% · mock progress</p>
              <Progress
                value={value}
                className="mt-5 h-2.5 [&_[data-slot=progress-indicator]]:bg-sage"
              />
            </div>
          </div>
          <div className="mt-7 space-y-3">
            <Stage name="Week 3 - Network Layers.pdf" detail="18 pages ready" done />
            <Stage
              name="TCP and UDP Notes.txt"
              detail={
                state === "error"
                  ? "Demo extraction error"
                  : state === "done"
                    ? "Text ready"
                    : "Reading text…"
              }
              done={state === "done"}
              error={state === "error"}
            />
          </div>
          {state === "error" ? (
            <div role="alert" className="mt-5 rounded-xl bg-error-soft p-4 text-sm text-error-ink">
              <p className="font-bold">The sample parser stopped unexpectedly.</p>
              <p className="mt-1">
                Retry to continue the preview. Your original files would remain unchanged.
              </p>
            </div>
          ) : null}
          <div className="mt-7 flex flex-wrap justify-end gap-3">
            {state === "processing" ? (
              <>
                <Button variant="outline" onClick={() => setState("error")}>
                  <X /> Cancel preview
                </Button>
                <Button onClick={() => setState("done")}>Finish demo</Button>
              </>
            ) : state === "error" ? (
              <Button onClick={() => setState("done")}>Retry sample stage</Button>
            ) : (
              <Button asChild>
                <Link href="/modules/networking-fundamentals">Review extracted text</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
function Stage({
  name,
  detail,
  done,
  error,
}: {
  name: string;
  detail: string;
  done?: boolean;
  error?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border p-4">
      <span
        className={`grid size-9 place-items-center rounded-lg ${error ? "bg-error-soft text-error-ink" : done ? "bg-sage-soft text-success-ink" : "bg-muted text-muted-foreground"}`}
      >
        {error ? (
          <AlertTriangle className="size-4" />
        ) : done ? (
          <Check className="size-4" />
        ) : (
          <FileText className="size-4" />
        )}
      </span>
      <div>
        <p className="font-bold">{name}</p>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}
