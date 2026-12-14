"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookOpenCheck, CheckCircle2, Pencil, Play, Trash2 } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import { PageHeading, StatePanel } from "@/components/shared/page-primitives";
import { scoreAttempt } from "@/domain/quiz-engine";
import { questionTypeLabel, type Question } from "@/domain/study";
import { useStudyStore } from "@/stores/study-store";

export function ReviewerScreen({ reviewerId: propReviewerId }: { reviewerId?: string }) {
  const params = useParams<{ id?: string }>();
  const reviewerId = propReviewerId ?? decodeURIComponent(params.id ?? "");
  const reviewer = useStudyStore((state) => state.reviewerDetails[reviewerId]);
  const attempts = useStudyStore((state) => state.attempts);
  const loadReviewer = useStudyStore((state) => state.loadReviewer);
  const updateQuestion = useStudyStore((state) => state.updateQuestion);
  const deleteQuestion = useStudyStore((state) => state.deleteQuestion);
  const [loading, setLoading] = useState(!reviewer);
  const [editQuestion, setEditQuestion] = useState<Question>();
  const [deleteTarget, setDeleteTarget] = useState<Question>();
  const [prompt, setPrompt] = useState("");

  useEffect(() => {
    if (reviewer) return;
    void loadReviewer(reviewerId).finally(() => setLoading(false));
  }, [loadReviewer, reviewer, reviewerId]);

  const latestAttempt = useMemo(
    () =>
      Object.values(attempts)
        .filter((attempt) => attempt.reviewerId === reviewerId && attempt.status === "completed")
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0],
    [attempts, reviewerId],
  );

  function openEdit(question: Question) {
    setEditQuestion(question);
    setPrompt(question.prompt);
  }

  async function saveEdit() {
    if (!editQuestion || !prompt.trim()) return;
    await updateQuestion(reviewerId, { ...editQuestion, prompt: prompt.trim() });
    setEditQuestion(undefined);
  }

  if (!reviewer) {
    return (
      <StatePanel
        title={loading ? "Loading reviewer…" : "Reviewer not found"}
        description={
          loading ? "Reading from the local database." : "This reviewer is not in your library."
        }
        action={
          !loading ? (
            <Button asChild>
              <Link href="/library">Return to library</Link>
            </Button>
          ) : undefined
        }
      />
    );
  }

  const hasEssay = reviewer.questions.some((question) => question.type === "essay");
  const typeCounts = reviewer.questions.reduce<Record<string, number>>((result, question) => {
    result[question.type] = (result[question.type] ?? 0) + 1;
    return result;
  }, {});

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeading title={reviewer.title} />

      <Card className="border-0 soft-shadow">
        <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
              <BookOpenCheck className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-semibold">Complete question set</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {reviewer.questions.length} saved questions · local to this device
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(typeCounts).map(([type, count]) => (
                  <Badge key={type} variant="secondary">
                    {questionTypeLabel[type as Question["type"]]}: {count}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="shrink-0 text-right">
            {hasEssay ? (
              <>
                <Button disabled title="Essay questions require manual scoring">
                  <Play /> Start quiz
                </Button>
                <p className="mt-2 max-w-64 text-xs leading-5 text-muted-foreground">
                  Quiz mode is unavailable because this reviewer includes manually scored essays.
                </p>
              </>
            ) : (
              <Button asChild>
                <Link href={`/quiz/${reviewer.id}`}>
                  <Play /> Start quiz
                </Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {latestAttempt ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-sage-soft px-4 py-3 text-sm text-success-ink">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="size-4" /> Latest score:{" "}
            {scoreAttempt(latestAttempt).percentage}%
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/results/${latestAttempt.id}`}>View result</Link>
          </Button>
        </div>
      ) : null}

      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-semibold">Questions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Open a question to review its answer, explanation, and source.
            </p>
          </div>
          <Badge variant="outline">{reviewer.questions.length} total</Badge>
        </div>

        {reviewer.questions.length ? (
          <Accordion className="space-y-3">
            {reviewer.questions.map((question, index) => (
              <AccordionItem
                key={question.id}
                value={question.id}
                className="rounded-xl border bg-card px-4 data-open:shadow-sm sm:px-5"
              >
                <AccordionTrigger className="py-4 hover:no-underline">
                  <span className="flex min-w-0 items-start gap-3 text-left">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blush text-sm font-semibold text-pink-ink">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block line-clamp-2 font-semibold leading-6">
                        {question.prompt}
                      </span>
                      <span className="mt-1 block text-xs font-medium text-muted-foreground">
                        {questionTypeLabel[question.type]}
                        {question.type === "essay" ? ` · ${question.points} points` : ""}
                      </span>
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 pl-11">
                  <QuestionDetails question={question} />
                  <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
                    <Button variant="outline" size="sm" onClick={() => openEdit(question)}>
                      <Pencil /> Edit prompt
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeleteTarget(question)}
                    >
                      <Trash2 /> Delete
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <StatePanel
            title="No questions remain"
            description="Import another reviewer or return to the library."
          />
        )}
      </section>

      <Dialog
        open={Boolean(editQuestion)}
        onOpenChange={(open) => !open && setEditQuestion(undefined)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit question prompt</DialogTitle>
            <DialogDescription>
              Saving creates a new revision for future attempts. Historical results keep the
              original snapshot.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            aria-label="Question prompt"
            className="min-h-28"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditQuestion(undefined)}>
              Cancel
            </Button>
            <Button disabled={!prompt.trim()} onClick={() => void saveEdit()}>
              Save new revision
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this current question?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from future practice. Existing attempt snapshots and results will
              remain unchanged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTarget) void deleteQuestion(reviewerId, deleteTarget.id);
                setDeleteTarget(undefined);
              }}
            >
              Delete question
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function QuestionDetails({ question }: { question: Question }) {
  if (question.type === "essay") {
    return (
      <div className="space-y-3 text-sm leading-6">
        <div className="rounded-xl bg-sage-soft px-4 py-3 text-success-ink">
          <strong>Suggested answer:</strong> {question.suggestedAnswer ?? "Manual scoring required"}
        </div>
        {question.rubric ? (
          <p>
            <strong>Rubric:</strong> {question.rubric}
          </p>
        ) : null}
        <SourceNote question={question} />
      </div>
    );
  }

  if (question.type === "matching") {
    return (
      <div className="space-y-3 text-sm leading-6">
        <div className="grid gap-2 sm:grid-cols-2">
          {question.terms.map((term) => {
            const definition = question.definitions.find(
              (item) => item.id === question.correctPairs[term.id],
            );
            return (
              <div key={term.id} className="rounded-lg border px-3 py-2">
                <strong>{term.label}</strong> — {definition?.label}
              </div>
            );
          })}
        </div>
        <p>{question.explanation}</p>
        <SourceNote question={question} />
      </div>
    );
  }

  const correctIds =
    question.type === "multi_select" ? question.correctOptionIds : [question.correctOptionId];
  return (
    <div className="space-y-3 text-sm leading-6">
      <div className="grid gap-2 sm:grid-cols-2">
        {question.options.map((option, index) => (
          <div
            key={option.id}
            className={
              correctIds.includes(option.id)
                ? "rounded-lg bg-sage-soft px-3 py-2 text-success-ink"
                : "rounded-lg border px-3 py-2"
            }
          >
            <strong>{String.fromCharCode(65 + index)}.</strong> {option.label}
          </div>
        ))}
      </div>
      <p>{question.explanation}</p>
      <SourceNote question={question} />
    </div>
  );
}

function SourceNote({ question }: { question: Question }) {
  return (
    <p className="text-xs text-muted-foreground">
      Source: {question.source.document} · {question.source.location}
    </p>
  );
}
