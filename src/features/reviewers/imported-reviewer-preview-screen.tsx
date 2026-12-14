"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  Loader2,
  PencilLine,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Undo2,
} from "lucide-react";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageHeading, RouteScreenSkeleton, StatePanel } from "@/components/shared/page-primitives";
import type { ReviewerEntity } from "@/domain/local-data";
import type { QuestionType } from "@/domain/study";
import {
  ReviewerEngine,
  validateQuestionRecord,
  type DocumentClassification,
  type ReviewerQuestionRecord,
} from "@/engines/reviewer";
import { transformReviewerQuestions } from "@/engines/reviewer/application-transformer";
import { DATABASE_VERSION } from "@/lib/db/database";
import { documentRepository, studyRepository } from "@/services/local";
import { useStudyStore } from "@/stores/study-store";
import { cn } from "@/lib/utils";

const classificationLabels: Record<DocumentClassification, string> = {
  study_bloom_reviewer: "Bless Reviewer Format v1",
  examination_with_answer_key: "Examination with answer key",
  examination_without_answer_key: "Examination without answer key",
  existing_reviewer: "Existing reviewer",
  questionnaire: "Questionnaire",
  question_and_answer: "Question-and-answer document",
  lecture_module: "Lecture module",
  presentation: "Presentation",
  glossary: "Glossary",
  structured_notes: "Structured notes",
  textbook: "Textbook or reading material",
  mixed_content: "Mixed-content document",
  unknown: "Unknown structure",
};

const savableStatuses = new Set([
  "structurally_validated",
  "source_supported",
  "manually_corrected",
  "manually_approved",
]);

function createId(prefix: string) {
  return `${prefix}-${globalThis.crypto.randomUUID()}`;
}

function approvalStorageKey(moduleId: string) {
  return `bless:import-preview-approvals:${moduleId}`;
}

function loadSavedApprovals(
  moduleId: string,
): Record<string, { approvedAt: string; acknowledgedWarnings: string[] }> {
  try {
    const raw = sessionStorage.getItem(approvalStorageKey(moduleId));
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, { approvedAt: string; acknowledgedWarnings: string[] }>)
      : {};
  } catch {
    return {};
  }
}

function saveApprovals(
  moduleId: string,
  questions: ReviewerQuestionRecord[],
) {
  try {
    const map: Record<string, { approvedAt: string; acknowledgedWarnings: string[] }> = {};
    for (const q of questions) {
      if (q.status === "manually_approved" && q.manualApproval) {
        map[q.originalId] = q.manualApproval;
      }
    }
    sessionStorage.setItem(approvalStorageKey(moduleId), JSON.stringify(map));
  } catch {
    // Ignore storage errors in private browsing contexts.
  }
}

