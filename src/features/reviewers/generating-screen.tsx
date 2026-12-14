"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileSearch, X } from "lucide-react";
import { PageHeading } from "@/components/shared/page-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useStudyStore } from "@/stores/study-store";

export function GeneratingScreen() {
  const job = useStudyStore((state) => state.generationJob);
  const error = useStudyStore((state) => state.error);
  const start = useStudyStore((state) => state.startGeneration);
  const advance = useStudyStore((state) => state.advanceGeneration);
  const cancel = useStudyStore((state) => state.cancelGeneration);
  const retry = useStudyStore((state) => state.retryGeneration);
  const acceptPartial = useStudyStore((state) => state.acceptPartialGeneration);
  const starting = useRef(false);
  const advancing = useRef(false);
  const [partialOpen, setPartialOpen] = useState(false);
  useEffect(() => {
    if (job || error || starting.current) return;
    starting.current = true;
    void start().finally(() => {
      starting.current = false;
    });
  }, [job, error, start]);
  useEffect(() => {
    if (job?.status !== "running" || advancing.current) return;
    advancing.current = true;
    const timer = window.setTimeout(
      () =>
        void advance().finally(() => {
          advancing.current = false;
        }),
      20,
    );
    return () => window.clearTimeout(timer);
  }, [job, advance]);
  const status = job?.status ?? (error ? "failed" : "idle");
  const value = job ? Math.round((job.completedCount / Math.max(job.targetCount, 1)) * 100) : 0;
  const complete = status === "completed";
  const failed = status === "failed";
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        eyebrow="Local reviewer engine"
        title="Preparing your reviewer"
        description="The engine analyzes explicit source relationships, constructs supported questions, and stops when the material cannot reliably support more."
      />
      <Card className="overflow-hidden">
        <div className="h-2 bg-blush">
          <div className="h-full bg-sage" style={{ width: `${value}%` }} />
        </div>
        <CardContent className="p-7 text-center sm:p-10" aria-live="polite">
          <span
            className={`mx-auto grid size-16 place-items-center rounded-2xl ${failed ? "bg-error-soft text-error-ink" : complete ? "bg-sage-soft text-success-ink" : "bg-blush text-pink-ink"}`}
          >
            {failed ? <AlertTriangle /> : complete ? <CheckCircle2 /> : <FileSearch />}
          </span>
          <h2 className="mt-5 text-2xl font-bold">
            {failed
              ? "Preparation needs attention"
              : complete
                ? `${job?.completedCount ?? 0} questions ready`
                : (job?.stage ?? "Starting local analysis…")}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {failed
              ? (job?.error ?? error)
              : job
                ? `${job.completedCount} of ${job.targetCount} validated`
                : "Reading processed source chunks."}
          </p>
          <Progress value={value} className="mt-7 h-3 [&_[data-slot=progress-indicator]]:bg-sage" />
          {job?.warnings.length ? (
            <ul className="mt-5 list-disc rounded-xl bg-muted p-4 pl-8 text-left text-sm text-muted-foreground">
              {job.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {status === "running" ? (
              <Button
                variant="outline"
                onClick={() =>
                  void cancel().then(() => job?.completedCount && setPartialOpen(true))
                }
              >
                <X />
                Cancel
              </Button>
            ) : complete && job?.reviewerId ? (
              <Button asChild>
                <Link href={`/reviewers/${job.reviewerId}`}>Review questions</Link>
              </Button>
            ) : status === "partial" ? (
              <>
                <Button variant="outline" onClick={() => void retry()}>
                  Try remaining source
                </Button>
                <Button onClick={() => setPartialOpen(true)}>Keep partial reviewer</Button>
              </>
            ) : failed ? (
              <>
                <Button variant="outline" asChild>
                  <Link href="/reviewers/new">Adjust settings</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/reviewers/prompt-builder">Use template workflow</Link>
                </Button>
              </>
            ) : null}
          </div>
        </CardContent>
      </Card>
      <Dialog open={partialOpen} onOpenChange={setPartialOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keep this partial reviewer?</DialogTitle>
            <DialogDescription>
              {job?.completedCount ?? 0} validated questions are available. No filler questions will
              be added.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPartialOpen(false)}>
              Go back
            </Button>
            <Button onClick={() => void acceptPartial().then(() => setPartialOpen(false))}>
              Save partial reviewer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
