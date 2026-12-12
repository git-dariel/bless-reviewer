"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Sparkles, X } from "lucide-react";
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
import { DemoBadge, PageHeading } from "@/components/study/shared";

export function GeneratingScreen() {
  const [state, setState] = useState<"progress" | "error" | "complete">("progress");
  const [partial, setPartial] = useState(false);
  const value = state === "progress" ? 64 : state === "error" ? 72 : 100;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeading
        eyebrow="Deterministic preview"
        title="Building your sample reviewer"
        description="No model is running. These states demonstrate future batching, cancellation, retries, and partial results."
        actions={<DemoBadge />}
      />
      <Card className="overflow-hidden border-0 soft-shadow">
        <div className="h-2 bg-blush">
          <div className="h-full bg-sage transition-all" style={{ width: `${value}%` }} />
        </div>
        <CardContent className="p-7 sm:p-10">
          <span
            className={`mx-auto grid size-16 place-items-center rounded-2xl ${state === "error" ? "bg-error-soft text-error-ink" : "bg-blush text-pink-ink"}`}
          >
            {state === "error" ? (
              <AlertTriangle />
            ) : state === "complete" ? (
              <CheckCircle2 />
            ) : (
              <Sparkles />
            )}
          </span>
          <div className="mt-5 text-center">
            <h2 className="text-2xl font-bold">
              {state === "error"
                ? "A sample batch needs a retry"
                : state === "complete"
                  ? "50 sample questions ready"
                  : "Drafting grounded questions…"}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {state === "progress"
                ? "32 of 50 validated · batch 4 of 6"
                : state === "error"
                  ? "36 valid questions are safely checkpointed in this preview."
                  : "All demo items passed the fixture checks."}
            </p>
          </div>
          <Progress value={value} className="mt-7 h-3 [&_[data-slot=progress-indicator]]:bg-sage" />
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {state === "progress" ? (
              <>
                <Button variant="outline" onClick={() => setPartial(true)}>
                  <X /> Cancel sample
                </Button>
                <Button onClick={() => setState("error")}>Preview error state</Button>
                <Button onClick={() => setState("complete")}>Complete demo</Button>
              </>
            ) : state === "error" ? (
              <>
                <Button variant="outline" onClick={() => setPartial(true)}>
                  Use 36 partial questions
                </Button>
                <Button onClick={() => setState("complete")}>Retry sample batch</Button>
              </>
            ) : (
              <Button asChild size="lg">
                <Link href="/reviewers/networking-50">Review sample questions</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
      <Dialog open={partial} onOpenChange={setPartial}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keep a partial sample reviewer?</DialogTitle>
            <DialogDescription>
              36 validated demo questions are available. You can review them now or discard this
              temporary preview.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPartial(false)}>
              Continue generating
            </Button>
            <Button asChild>
              <Link href="/reviewers/networking-50">Keep 36 sample questions</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
