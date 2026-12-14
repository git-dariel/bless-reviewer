"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Link2,
  LoaderCircle,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { StatePanel } from "@/components/shared/page-primitives";
import {
  questionTypeLabel,
  type AnswerSelection,
  type CommittedAnswer,
  type MatchingQuestion,
  type MultiSelectQuestion,
  type Question,
} from "@/domain/study";
import { cn } from "@/lib/utils";
import { useStudyStore } from "@/stores/study-store";

export function QuizScreen({ attemptId: propAttemptId }: { attemptId?: string }) {
  const params = useParams<{ id?: string }>();
  const attemptId = propAttemptId ?? decodeURIComponent(params.id ?? "");
  const router = useRouter();
  const attempt = useStudyStore((state) => state.attempts[attemptId]);
  const ensureAttempt = useStudyStore((state) => state.ensureAttempt);
  const commitAttemptAnswer = useStudyStore((state) => state.commitAttemptAnswer);
  const moveAttemptCursor = useStudyStore((state) => state.moveAttemptCursor);
  const finishAttempt = useStudyStore((state) => state.finishAttempt);
  const [loadError, setLoadError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const [draftMulti, setDraftMulti] = useState<string[]>([]);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [activeTerm, setActiveTerm] = useState<string>();
  const [exitOpen, setExitOpen] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (attempt) return;
    let active = true;
    void ensureAttempt(attemptId).catch((error: unknown) => {
      if (active) {
        setLoadError(error instanceof Error ? error.message : "Unable to load this attempt");
      }
    });
    return () => {
      active = false;
    };
  }, [attempt, attemptId, ensureAttempt]);

  if (loadError) {
    return (
      <div className="grid min-h-svh place-items-center px-4 text-center" role="alert">
        <div>
          <XCircle className="mx-auto size-7 text-error-ink" />
          <p className="mt-3 font-bold">This quiz attempt could not be loaded.</p>
          <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
          <Button asChild className="mt-4">
            <Link href="/library">Return to library</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="grid min-h-svh place-items-center text-center" aria-busy="true">
        <div>
          <LoaderCircle className="mx-auto size-7 animate-spin text-pink-ink motion-reduce:animate-none" />
          <p className="mt-3 font-bold">Loading your quiz attempt…</p>
        </div>
      </div>
    );
  }

  const question = attempt.questions[attempt.cursor];
  const answer = attempt.answers[question.id];
  const committed = Boolean(answer);

  async function finishAnswer(selection: AnswerSelection) {
    try {
      setSaveError(undefined);
      await commitAttemptAnswer(attempt.id, question.id, selection);
      window.setTimeout(() => feedbackRef.current?.focus(), 30);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "This answer could not be saved locally.",
      );
    }
  }

  async function changeQuestion(next: number) {
    try {
      setSaveError(undefined);
      await moveAttemptCursor(attempt.id, next);
      setDraftMulti([]);
      setPairs({});
      setActiveTerm(undefined);
      window.scrollTo({ top: 0, behavior: "smooth" });
      window.setTimeout(() => headingRef.current?.focus(), 30);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Your quiz position could not be saved.",
      );
    }
  }

  async function viewResults() {
    try {
      setSaveError(undefined);
      await finishAttempt(attempt.id);
      router.push(`/results/${attempt.id}`);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "The result could not be saved locally.",
      );
    }
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4 sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Exit quiz"
            onClick={() => setExitOpen(true)}
          >
            <X />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
              <span className="truncate">{attempt.reviewerTitle}</span>
              <span>
                {attempt.cursor + 1} / {attempt.questions.length}
              </span>
            </div>
            <Progress
              value={((attempt.cursor + 1) / attempt.questions.length) * 100}
              className="h-2 [&_[data-slot=progress-indicator]]:bg-sage"
            />
          </div>
          <span className="hidden rounded-full bg-blush px-3 py-1 text-xs font-bold text-pink-ink sm:block">
            Local quiz
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[760px] px-4 py-7 pb-32 sm:px-6 sm:py-10">
        <div className="mb-4 flex items-center justify-between">
          <span className="rounded-full bg-blush px-3 py-1 text-xs font-extrabold text-pink-ink">
            {questionTypeLabel[question.type]}
          </span>
          {committed ? (
            <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
              <Check className="size-3.5" /> Answer locked
            </span>
          ) : null}
        </div>
        <h1
          ref={headingRef}
          className="text-2xl font-extrabold leading-snug sm:text-3xl"
          tabIndex={-1}
        >
          {question.prompt}
        </h1>
        <div className="mt-7">
          <QuestionInput
            question={question}
            answer={answer}
            draftMulti={draftMulti}
            setDraftMulti={setDraftMulti}
            pairs={pairs}
            setPairs={setPairs}
            activeTerm={activeTerm}
            setActiveTerm={setActiveTerm}
            commit={finishAnswer}
          />
        </div>
        {answer ? (
          <div
            ref={feedbackRef}
            tabIndex={-1}
            role="status"
            aria-live="polite"
            className={cn(
              "mt-6 rounded-2xl border p-5",
              answer.correct
                ? "border-sage bg-sage-soft text-success-ink"
                : "border-[#e9a9b0] bg-error-soft text-error-ink",
            )}
          >
            <div className="flex items-start gap-3">
              {answer.correct ? (
                <CheckCircle2 className="mt-0.5 size-6 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 size-6 shrink-0" />
              )}
              <div>
                <h2 className="text-lg font-bold">
                  {answer.correct ? "That’s right" : "Not quite — here’s the correction"}
                </h2>
                <p className="mt-2 leading-6">{question.explanation}</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-white/65 p-3 text-sm">
              <p className="font-bold">Source · {question.source.location}</p>
              <p className="mt-1 italic text-foreground/75">“{question.source.excerpt}”</p>
              <p className="mt-1 text-xs text-muted-foreground">{question.source.document}</p>
            </div>
          </div>
        ) : null}
        {saveError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-error-soft p-3 text-sm font-bold text-error-ink"
          >
            {saveError}
          </p>
        ) : null}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[760px] justify-between gap-3">
          <Button
            variant="outline"
            size="lg"
            disabled={attempt.cursor === 0}
            onClick={() => void changeQuestion(attempt.cursor - 1)}
          >
            <ArrowLeft /> Previous
          </Button>
          {attempt.cursor === attempt.questions.length - 1 ? (
            <Button
              size="lg"
              disabled={Object.keys(attempt.answers).length !== attempt.questions.length}
              onClick={() => void viewResults()}
            >
              View results
            </Button>
          ) : (
            <Button
              size="lg"
              disabled={!committed}
              onClick={() => void changeQuestion(attempt.cursor + 1)}
            >
              Next <ArrowRight />
            </Button>
          )}
        </div>
      </footer>

      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save and leave this quiz?</DialogTitle>
            <DialogDescription>
              Your current position, question order, and every committed answer are saved in this
              browser&apos;s local database.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExitOpen(false)}>
              Keep studying
            </Button>
            <Button asChild>
              <Link href="/reviewers/networking-50">Save & leave</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QuestionInput({
  question,
  answer,
  draftMulti,
  setDraftMulti,
  pairs,
  setPairs,
  activeTerm,
  setActiveTerm,
  commit,
}: {
  question: Question;
  answer?: CommittedAnswer;
  draftMulti: string[];
  setDraftMulti: (value: string[]) => void;
  pairs: Record<string, string>;
  setPairs: (value: Record<string, string>) => void;
  activeTerm?: string;
  setActiveTerm: (value?: string) => void;
  commit: (selection: AnswerSelection) => Promise<void>;
}) {
  if (question.type === "essay") {
    return (
      <StatePanel
        title="Essay practice is not available yet"
        description="This question needs a manually scored response. Return to the reviewer to study its suggested answer and rubric."
      />
    );
  }
  if (question.type === "matching") {
    const committedPairs =
      answer && typeof answer.selection === "object" && !Array.isArray(answer.selection)
        ? answer.selection
        : pairs;
    return (
      <MatchingInput
        question={question}
        committed={Boolean(answer)}
        pairs={committedPairs}
        setPairs={setPairs}
        activeTerm={activeTerm}
        setActiveTerm={setActiveTerm}
        commit={commit}
      />
    );
  }
  if (question.type === "multi_select") {
    return (
      <MultiInput
        question={question}
        committed={Boolean(answer)}
        selected={draftMulti}
        setSelected={setDraftMulti}
        commit={commit}
        answer={answer}
      />
    );
  }
  return (
    <div className="space-y-3">
      {question.options.map((option, optionIndex) => {
        const selected = answer?.selection === option.id;
        const correct = option.id === question.correctOptionId;
        return (
          <button
            type="button"
            key={option.id}
            disabled={Boolean(answer)}
            onClick={() => void commit(option.id)}
            className={cn(
              "flex min-h-16 w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left font-bold transition",
              !answer && "hover:border-primary hover:bg-blush/40",
              answer && correct && "border-sage bg-sage-soft text-success-ink",
              answer && selected && !correct && "border-[#e9a9b0] bg-error-soft text-error-ink",
            )}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full border bg-white text-sm">
              {String.fromCharCode(65 + optionIndex)}
            </span>
            <span className="flex-1">{option.label}</span>
            {answer && correct ? (
              <CheckCircle2 className="size-5" />
            ) : answer && selected ? (
              <XCircle className="size-5" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function MultiInput({
  question,
  committed,
  selected,
  setSelected,
  commit,
  answer,
}: {
  question: MultiSelectQuestion;
  committed: boolean;
  selected: string[];
  setSelected: (value: string[]) => void;
  commit: (selection: AnswerSelection) => Promise<void>;
  answer?: CommittedAnswer;
}) {
  const answerSelection = Array.isArray(answer?.selection) ? answer.selection : [];
  return (
    <div>
      <div className="space-y-3">
        {question.options.map((option) => {
          const checked = committed
            ? answerSelection.includes(option.id)
            : selected.includes(option.id);
          const correct = question.correctOptionIds.includes(option.id);
          return (
            <label
              key={option.id}
              className={cn(
                "flex min-h-16 items-center gap-3 rounded-2xl border bg-card p-4 font-bold",
                !committed && "hover:bg-blush/40",
                committed && correct && "border-sage bg-sage-soft text-success-ink",
                committed && checked && !correct && "border-[#e9a9b0] bg-error-soft text-error-ink",
              )}
            >
              <input
                type="checkbox"
                className="size-5 accent-[#9b456b]"
                checked={checked}
                disabled={committed}
                onChange={() =>
                  setSelected(
                    checked ? selected.filter((id) => id !== option.id) : [...selected, option.id],
                  )
                }
              />
              <span className="flex-1">{option.label}</span>
              {committed && correct ? (
                <CheckCircle2 className="size-5" />
              ) : committed && checked ? (
                <XCircle className="size-5" />
              ) : null}
            </label>
          );
        })}
      </div>
      <Button
        className="mt-5 w-full sm:w-auto"
        size="lg"
        disabled={committed || selected.length === 0}
        onClick={() => void commit(selected)}
      >
        Check answer
      </Button>
    </div>
  );
}

function MatchingInput({
  question,
  committed,
  pairs,
  setPairs,
  activeTerm,
  setActiveTerm,
  commit,
}: {
  question: MatchingQuestion;
  committed: boolean;
  pairs: Record<string, string>;
  setPairs: (value: Record<string, string>) => void;
  activeTerm?: string;
  setActiveTerm: (value?: string) => void;
  commit: (selection: AnswerSelection) => Promise<void>;
}) {
  const used = Object.values(pairs);
  function chooseDefinition(id: string) {
    if (!activeTerm) return;
    setPairs({ ...pairs, [activeTerm]: id });
    setActiveTerm(undefined);
  }
  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">
        Select a term, then its definition. Every pair needs a match before checking.
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2" aria-label="Terms">
          {question.terms.map((term, index) => {
            const pairCorrect = question.correctPairs[term.id] === pairs[term.id];
            return (
              <button
                type="button"
                key={term.id}
                disabled={committed}
                onClick={() => setActiveTerm(term.id)}
                className={cn(
                  "flex min-h-14 w-full items-center gap-3 rounded-xl border bg-card p-3 text-left font-bold",
                  activeTerm === term.id && "border-pink-ink bg-blush",
                  !committed && pairs[term.id] && "border-sage bg-sage-soft",
                  committed && pairCorrect && "border-sage bg-sage-soft text-success-ink",
                  committed && !pairCorrect && "border-[#e9a9b0] bg-error-soft text-error-ink",
                )}
              >
                <span className="grid size-7 place-items-center rounded-full bg-white text-xs">
                  {index + 1}
                </span>
                {term.label}
              </button>
            );
          })}
        </div>
        <div className="space-y-2" aria-label="Definitions">
          {question.definitions.map((definition) => (
            <button
              type="button"
              key={definition.id}
              disabled={committed || used.includes(definition.id)}
              onClick={() => chooseDefinition(definition.id)}
              className={cn(
                "min-h-14 w-full rounded-xl border bg-card p-3 text-left text-sm font-semibold",
                activeTerm &&
                  !used.includes(definition.id) &&
                  "hover:border-pink-ink hover:bg-blush",
                used.includes(definition.id) && "border-sage bg-sage-soft",
              )}
            >
              <Link2 className="mr-2 inline size-4" />
              {definition.label}
            </button>
          ))}
        </div>
      </div>
      {committed ? (
        <div className="mt-4 space-y-2" aria-label="Matching pair feedback">
          {question.terms.map((term) => {
            const selectedId = pairs[term.id];
            const selected = question.definitions.find((item) => item.id === selectedId)?.label;
            const correct = question.correctPairs[term.id] === selectedId;
            return (
              <div
                key={term.id}
                className={cn(
                  "rounded-xl px-3 py-2 text-sm font-bold",
                  correct ? "bg-sage-soft text-success-ink" : "bg-error-soft text-error-ink",
                )}
              >
                {term.label} → {selected ?? "No match"}
                {!correct ? (
                  <span className="block font-normal">
                    Correct:{" "}
                    {
                      question.definitions.find(
                        (item) => item.id === question.correctPairs[term.id],
                      )?.label
                    }
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button
          variant="outline"
          disabled={committed || Object.keys(pairs).length === 0}
          onClick={() => {
            setPairs({});
            setActiveTerm(undefined);
          }}
        >
          <RotateCcw /> Reset pairs
        </Button>
        <Button
          disabled={committed || Object.keys(pairs).length !== question.terms.length}
          onClick={() => void commit(pairs)}
        >
          Check all pairs
        </Button>
      </div>
    </div>
  );
}
