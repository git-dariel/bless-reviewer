"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Check, RefreshCw, Target, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DemoBadge, PageHeading } from "@/components/study/shared";
import { scoreAttempt } from "@/domain/quiz-engine";
import type { QuestionType } from "@/domain/study";
import { questionTypeLabel } from "@/fixtures/study-demo";
import { useStudyStore } from "@/stores/study-store";

const sampleBreakdown = [
  { type: "mcq" as const, value: 85, score: "17/20" },
  { type: "multi_select" as const, value: 80, score: "8/10" },
  { type: "matching" as const, value: 90, score: "9/10" },
  { type: "true_false" as const, value: 80, score: "8/10" },
];

export function ResultsScreen({ resultId }: { resultId: string }) {
  const attempt = useStudyStore((state) => state.attempts[resultId]);
  const ensureAttempt = useStudyStore((state) => state.ensureAttempt);
  useEffect(() => {
    if (!attempt) void ensureAttempt(resultId);
  }, [attempt, ensureAttempt, resultId]);

  const isApprovedSample = resultId === "result-42";
  const score = attempt ? scoreAttempt(attempt) : undefined;
  const correct = isApprovedSample ? 42 : (score?.correct ?? 0);
  const total = isApprovedSample ? 50 : (score?.total ?? 0);
  const percentage = isApprovedSample ? 84 : (score?.percentage ?? 0);
  const incorrect = total - correct;
  const breakdown = isApprovedSample
    ? sampleBreakdown
    : (score?.breakdown.map((item) => ({
        type: item.type,
        value: item.percentage,
        score: `${item.correct}/${item.total}`,
      })) ?? []);

  return (
    <div>
      <PageHeading
        eyebrow={isApprovedSample ? "Sample result" : "Attempt result"}
        title="Nice work — you finished!"
        description="Your answer review turns mistakes into a focused next round."
        actions={<DemoBadge />}
      />
      <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <Card className="border-0 soft-shadow">
          <CardContent className="grid place-items-center p-7 text-center">
            <div
              className="relative grid size-44 place-items-center rounded-full"
              style={{
                background: `conic-gradient(#a3c4a1 0 ${percentage}%, #fbe5ee ${percentage}% 100%)`,
              }}
            >
              <div className="grid size-36 place-items-center rounded-full bg-card">
                <div>
                  <p className="text-4xl font-extrabold text-pink-ink">{percentage}%</p>
                  <p className="mt-1 text-sm font-bold text-muted-foreground">
                    {correct} / {total} correct
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-6 text-muted-foreground">
              {incorrect === 0
                ? "Every answer is correct. Retake to reinforce the same concepts in a new order."
                : "Review the missed concepts, then practice only those mistakes or begin a shuffled retake."}
            </p>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="flex items-center gap-3 p-5">
                <span className="grid size-11 place-items-center rounded-full bg-sage-soft text-success-ink">
                  <Check />
                </span>
                <div>
                  <p className="text-2xl font-extrabold">{correct}</p>
                  <p className="text-sm text-muted-foreground">Correct</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-5">
                <span className="grid size-11 place-items-center rounded-full bg-error-soft text-error-ink">
                  <X />
                </span>
                <div>
                  <p className="text-2xl font-extrabold">{incorrect}</p>
                  <p className="text-sm text-muted-foreground">Incorrect</p>
                </div>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>By question type</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {breakdown.map((item) => (
                <BreakdownRow
                  key={item.type}
                  type={item.type}
                  value={item.value}
                  score={item.score}
                />
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href={`/results/${resultId}/review`}>
            <Target /> Review every answer
          </Link>
        </Button>
        <Button variant="secondary" asChild disabled={incorrect === 0}>
          <Link href={`/quiz/mistakes-${resultId}`}>Practice {incorrect} mistakes</Link>
        </Button>
        <Button asChild>
          <Link href={`/quiz/retake-${resultId}`}>
            <RefreshCw /> Retake shuffled
          </Link>
        </Button>
      </div>
      <p className="mt-3 text-right text-xs text-muted-foreground">
        Retakes create a new immutable attempt; this result remains unchanged.
      </p>
    </div>
  );
}

function BreakdownRow({
  type,
  value,
  score,
}: {
  type: QuestionType;
  value: number;
  score: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-bold">{questionTypeLabel[type]}</span>
        <span className="text-muted-foreground">{score}</span>
      </div>
      <Progress value={value} className="h-2 [&_[data-slot=progress-indicator]]:bg-sage" />
    </div>
  );
}
