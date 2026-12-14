"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Library, Search, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeading, StatePanel } from "@/components/shared/page-primitives";
import { scoreAttempt } from "@/domain/quiz-engine";
import { useStudyStore } from "@/stores/study-store";

export function HistoryScreen() {
  const [query, setQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string }>();
  const [deleting, setDeleting] = useState(false);
  const attempts = useStudyStore((state) => state.attempts);
  const deleteAttempt = useStudyStore((state) => state.deleteAttempt);
  const items = useMemo(
    () =>
      Object.values(attempts)
        .filter(
          (attempt) =>
            attempt.status === "completed" &&
            attempt.reviewerTitle.toLowerCase().includes(query.toLowerCase()),
        )
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map((attempt) => ({
          id: attempt.id,
          reviewerId: attempt.reviewerId,
          title: attempt.reviewerTitle,
          dateLabel: new Date(attempt.completedAt ?? attempt.createdAt).toLocaleString(),
          questionCount: attempt.questions.length,
          score: scoreAttempt(attempt).percentage,
        })),
    [attempts, query],
  );
  return (
    <div>
      <PageHeading
        eyebrow="Past practice"
        title="History"
        description="Reopen completed results or return to the saved reviewer for another study session."
        actions={
          <Button variant="outline" asChild>
            <Link href="/library">
              <Library /> Open library
            </Link>
          </Button>
        }
      />
      <div className="relative mb-5 max-w-lg">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="h-11 pl-10"
          placeholder="Search attempts"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {items.length ? (
        <div className="space-y-3">
          {items.map((attempt) => (
            <div
              key={attempt.id}
              className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
                <Clock3 />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-heading font-semibold">{attempt.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  <time>{attempt.dateLabel}</time> · {attempt.questionCount} questions
                </p>
              </div>
              <span className="w-fit rounded-full bg-sage-soft px-3 py-1 text-sm font-semibold text-success-ink">
                {attempt.score}%
              </span>
              <div className="flex shrink-0 items-center justify-end gap-1">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/reviewers/${attempt.reviewerId}`}>Reviewer</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/results/${attempt.id}`}>
                    View result <ArrowRight />
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-error-ink"
                  aria-label={`Delete ${attempt.title}`}
                  onClick={() => setDeleteTarget({ id: attempt.id, title: attempt.title })}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <StatePanel
          title={query ? "No attempts match your search" : "No completed attempts yet"}
          description={
            query
              ? "Try another reviewer title."
              : "Complete an objective-question quiz and its result will appear here."
          }
          action={
            query ? (
              <Button variant="outline" onClick={() => setQuery("")}>
                Clear search
              </Button>
            ) : (
              <Button asChild>
                <Link href="/library">Open library</Link>
              </Button>
            )
          }
        />
      )}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(undefined);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete quiz attempt?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove &ldquo;{deleteTarget?.title}&rdquo; and its saved answers
              from this device.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={async (event) => {
                event.preventDefault();
                if (!deleteTarget) return;
                setDeleting(true);
                try {
                  await deleteAttempt(deleteTarget.id);
                  setDeleteTarget(undefined);
                } finally {
                  setDeleting(false);
                }
              }}
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
