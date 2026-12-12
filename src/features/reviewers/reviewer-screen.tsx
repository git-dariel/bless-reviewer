"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpenCheck,
  CheckCircle2,
  Pencil,
  Play,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { DemoBadge, PageHeading, StatePanel } from "@/components/study/shared";
import type { Question } from "@/domain/study";
import { questionTypeLabel } from "@/fixtures/study-demo";
import { useStudyStore } from "@/stores/study-store";

export function ReviewerScreen({ reviewerId }: { reviewerId: string }) {
  const reviewer = useStudyStore((state) => state.reviewerDetails[reviewerId]);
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
        title={loading ? "Loading sample reviewer…" : "Reviewer not found"}
        description={
          loading ? "Reading from the in-memory adapter." : "This sample reviewer is unavailable."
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

  return (
    <div>
      <PageHeading
        eyebrow="Sample reviewer"
        title={reviewer.title}
        description={`${reviewer.questionCount}-question metadata with ${reviewer.questions.length} fully playable fixture questions for interaction review.`}
        actions={<DemoBadge />}
      />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
        <div>
          <Card className="border-0 soft-shadow">
            <CardContent className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl bg-blush text-pink-ink">
                    <BookOpenCheck />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold">Ready to practice</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {reviewer.moduleTitle} · {reviewer.questionCount} questions
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" asChild>
                    <Link href="/reviewers/new">
                      <Sparkles /> New generation
                    </Link>
                  </Button>
                  <Button asChild>
                    <Link href={`/quiz/${reviewer.id}`}>
                      <Play /> Start sample
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Question preview</h2>
              <Badge variant="secondary">{reviewer.questions.length} interaction fixtures</Badge>
            </div>
            {reviewer.questions.length ? (
              <Accordion>
                {reviewer.questions.map((question, index) => (
                  <AccordionItem key={question.id} value={question.id}>
                    <AccordionTrigger>
                      <span className="flex items-center gap-3 text-left">
                        <span className="grid size-8 place-items-center rounded-lg bg-blush text-sm font-bold text-pink-ink">
                          {index + 1}
                        </span>
                        <span>
                          <span className="block line-clamp-1 font-bold">{question.prompt}</span>
                          <span className="text-xs font-semibold text-muted-foreground">
                            {questionTypeLabel[question.type]} · revision {question.revisionId}
                          </span>
                        </span>
                      </span>
                    </AccordionTrigger>
                    <AccordionContent>
                      <p className="pl-11 text-sm leading-6 text-muted-foreground">
                        {question.explanation}
                      </p>
                      <div className="ml-9 mt-2 flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(question)}>
                          <Pencil /> Edit prompt
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-error-ink"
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
                description="Generate another sample reviewer or return to the library."
              />
            )}
          </section>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Latest attempt</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-sage-soft text-success-ink">
                  <CheckCircle2 />
                </span>
                <div>
                  <p className="text-2xl font-extrabold">84%</p>
                  <p className="text-sm text-muted-foreground">42 of 50 · 18m 42s</p>
                </div>
              </div>
              <Button variant="outline" className="mt-5 w-full" asChild>
                <Link href="/results/result-42">
                  <RefreshCw /> View result
                </Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Snapshot behavior</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">
              Editing or deleting a current question does not change historical attempts. Each
              attempt keeps its own immutable question revision.
            </CardContent>
          </Card>
        </div>
      </div>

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
