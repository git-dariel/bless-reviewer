"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DemoBadge, PageHeading, StatePanel } from "@/components/study/shared";
import { demoAttempts } from "@/fixtures/study-demo";

export function HistoryScreen() {
  const [query, setQuery] = useState("");
  const items = useMemo(
    () => demoAttempts.filter((item) => item.title.toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  return (
    <div>
      <PageHeading
        eyebrow="Past practice"
        title="History"
        description="Revisit sample results without changing the original attempt."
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
          title="No sample attempts found"
          description="Clear the search to return to the seeded history."
        />
      )}
    </div>
  );
}
