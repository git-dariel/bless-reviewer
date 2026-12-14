"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileQuestion,
  Loader2,
  PencilLine,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHeading, RouteScreenSkeleton, StatePanel } from "@/components/shared/page-primitives";
import type { ReviewerEntity } from "@/domain/local-data";
import type { QuestionType } from "@/domain/study";
import {
  ReviewerEngine,
  type DocumentClassification,
  type ReviewerQuestionRecord,
} from "@/engines/reviewer";
import { transformReviewerQuestions } from "@/engines/reviewer/application-transformer";
import { DATABASE_VERSION } from "@/lib/db/database";
import { documentRepository, studyRepository } from "@/services/local";
import { useStudyStore } from "@/stores/study-store";

const classificationLabels: Record<DocumentClassification, string> = {
  study_bloom_reviewer: "Study Bloom standardized reviewer",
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
]);

function createId(prefix: string) {
  return `${prefix}-${globalThis.crypto.randomUUID()}`;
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
  const [editingId, setEditingId] = useState<string>();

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
        setDocumentName(primaryDocument);
        setReviewerTitle(
          primary.reviewer.title?.trim() ||
            primaryDocument.replace(/\.[^.]+$/, "") ||
            "Imported reviewer",
        );
        setClassification(primary.classification.classification);
        setConfidence(primary.classification.confidence);
        setStrategy(primary.strategy);
        setQuestions(results.flatMap((result) => result.reviewer.questions));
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
  const needsReview = questions.filter((question) => !savableStatuses.has(question.status));
  const canCreate = questions.length > 0 && needsReview.length === 0;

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

  return (
    <div className="mx-auto max-w-5xl pb-24">
      <PageHeading
        eyebrow="Import a reviewer · Step 3 of 3"
        title="Review detected questions"
        description="Confirm the detected answers and points, then create the reviewer in your library. Your original file stays unchanged."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Summary label="Detected type" value={classificationLabels[classification]} />
        <Summary label="Questions" value={String(questions.length)} />
        <Summary label="Total points" value={String(totalPoints)} />
        <Summary label="Requires review" value={String(needsReview.length)} />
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
            <AlertTriangle className="size-4" /> Validation notes
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {[...new Set(warnings)].map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold">Detected questions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Edit only what needs correction before creating the reviewer.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(counts).map(([type, count]) => (
            <Badge key={type} variant="secondary">
              {type.replaceAll("_", " ")}: {count}
            </Badge>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {questions.map((question, index) => (
          <QuestionPreviewCard
            key={`${question.originalId}-${index}`}
            question={question}
            index={index}
            editing={editingId === question.originalId}
            onToggleEdit={() =>
              setEditingId((current) =>
                current === question.originalId ? undefined : question.originalId,
              )
            }
            onChange={(next) =>
              setQuestions((current) => current.map((item) => (item === question ? next : item)))
            }
            onRemove={() => setQuestions((current) => current.filter((item) => item !== question))}
          />
        ))}
      </div>

      {!questions.length ? (
        <StatePanel
          title="No questions detected"
          description="Choose another reviewer with explicit question boundaries."
        />
      ) : null}

      <div className="sticky bottom-4 z-20 mt-7 flex flex-col gap-4 rounded-2xl border bg-card/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-blush text-pink-ink">
            <FileQuestion className="size-4" />
          </span>
          <div>
            <p className="font-semibold">
              {canCreate
                ? `${questions.length} questions are ready to save.`
                : `${needsReview.length} question${needsReview.length === 1 ? "" : "s"} still need review.`}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Create the reviewer to open the complete question set in your library.
            </p>
            {saveError ? <p className="mt-2 text-sm text-destructive">{saveError}</p> : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <Button variant="outline" asChild disabled={saving}>
            <Link href="/import?workflow=existing-reviewer">Choose another file</Link>
          </Button>
          <Button
            size="lg"
            disabled={!canCreate || saving || !reviewerTitle.trim()}
            onClick={() => void createReviewer()}
          >
            {saving ? <Loader2 className="animate-spin" /> : <ArrowRight />}
            {saving ? "Creating reviewer…" : "Create the reviewer"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function QuestionPreviewCard({
  question,
  index,
  editing,
  onToggleEdit,
  onChange,
  onRemove,
}: {
  question: ReviewerQuestionRecord;
  index: number;
  editing: boolean;
  onToggleEdit: () => void;
  onChange: (question: ReviewerQuestionRecord) => void;
  onRemove: () => void;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-4 px-4 sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Q{index + 1}</Badge>
            <Badge variant="outline">{question.type.replaceAll("_", " ")}</Badge>
            <Badge variant="outline">
              {question.points} point{question.points === 1 ? "" : "s"}
            </Badge>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant={editing ? "secondary" : "ghost"}
            size="icon"
            aria-label={`${editing ? "Finish editing" : "Edit"} question ${index + 1}`}
            title={`${editing ? "Finish editing" : "Edit"} question ${index + 1}`}
            onClick={onToggleEdit}
          >
            {editing ? <CheckCircle2 /> : <PencilLine />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            aria-label={`Remove question ${index + 1}`}
            title={`Remove question ${index + 1}`}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <CardContent className="space-y-4">
        {editing ? (
          <Textarea
            aria-label={`Question ${index + 1} prompt`}
            className="min-h-24 text-base leading-7"
            value={question.prompt}
            onChange={(event) =>
              onChange({
                ...question,
                prompt: event.target.value,
                provenance: "manual",
                status: "manually_corrected",
              })
            }
          />
        ) : (
          <h3 className="max-w-4xl text-base leading-7 font-semibold sm:text-lg">
            {question.prompt}
          </h3>
        )}

        {question.options.length ? (
          <ol className="grid gap-2 sm:grid-cols-2">
            {question.options.map((option) => (
              <li key={option.id} className="rounded-xl border px-4 py-3 text-sm leading-6">
                <strong>{option.id}.</strong> {option.text}
              </li>
            ))}
          </ol>
        ) : null}

        <div className="rounded-xl bg-sage-soft px-4 py-3 text-sm text-success-ink">
          <strong>{question.type === "essay" ? "Suggested answer" : "Mapped answer"}:</strong>{" "}
          {question.type === "essay"
            ? (question.suggestedAnswer ?? "Manual scoring required")
            : question.answers.join(", ") || "Missing"}
        </div>

        {editing && question.type !== "essay" ? (
          <label className="block text-sm font-semibold">
            Correct answer key
            <Input
              className="mt-2"
              aria-label={`Correct answer for question ${index + 1}`}
              value={question.answers.join(",")}
              onChange={(event) =>
                onChange({
                  ...question,
                  answers: event.target.value
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean),
                  provenance: "manual",
                  status: "manually_corrected",
                })
              }
            />
          </label>
        ) : null}

        {question.rubric ? (
          <p className="text-sm leading-6 text-muted-foreground">
            <strong className="text-foreground">Rubric:</strong> {question.rubric}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <p className="text-xs text-muted-foreground">Source ID: {question.originalId}</p>
          {question.warnings.length ? (
            <ul className="list-disc pl-5 text-sm text-error-ink">
              {question.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm font-semibold text-success-ink">
              <CheckCircle2 className="size-4" /> Structurally validated
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <p className="mt-1 font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