export function ImportedReviewerPreviewScreen() {
  const router = useRouter();
  const moduleId = useSearchParams().get("moduleId") ?? "";
  const reload = useStudyStore((state) => state.reload);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [classification, setClassification] = useState<DocumentClassification>("unknown");
  const [confidence, setConfidence] = useState(0);
  const [strategy, setStrategy] = useState("");
  const [documentName, setDocumentName] = useState("Imported reviewer");
  const [reviewerTitle, setReviewerTitle] = useState("Imported reviewer");
  const [questions, setQuestions] = useState<ReviewerQuestionRecord[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [editingKey, setEditingKey] = useState<string>();
  const [filter, setFilter] = useState<"all" | "review">("all");
  const [issuesDialogOpen, setIssuesDialogOpen] = useState(false);
  const [highlightedKey, setHighlightedKey] = useState<string>();
  const [issueCursor, setIssueCursor] = useState(0);
  const [approveTargetIndex, setApproveTargetIndex] = useState<number>();
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!moduleId) {
      queueMicrotask(() => {
        setError("The imported module identifier is missing.");
        setLoading(false);
      });
      return;
    }
    let active = true;
    void documentRepository
      .listByModule(moduleId)
      .then(async (documents) => {
        const completed = documents.filter((document) => document.extractionStatus === "completed");
        if (!completed.length) throw new Error("No processed reviewer document was found.");
        const engine = new ReviewerEngine();
        const results = await Promise.all(
          completed.map(async (document) => {
            const chunks = await documentRepository.listChunks(document.id);
            return engine.process({
              documentId: document.id,
              documentName: document.name,
              text: document.extractedText ?? chunks.map((chunk) => chunk.text).join("\n"),
              chunks: chunks.map((chunk) => ({
                id: chunk.id,
                text: chunk.text,
                location: chunk.pageOrSection,
              })),
            });
          }),
        );
        if (!active) return;
        const primary = results[0];
        const primaryDocument = completed[0].name;
        const savedApprovals = loadSavedApprovals(moduleId);
        const rawQuestions = results.flatMap((result) => result.reviewer.questions);
        const restoredQuestions = rawQuestions.map((question) => {
          const saved = savedApprovals[question.originalId];
          if (saved && !(question.blockingErrors?.length)) {
            return validateQuestionRecord(
              { ...question, manualApproval: saved },
              rawQuestions,
            );
          }
          return question;
        });

        setDocumentName(primaryDocument);
        setReviewerTitle(
          primary.reviewer.title?.trim() ||
            primaryDocument.replace(/\.[^.]+$/, "") ||
            "Imported reviewer",
        );
        setClassification(primary.classification.classification);
        setConfidence(primary.classification.confidence);
        setStrategy(primary.strategy);
        setQuestions(restoredQuestions);
        setWarnings(
          results.flatMap((result) => [
            ...result.classification.warnings,
            ...result.reviewer.warnings,
            ...result.reviewer.errors,
          ]),
        );
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Reviewer analysis failed.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [moduleId]);

  const counts = useMemo(
    () =>
      questions.reduce<Record<string, number>>((result, question) => {
        result[question.type] = (result[question.type] ?? 0) + 1;
        return result;
      }, {}),
    [questions],
  );

  const totalPoints = questions.reduce((sum, question) => sum + question.points, 0);

  const unresolvedItems = useMemo(
    () =>
      questions
        .map((question, index) => ({ question, index, key: `${question.originalId}-${index}` }))
        .filter(({ question }) => !savableStatuses.has(question.status)),
    [questions],
  );

  const blockingCount = useMemo(
    () => questions.filter((q) => (q.blockingErrors?.length ?? 0) > 0 || q.status === "blocking_error").length,
    [questions],
  );
  const manuallyApprovedCount = useMemo(
    () => questions.filter((q) => q.status === "manually_approved").length,
    [questions],
  );

  const canCreate = questions.length > 0 && unresolvedItems.length === 0 && blockingCount === 0;

  const displayedQuestions = useMemo(
    () =>
      questions
        .map((question, index) => ({ question, index, key: `${question.originalId}-${index}` }))
        .filter(({ question }) => (filter === "review" ? !savableStatuses.has(question.status) : true)),
    [questions, filter],
  );

  function jumpToQuestion(key: string) {
    setIssuesDialogOpen(false);
    if (filter === "review") setFilter("all");
    requestAnimationFrame(() => {
      const element = document.getElementById(`question-card-${key}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightedKey(key);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = setTimeout(() => setHighlightedKey(undefined), 2400);
      }
    });
  }

  function stepIssue(direction: -1 | 1) {
    if (!unresolvedItems.length) return;
    const nextIndex = (issueCursor + direction + unresolvedItems.length) % unresolvedItems.length;
    setIssueCursor(nextIndex);
    jumpToQuestion(unresolvedItems[nextIndex].key);
  }

  function updateQuestionAt(index: number, updater: (q: ReviewerQuestionRecord) => ReviewerQuestionRecord) {
    setQuestions((current) => {
      const updated = current.map((item, idx) => (idx === index ? updater(item) : item));
      const revalidated = updated.map((item, idx) =>
        idx === index ? validateQuestionRecord(item, updated) : item,
      );
      if (moduleId) saveApprovals(moduleId, revalidated);
      return revalidated;
    });
  }

  function confirmManualApproval(index: number) {
    updateQuestionAt(index, (question) => ({
      ...question,
      manualApproval: {
        approvedAt: new Date().toISOString(),
        acknowledgedWarnings: [...question.warnings],
      },
      status: "manually_approved",
    }));
    setApproveTargetIndex(undefined);
  }

  function undoManualApproval(index: number) {
    updateQuestionAt(index, (question) => ({
      ...question,
      manualApproval: undefined,
      status: "requires_review",
    }));
  }

  function removeQuestionAt(index: number) {
    setQuestions((current) => {
      const next = current.filter((_, idx) => idx !== index);
      if (moduleId) saveApprovals(moduleId, next);
      return next;
    });
  }

  async function createReviewer() {
    if (!canCreate || saving) return;
    setSaving(true);
    setSaveError(undefined);
    try {
      const reviewerId = createId("reviewer");
      const applicationQuestions = transformReviewerQuestions({
        records: questions,
        reviewerId,
        documentName,
      });
      const timestamp = new Date().toISOString();
      const questionTypes = Array.from(
        new Set(applicationQuestions.map((question) => question.type)),
      ) as QuestionType[];
      const reviewer: ReviewerEntity = {
        id: reviewerId,
        moduleId,
        title: reviewerTitle.trim() || "Imported reviewer",
        config: {
          questionCount: applicationQuestions.length,
          questionTypes,
          difficulty: "mixed",
        },
        questionRevisionIds: applicationQuestions.map((question) => question.revisionId),
        createdAt: timestamp,
        updatedAt: timestamp,
        schemaVersion: DATABASE_VERSION,
      };
      await studyRepository.createReviewer(reviewer, applicationQuestions);
      await reload();
      router.push(`/reviewers/${reviewerId}`);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "The reviewer could not be created.");
      setSaving(false);
    }
  }

  if (loading) return <RouteScreenSkeleton label="Analyzing reviewer structure" />;
  if (error)
    return (
      <StatePanel
        title="Reviewer could not be analyzed"
        description={error}
        action={
          <Button asChild>
            <Link href="/import?workflow=existing-reviewer">Choose another file</Link>
          </Button>
        }
      />
    );

  const statusHeadline = canCreate
    ? manuallyApprovedCount > 0
      ? `All ${questions.length} questions are ready (${manuallyApprovedCount} manually approved).`
      : `All ${questions.length} questions are ready.`
    : blockingCount > 0
      ? `${blockingCount} question${blockingCount === 1 ? " has" : "s have"} an unresolved blocking error.`
      : `${unresolvedItems.length} question${unresolvedItems.length === 1 ? "" : "s"} need your attention.`;

  const approveTarget =
    approveTargetIndex !== undefined ? questions[approveTargetIndex] : undefined;

  return (
    <div className="mx-auto max-w-5xl pb-24">
      <PageHeading title="Review detected questions" />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Summary label="Detected type" value={classificationLabels[classification]} />
        <Summary label="Questions" value={String(questions.length)} />
        <Summary label="Total points" value={String(totalPoints)} />
        <button
          type="button"
          onClick={() => {
            if (unresolvedItems.length > 0) setIssuesDialogOpen(true);
          }}
          disabled={unresolvedItems.length === 0}
          className={cn(
            "rounded-2xl border bg-card p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink",
            unresolvedItems.length > 0
              ? "cursor-pointer border-error-ink/40 hover:border-pink-ink hover:bg-blush/30"
              : "cursor-default",
          )}
        >
          <span className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Requires review</span>
            {unresolvedItems.length > 0 ? (
              <span className="text-pink-ink underline">View issues</span>
            ) : null}
          </span>
          <p className="mt-1 font-heading text-xl font-extrabold">{unresolvedItems.length}</p>
        </button>
      </div>

      <Card className="mt-5">
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            Reviewer title
            <Input
              className="mt-2"
              value={reviewerTitle}
              onChange={(event) => setReviewerTitle(event.target.value)}
              maxLength={80}
            />
          </label>
          <label className="text-sm font-semibold">
            Document classification
            <select
              value={classification}
              onChange={(event) => setClassification(event.target.value as DocumentClassification)}
              className="mt-2 h-9 w-full rounded-lg border border-input bg-background px-3 font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {Object.entries(classificationLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="rounded-xl bg-muted px-4 py-3 text-sm sm:col-span-2 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <p>
              <strong>Processing strategy:</strong> {strategy.replaceAll("_", " ")}
            </p>
            <p className="mt-1 text-muted-foreground sm:mt-0">
              Rule evidence strength: {Math.round(confidence * 100)}%
            </p>
          </div>
        </CardContent>
      </Card>

      {warnings.length ? (
        <div className="mt-5 rounded-xl bg-error-soft p-4 text-sm text-error-ink">
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-4" /> Document notes
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {[...new Set(warnings)].map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-heading text-xl font-semibold">Detected questions</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {Object.entries(counts).map(([type, count]) => (
              <Badge key={type} variant="secondary">
                {type.replaceAll("_", " ")}: {count}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as "all" | "review")}>
            <TabsList>
              <TabsTrigger value="all">All ({questions.length})</TabsTrigger>
              <TabsTrigger value="review">Requires review ({unresolvedItems.length})</TabsTrigger>
            </TabsList>
          </Tabs>
          {unresolvedItems.length > 0 ? (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => stepIssue(-1)}
                aria-label="Previous issue"
              >
                <ChevronLeft className="size-4" />
                Prev issue
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => stepIssue(1)}
                aria-label="Next issue"
              >
                Next issue
                <ChevronRight className="size-4" />
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {displayedQuestions.map(({ question, index, key }) => (
          <QuestionPreviewCard
            key={key}
            cardId={`question-card-${key}`}
            question={question}
            index={index}
            highlighted={highlightedKey === key}
            editing={editingKey === key}
            onToggleEdit={() => setEditingKey((current) => (current === key ? undefined : key))}
            onSave={(next) => {
              updateQuestionAt(index, () => ({
                ...next,
                manualApproval: undefined,
                status: "manually_corrected",
              }));
              setEditingKey(undefined);
            }}
            onRequestApprove={() => setApproveTargetIndex(index)}
            onUndoApprove={() => undoManualApproval(index)}
            onRemove={() => removeQuestionAt(index)}
          />
        ))}
      </div>

      {!displayedQuestions.length ? (
        <div className="mt-4">
          <StatePanel
            title={filter === "review" ? "No unresolved issues" : "No questions detected"}
            description={
              filter === "review"
                ? "All questions are structurally valid or manually approved."
                : "Choose another reviewer with explicit question boundaries."
            }
            action={
              filter === "review" ? (
                <Button variant="outline" onClick={() => setFilter("all")}>
                  Show all questions
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : null}

      {/* Sticky action bar positioned safely above universal bottom nav */}
      <div className="sticky-above-nav sticky z-30 mt-7 flex flex-col gap-4 rounded-2xl border bg-card/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-blush text-pink-ink">
            <FileQuestion className="size-4" />
          </span>
          <div>
            {unresolvedItems.length > 0 ? (
              <button
                type="button"
                onClick={() => setIssuesDialogOpen(true)}
                className="text-left font-semibold text-pink-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink"
              >
                {statusHeadline}
              </button>
            ) : (
              <p className="font-semibold">{statusHeadline}</p>
            )}
            <p className="mt-0.5 text-sm text-muted-foreground">
              {saveError ? (
                <span className="font-semibold text-error-ink">{saveError}</span>
              ) : canCreate ? (
                "Save this reviewer to your local library and start studying."
              ) : (
                "Click the notice above to jump directly to flagged questions."
              )}
            </p>
          </div>
        </div>
        <Button size="lg" disabled={!canCreate || saving} onClick={() => void createReviewer()}>
          {saving ? <Loader2 className="animate-spin" /> : null}
          Create the reviewer
          <ArrowRight className="size-4" />
        </Button>
      </div>

      {/* Review Issues Dialog */}
      <Dialog open={issuesDialogOpen} onOpenChange={setIssuesDialogOpen}>
        <DialogContent className="max-h-[80svh] max-w-xl overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>Questions requiring review ({unresolvedItems.length})</DialogTitle>
            <DialogDescription>
              Select any question below to jump directly to it and edit or approve.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-2.5">
            {unresolvedItems.map(({ question, index, key }) => {
              const hasBlocking = (question.blockingErrors?.length ?? 0) > 0;
              const issues = [...(question.blockingErrors ?? []), ...question.warnings];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => jumpToQuestion(key)}
                  className="w-full rounded-xl border bg-background p-3.5 text-left transition hover:border-primary hover:bg-blush/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-sm font-extrabold">Q{index + 1}</span>
                      <Badge variant="secondary" className="text-xs">
                        {question.type.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <Badge variant={hasBlocking ? "destructive" : "outline"} className="text-xs">
                      {hasBlocking ? "Blocking error" : "Warning"}
                    </Badge>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm font-medium text-foreground">
                    {question.prompt || "(Empty question text)"}
                  </p>
                  <ul className="mt-1.5 space-y-0.5 text-xs text-error-ink">
                    {issues.map((issue) => (
                      <li key={issue}>• {issue}</li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Manual Approval Confirmation Dialog */}
      <AlertDialog
        open={approveTargetIndex !== undefined}
        onOpenChange={(open) => !open && setApproveTargetIndex(undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this question?</AlertDialogTitle>
            <AlertDialogDescription>
              You have reviewed this question and confirmed that the detected warning does not
              affect its correctness. Manually approved questions are marked as user-approved rather
              than automatically verified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {approveTarget?.warnings.length ? (
            <ul className="rounded-xl bg-muted px-4 py-3 text-xs text-muted-foreground">
              {approveTarget.warnings.map((warning) => (
                <li key={warning}>• {warning}</li>
              ))}
            </ul>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (approveTargetIndex !== undefined) confirmManualApproval(approveTargetIndex);
              }}
            >
              Approve Question
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border bg-card p-4">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      <p className="mt-1 truncate font-heading text-xl font-extrabold">{value}</p>
    </div>
  );
}

function QuestionPreviewCard({
  cardId,
  question,
  index,
  highlighted,
  editing,
  onToggleEdit,
  onSave,
  onRequestApprove,
  onUndoApprove,
  onRemove,
}: {
  cardId: string;
  question: ReviewerQuestionRecord;
  index: number;
  highlighted: boolean;
  editing: boolean;
  onToggleEdit: () => void;
  onSave: (next: ReviewerQuestionRecord) => void;
  onRequestApprove: () => void;
  onUndoApprove: () => void;
  onRemove: () => void;
}) {
  const [draftPrompt, setDraftPrompt] = useState(question.prompt);
  const [draftOptions, setDraftOptions] = useState(question.options);
  const [draftAnswers, setDraftAnswers] = useState(question.answers.join(", "));
  const [draftExplanation, setDraftExplanation] = useState(question.explanation ?? "");
  const [draftSource, setDraftSource] = useState(question.source ?? "");
  const [draftPoints, setDraftPoints] = useState(String(question.points));

  const blockingErrors = question.blockingErrors ?? [];
  const hasBlocking = blockingErrors.length > 0 || question.status === "blocking_error";
  const hasWarnings = question.warnings.length > 0;
  const isApproved = question.status === "manually_approved";
  const canManuallyApprove = !hasBlocking && hasWarnings && !isApproved;

  function openEditor() {
    setDraftPrompt(question.prompt);
    setDraftOptions(question.options);
    setDraftAnswers(question.answers.join(", "));
    setDraftExplanation(question.explanation ?? "");
    setDraftSource(question.source ?? "");
    setDraftPoints(String(question.points));
    onToggleEdit();
  }

  function handleSave() {
    const parsedPoints = Number(draftPoints);
    onSave({
      ...question,
      prompt: draftPrompt.trim(),
      options: draftOptions.map((opt) => ({ ...opt, text: opt.text.trim() })),
      answers: draftAnswers
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean),
      explanation: draftExplanation.trim() || undefined,
      source: draftSource.trim() || undefined,
      points: Number.isFinite(parsedPoints) ? parsedPoints : question.points,
    });
  }

  return (
    <Card
      id={cardId}
      className={cn(
        "scroll-mt-8 transition-all",
        highlighted && "ring-2 ring-pink-ink ring-offset-2",
        hasBlocking && "border-destructive/50",
      )}
    >
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-heading text-sm font-extrabold">Q{index + 1}</span>
            <Badge variant="secondary">{question.type.replaceAll("_", " ")}</Badge>
            <Badge variant="outline">{question.points} pt{question.points === 1 ? "" : "s"}</Badge>
            {hasBlocking ? (
              <Badge variant="destructive" className="gap-1">
                <ShieldAlert className="size-3.5" /> Blocking error
              </Badge>
            ) : isApproved ? (
              <Badge className="gap-1 bg-sage-soft text-success-ink hover:bg-sage-soft">
                <ShieldCheck className="size-3.5" /> Manually approved
              </Badge>
            ) : hasWarnings ? (
              <Badge variant="outline" className="gap-1 border-error-ink/40 text-error-ink">
                <AlertTriangle className="size-3.5" /> Requires review
              </Badge>
            ) : (
              <Badge className="gap-1 bg-sage-soft text-success-ink hover:bg-sage-soft">
                <CheckCircle2 className="size-3.5" />
                {question.status === "manually_corrected" ? "Manually corrected" : "Validated"}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {canManuallyApprove ? (
              <Button variant="outline" size="sm" onClick={onRequestApprove}>
                Ignore warning
              </Button>
            ) : null}
            {isApproved ? (
              <Button variant="ghost" size="sm" onClick={onUndoApprove}>
                <Undo2 className="size-3.5" /> Undo approval
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={editing ? onToggleEdit : openEditor}>
              <PencilLine className="size-3.5" />
              {editing ? "Close" : hasBlocking || hasWarnings ? "Fix issue" : "Edit"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRemove}
              aria-label={`Remove question ${index + 1}`}
            >
              <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
            </Button>
          </div>
        </div>

        {(hasBlocking || (hasWarnings && !isApproved)) ? (
          <div
            role="alert"
            className="mt-3 rounded-xl bg-error-soft p-3 text-xs font-medium text-error-ink"
          >
            <ul className="space-y-1">
              {blockingErrors.map((err) => (
                <li key={err}>
                  <strong>Blocking:</strong> {err}
                </li>
              ))}
              {question.warnings.map((warning) => (
                <li key={warning}>
                  <strong>Warning:</strong> {warning}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {!editing ? (
          <div className="mt-3 space-y-3">
            <p className="break-words font-medium leading-6">
              {question.prompt || "(Empty question text)"}
            </p>
            {question.options.length > 0 ? (
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {question.options.map((option) => (
                  <li
                    key={option.id}
                    className="min-w-0 break-words rounded-xl border bg-background px-3 py-2 text-sm"
                  >
                    <span className="mr-2 font-bold text-pink-ink">{option.id}.</span>
                    <span>{option.text}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>
                <strong>Answer:</strong>{" "}
                {question.answers.length ? question.answers.join(", ") : "Missing"}
              </span>
              {question.source ? (
                <span>
                  <strong>Source:</strong> {question.source}
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3 rounded-2xl border bg-background/70 p-4">
            <label className="block text-xs font-bold">
              Question text
              <Textarea
                className="mt-1.5"
                value={draftPrompt}
                onChange={(e) => setDraftPrompt(e.target.value)}
              />
            </label>

            {draftOptions.length > 0 ? (
              <div className="space-y-2">
                <span className="block text-xs font-bold">Answer options</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {draftOptions.map((opt, optIndex) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <span className="w-6 text-center text-xs font-extrabold text-pink-ink">
                        {opt.id}
                      </span>
                      <Input
                        value={opt.text}
                        onChange={(e) =>
                          setDraftOptions((prev) =>
                            prev.map((item, i) =>
                              i === optIndex ? { ...item, text: e.target.value } : item,
                            ),
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <label className="block text-xs font-bold">
                Correct answer(s) (comma-separated)
                <Input
                  className="mt-1.5"
                  value={draftAnswers}
                  onChange={(e) => setDraftAnswers(e.target.value)}
                  placeholder="e.g. A or A, B"
                />
              </label>
              <label className="block text-xs font-bold">
                Points
                <Input
                  className="mt-1.5"
                  type="number"
                  min={1}
                  value={draftPoints}
                  onChange={(e) => setDraftPoints(e.target.value)}
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold">
                Explanation (optional)
                <Input
                  className="mt-1.5"
                  value={draftExplanation}
                  onChange={(e) => setDraftExplanation(e.target.value)}
                />
              </label>
              <label className="block text-xs font-bold">
                Source reference (optional)
                <Input
                  className="mt-1.5"
                  value={draftSource}
                  onChange={(e) => setDraftSource(e.target.value)}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={onToggleEdit}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave}>
                Save changes
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
