"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Link2,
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
import { cn } from "@/lib/utils";
import type { MatchingQuestion, MultiSelectQuestion, Question } from "@/domain/study";
import { demoQuestions, questionTypeLabel } from "@/fixtures/study-demo";

type AnswerState = { selection?: string | string[] | Record<string, string>; correct: boolean };
const sameSet = (left: string[], right: string[]) =>
  left.length === right.length && left.every((item) => right.includes(item));

export function QuizScreen({ attemptId }: { attemptId: string }) {
  const questions = useMemo(
    () =>
      attemptId.includes("mistakes")
        ? [demoQuestions[0]]
        : attemptId.includes("retake")
          ? [...demoQuestions].reverse()
          : demoQuestions,
    [attemptId],
  );
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [draftMulti, setDraftMulti] = useState<string[]>([]);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [activeTerm, setActiveTerm] = useState<string>();
  const [exitOpen, setExitOpen] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const question = questions[index];
  const answer = answers[question.id];
  const committed = Boolean(answer);
  function finishAnswer(state: AnswerState) {
    setAnswers((current) => ({ ...current, [question.id]: state }));
    window.setTimeout(() => feedbackRef.current?.focus(), 30);
  }
  function changeQuestion(next: number) {
    setIndex(next);
    setDraftMulti([]);
    setPairs({});
    setActiveTerm(undefined);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
              <span className="truncate">Networking Midterm Review</span>
              <span>
                {index + 1} / {questions.length}
              </span>
            </div>
            <Progress
              value={((index + 1) / questions.length) * 100}
              className="h-2 [&_[data-slot=progress-indicator]]:bg-sage"
            />
          </div>
          <span className="hidden rounded-full bg-blush px-3 py-1 text-xs font-bold text-pink-ink sm:block">
            Sample quiz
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
        <h1 className="text-2xl font-extrabold leading-snug sm:text-3xl" tabIndex={-1}>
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
              <p className="mt-1 text-xs text-muted-foreground">
                {question.source.document} · sample reference
              </p>
            </div>
          </div>
        ) : null}
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[760px] justify-between gap-3">
          <Button
            variant="outline"
            size="lg"
            disabled={index === 0}
            onClick={() => changeQuestion(index - 1)}
          >
            <ArrowLeft /> Previous
          </Button>
          {index === questions.length - 1 ? (
            <Button size="lg" asChild disabled={Object.keys(answers).length !== questions.length}>
              <Link href="/results/result-42">View results</Link>
            </Button>
          ) : (
            <Button size="lg" disabled={!committed} onClick={() => changeQuestion(index + 1)}>
              Next <ArrowRight />
            </Button>
          )}
        </div>
      </footer>
      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Leave this sample quiz?</DialogTitle>
            <DialogDescription>
              In the real product your position and committed answers will be saved. This phase only
              demonstrates the resume message.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExitOpen(false)}>
              Keep studying
            </Button>
            <Button asChild>
              <Link href="/reviewers/networking-50">Save & leave demo</Link>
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
  answer?: AnswerState;
  draftMulti: string[];
  setDraftMulti: (value: string[]) => void;
  pairs: Record<string, string>;
  setPairs: (value: Record<string, string>) => void;
  activeTerm?: string;
  setActiveTerm: (value?: string) => void;
  commit: (answer: AnswerState) => void;
}) {
  if (question.type === "matching")
    return (
      <MatchingInput
        question={question}
        committed={Boolean(answer)}
        pairs={pairs}
        setPairs={setPairs}
        activeTerm={activeTerm}
        setActiveTerm={setActiveTerm}
        commit={commit}
      />
    );
  if (question.type === "multi_select")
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
            onClick={() => commit({ selection: option.id, correct })}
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
  commit: (answer: AnswerState) => void;
  answer?: AnswerState;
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
        onClick={() =>
          commit({ selection: selected, correct: sameSet(selected, question.correctOptionIds) })
        }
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
  commit: (answer: AnswerState) => void;
}) {
  const used = Object.values(pairs);
  function chooseDefinition(id: string) {
    if (!activeTerm) return;
    const next = { ...pairs, [activeTerm]: id };
    setPairs(next);
    setActiveTerm(undefined);
  }
  const correct = Object.entries(question.correctPairs).every(
    ([term, definition]) => pairs[term] === definition,
  );
  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">
        Select a term, then its definition. Every pair needs a match before checking.
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2" aria-label="Terms">
          {question.terms.map((term, index) => (
            <button
              type="button"
              key={term.id}
              disabled={committed}
              onClick={() => setActiveTerm(term.id)}
              className={cn(
                "flex min-h-14 w-full items-center gap-3 rounded-xl border bg-card p-3 text-left font-bold",
                activeTerm === term.id && "border-pink-ink bg-blush",
                pairs[term.id] && "border-sage bg-sage-soft",
              )}
            >
              <span className="grid size-7 place-items-center rounded-full bg-white text-xs">
                {index + 1}
              </span>
              {term.label}
            </button>
          ))}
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
          onClick={() => commit({ selection: pairs, correct })}
        >
          Check all pairs
        </Button>
      </div>
    </div>
  );
}
