"use client";
import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DemoBadge, PageHeading, StatePanel } from "@/components/study/shared";
import { questionTypeLabel, resultReviewItems } from "@/fixtures/study-demo";

export function AnswerReviewScreen() {
  const [filter, setFilter] = useState("all");
  const items = resultReviewItems.filter(
    (item) => filter === "all" || (filter === "correct" ? item.correct : !item.correct),
  );
  return (
    <div>
      <PageHeading
        eyebrow="Answer review"
        title="Learn from every choice"
        description="Compare the sample answer, correct answer, explanation, and source reference."
        actions={<DemoBadge />}
      />
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="mb-5">
          <TabsTrigger value="all">All 50</TabsTrigger>
          <TabsTrigger value="correct">Correct 42</TabsTrigger>
          <TabsTrigger value="incorrect">Incorrect 8</TabsTrigger>
        </TabsList>
      </Tabs>
      {items.length ? (
        <Accordion>
          {items.map((item, index) => (
            <AccordionItem key={item.question.id} value={item.question.id}>
              <AccordionTrigger>
                <span className="flex w-full items-center gap-3 pr-3 text-left">
                  {item.correct ? (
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
                    className={`rounded-xl p-3 text-sm ${item.correct ? "bg-sage-soft text-success-ink" : "bg-error-soft text-error-ink"}`}
                  >
                    <strong>Your answer:</strong> {item.userAnswer}
                  </div>
                  {!item.correct ? (
                    <div className="rounded-xl bg-sage-soft p-3 text-sm text-success-ink">
                      <strong>Correct answer:</strong> {item.correctAnswer}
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
          title="No answers in this filter"
          description="The deterministic fixture has no items for this state."
        />
      )}
    </div>
  );
}
