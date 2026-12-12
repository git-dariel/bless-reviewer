"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DemoBadge, PageHeading, StatePanel } from "@/components/study/shared";
import { scoreAttempt } from "@/domain/quiz-engine";
import { useStudyStore } from "@/stores/study-store";

export function HistoryScreen() {
  const [query, setQuery] = useState("");
  const attempts = useStudyStore((state) => state.attempts);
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
          title: attempt.reviewerTitle,
          dateLabel: new Date(attempt.completedAt ?? attempt.createdAt).toLocaleString(),
          duration: "Saved locally",
          score: scoreAttempt(attempt).percentage,
        })),
    [attempts, query],
  );
  return (
    <div>
      <PageHeading
        eyebrow="Past practice"
        title="History"
        description="Revisit locally saved results without changing their original snapshots."
        actions={<DemoBadge />}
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
            <Link
              href={`/results/${attempt.id}`}
              key={attempt.id}
              className="flex min-h-20 items-center gap-4 rounded-2xl border bg-card p-4 hover:soft-shadow"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
                <Clock3 />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{attempt.title}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {attempt.dateLabel} · {attempt.duration}
                </span>
              </span>
              <span className="rounded-full bg-sage-soft px-3 py-1 text-sm font-extrabold text-success-ink">
                {attempt.score}%
              </span>
              <ArrowRight className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      ) : (
        <StatePanel
          title="No saved attempts found"
          description="Finish a quiz or clear the search to see local results."
        />
      )}
    </div>
  );
}
