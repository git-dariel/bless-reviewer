"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeading, StatePanel } from "@/components/shared/page-primitives";
import { questionTypeLabel, type AnswerSelection, type Question } from "@/domain/study";
import { useStudyStore } from "@/stores/study-store";

type Filter = "all" | "correct" | "incorrect";

export function AnswerReviewScreen({ resultId: propResultId }: { resultId?: string }) {
  const params = useParams<{ id?: string }>();
  const resultId = propResultId ?? decodeURIComponent(params.id ?? "");
  const [filter, setFilter] = useState<Filter>("all");
  const attempt = useStudyStore((state) => state.attempts[resultId]);
  const ensureAttempt = useStudyStore((state) => state.ensureAttempt);
  useEffect(() => {
    if (!attempt) void ensureAttempt(resultId);
  }, [attempt, ensureAttempt, resultId]);

  const items = useMemo(() => {
    if (!attempt) return [];
    return attempt.questions
      .map((question) => ({ question, answer: attempt.answers[question.id] }))
      .filter((item) => item.answer)
      .filter((item) =>
        filter === "all" ? true : filter === "correct" ? item.answer.correct : !item.answer.correct,
      );
  }, [attempt, filter]);
  const correct = attempt
    ? Object.values(attempt.answers).filter((answer) => answer.correct).length
    : 0;
  const incorrect = attempt ? Object.keys(attempt.answers).length - correct : 0;

  return (
    <div>
      <PageHeading title="Answer review" />
      <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
        <TabsList className="mb-5">
          <TabsTrigger value="all">All {attempt?.questions.length ?? 0}</TabsTrigger>
          <TabsTrigger value="correct">Correct {correct}</TabsTrigger>
          <TabsTrigger value="incorrect">Incorrect {incorrect}</TabsTrigger>
        </TabsList>
      </Tabs>
      {items.length ? (
        <Accordion>
          {items.map((item, index) => (
            <AccordionItem key={item.question.id} value={item.question.id}>
              <AccordionTrigger>
                <span className="flex w-full items-center gap-3 pr-3 text-left">
                  {item.answer.correct ? (
                    <CheckCircle2 className="size-5 shrink-0 text-success-ink" />
                  ) : (
                    <XCircle className="size-5 shrink-0 text-error-ink" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block line-clamp-2 font-bold">
                      {index + 1}. {item.question.prompt}
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {questionTypeLabel[item.question.type]}
                    </span>
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3 pl-8">
                  <div
                    className={`rounded-xl p-3 text-sm ${item.answer.correct ? "bg-sage-soft text-success-ink" : "bg-error-soft text-error-ink"}`}
                  >
                    <strong>Your answer:</strong>{" "}
                    {formatSelection(item.question, item.answer.selection)}
                  </div>
                  {!item.answer.correct ? (
                    <div className="rounded-xl bg-sage-soft p-3 text-sm text-success-ink">
                      <strong>Correct answer:</strong> {formatCorrectAnswer(item.question)}
                    </div>
                  ) : null}
                  <p className="text-sm leading-6">{item.question.explanation}</p>
                  <div className="rounded-xl bg-muted p-3 text-sm">
                    <strong>{item.question.source.location}</strong>
                    <p className="mt-1 italic text-muted-foreground">
                      “{item.question.source.excerpt}”
                    </p>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <StatePanel
          title={attempt ? "No answers in this filter" : "Loading answer review"}
          description={
            attempt
              ? "Choose another filter to review the committed answers."
              : "The local database is preparing this attempt."
          }
        />
      )}
    </div>
  );
}

function formatSelection(question: Question, selection: AnswerSelection) {
  if (question.type === "essay") {
    return typeof selection === "string" && selection ? selection : "Not manually scored";
  }
  if (question.type === "matching" && typeof selection === "object" && !Array.isArray(selection)) {
    return question.terms
      .map((term) => {
        const definition = question.definitions.find((item) => item.id === selection[term.id]);
        return `${term.label} → ${definition?.label ?? "No match"}`;
      })
      .join(", ");
  }
  if (question.type === "multi_select" && Array.isArray(selection)) {
    return question.options
      .filter((option) => selection.includes(option.id))
      .map((option) => option.label)
      .join(", ");
  }
  if (typeof selection === "string" && question.type !== "matching") {
    return question.options.find((option) => option.id === selection)?.label ?? selection;
  }
  return "No answer";
}

function formatCorrectAnswer(question: Question) {
  if (question.type === "essay") {
    return question.suggestedAnswer ?? question.rubric ?? "Manual review required";
  }
  if (question.type === "matching") {
    return question.terms
      .map((term) => {
        const definition = question.definitions.find(
          (item) => item.id === question.correctPairs[term.id],
        );
        return `${term.label} → ${definition?.label}`;
      })
      .join(", ");
  }
  if (question.type === "multi_select") {
    return question.options
      .filter((option) => question.correctOptionIds.includes(option.id))
      .map((option) => option.label)
      .join(", ");
  }
  return question.options.find((option) => option.id === question.correctOptionId)?.label ?? "";
}
