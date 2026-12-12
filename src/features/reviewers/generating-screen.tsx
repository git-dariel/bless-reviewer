"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Sparkles, X } from "lucide-react";
import { DemoBadge, PageHeading } from "@/components/study/shared";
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
  const start = useStudyStore((state) => state.startGeneration);
  const advance = useStudyStore((state) => state.advanceGeneration);
  const fail = useStudyStore((state) => state.failGeneration);
  const cancel = useStudyStore((state) => state.cancelGeneration);
  const retry = useStudyStore((state) => state.retryGeneration);
  const acceptPartial = useStudyStore((state) => state.acceptPartialGeneration);
  const [partialOpen, setPartialOpen] = useState(false);

  useEffect(() => {
    if (!job) void start();
  }, [job, start]);

  const value = job ? Math.round((job.completedCount / Math.max(job.targetCount, 1)) * 100) : 0;
  const status = job?.status ?? "idle";
  const complete = status === "completed";
  const failed = status === "failed";

  async function cancelJob() {
    await cancel();
    setPartialOpen(true);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        eyebrow="Deterministic preview"
        title="Building your sample reviewer"
        description="No model is running. This replaceable mock adapter demonstrates batching, cancellation, retries, and partial results."
        actions={<DemoBadge />}
      />
      <Card className="overflow-hidden border-0 soft-shadow">
        <div className="h-2 bg-blush">
          <div className="h-full bg-sage transition-all" style={{ width: `${value}%` }} />
        </div>
        <CardContent className="p-7 sm:p-10" aria-live="polite">
          <span
            className={`mx-auto grid size-16 place-items-center rounded-2xl ${failed ? "bg-error-soft text-error-ink" : complete ? "bg-sage-soft text-success-ink" : "bg-blush text-pink-ink"}`}
          >
            {failed ? <AlertTriangle /> : complete ? <CheckCircle2 /> : <Sparkles />}
          </span>
          <div className="mt-5 text-center">
            <h2 className="text-2xl font-bold">
              {failed
                ? "A sample batch needs a retry"
                : complete
                  ? `${job?.completedCount ?? 0} sample questions ready`
                  : job
                    ? "Drafting grounded questions…"
                    : "Starting the sample job…"}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {failed
                ? job?.error
                : complete
                  ? "All demo items passed the fixture checks."
                  : job
                    ? `${job.completedCount} of ${job.targetCount} validated · batch ${job.batch} of ${job.totalBatches}`
                    : "Preparing deterministic fixture data."}
            </p>
          </div>
          <Progress value={value} className="mt-7 h-3 [&_[data-slot=progress-indicator]]:bg-sage" />
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {status === "running" ? (
              <>
                <Button variant="outline" onClick={() => void cancelJob()}>
                  <X /> Cancel sample
                </Button>
                <Button variant="outline" onClick={() => void fail()}>
                  Preview error state
                </Button>
                <Button onClick={() => void advance()}>Generate next batch</Button>
              </>
            ) : failed ? (
              <>
                <Button variant="outline" onClick={() => setPartialOpen(true)}>
                  Use {job?.completedCount ?? 0} partial questions
                </Button>
                <Button onClick={() => void retry()}>Retry sample batch</Button>
              </>
            ) : complete ? (
              <Button asChild size="lg">
                <Link href="/reviewers/networking-50">Review sample questions</Link>
              </Button>
            ) : status === "partial" ? (
              <Button onClick={() => setPartialOpen(true)}>Review partial result</Button>
            ) : (
              <Button onClick={() => void start()}>Restart sample job</Button>
            )}
          </div>
        </CardContent>
      </Card>
      <Dialog open={partialOpen} onOpenChange={setPartialOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keep a partial sample reviewer?</DialogTitle>
            <DialogDescription>
              {job?.completedCount ?? 0} validated demo questions are available. You can accept the
              partial set or resume this mock job.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setPartialOpen(false);
                void retry();
              }}
            >
              Continue generating
            </Button>
            <Button
              onClick={async () => {
                await acceptPartial();
                setPartialOpen(false);
              }}
            >
              Keep partial questions
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
