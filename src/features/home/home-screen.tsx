"use client";

import Link from "next/link";
import { ArrowRight, BookOpenCheck, FileCheck2, FileText, Play, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RouteScreenSkeleton, StatePanel } from "@/components/shared/page-primitives";
import { useStudyStore } from "@/stores/study-store";

const creationMethods = [
  {
    title: "Import a reviewer",
    description:
      "Already have an examination or reviewer with questions and answers? Upload it directly.",
    action: "Choose reviewer",
    href: "/import?workflow=existing-reviewer",
    icon: FileCheck2,
    featured: true,
  },
  {
    title: "Create from study materials",
    description:
      "Turn lecture modules, notes, and learning materials into source-supported practice questions with the built-in reviewer engine.",
    action: "Choose materials",
    href: "/import?workflow=study-materials",
    icon: FileText,
    featured: false,
  },
  {
    title: "Create with a template",
    description:
      "Build a personalized prompt and use your preferred external assistant to prepare a compatible reviewer.",
    action: "Build a prompt",
    href: "/reviewers/prompt-builder",
    icon: WandSparkles,
    featured: false,
  },
] as const;

export function HomeScreen() {
  const initialized = useStudyStore((state) => state.initialized);
  const error = useStudyStore((state) => state.error);
  const reviewers = useStudyStore((state) => state.reviewers);
  const attempts = useStudyStore((state) => state.attempts);
  if (!initialized) return <RouteScreenSkeleton label="Loading study workspace" />;

  const activeAttempt = Object.values(attempts)
    .filter((attempt) => attempt.status === "in_progress")
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
  const totalQuestions = activeAttempt?.questions.length ?? 0;
  const answeredCount = activeAttempt ? Object.keys(activeAttempt.answers).length : 0;
  const progressPercent = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const recentReviewers = reviewers.slice(0, 5);

  return (
    <div>
      {error ? (
        <div className="mb-6 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive">
          {error}
        </div>
      ) : null}
      <section className="mb-8" aria-labelledby="create-reviewer-heading">
        <header className="mb-6 max-w-2xl">
          <h1 id="create-reviewer-heading" className="text-3xl font-extrabold sm:text-4xl">
            Create a reviewer
          </h1>
          <p className="mt-3 leading-7 text-muted-foreground">
            Choose the path that matches what you already have. Existing questions are preserved
            instead of being reconstructed.
          </p>
        </header>
        <div className="grid gap-4 lg:grid-cols-3">
          {creationMethods.map((method) => {
            const Icon = method.icon;
            return (
              <Link
                key={method.title}
                href={method.href}
                className={`group flex min-h-60 flex-col rounded-[22px] p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink focus-visible:ring-offset-2 ${method.featured ? "bg-primary text-primary-foreground soft-shadow" : "border bg-card transition hover:border-primary hover:soft-shadow"}`}
              >
                <span
                  className={`grid size-12 place-items-center rounded-2xl ${method.featured ? "bg-white/60" : "bg-blush text-pink-ink"}`}
                >
                  <Icon />
                </span>
                <h3 className="mt-6 text-xl font-extrabold">{method.title}</h3>
                <p
                  className={`mt-2 flex-1 text-sm leading-6 ${method.featured ? "text-primary-foreground/90" : "text-muted-foreground"}`}
                >
                  {method.description}
                </p>
                <span
                  className={`mt-5 flex items-center gap-2 font-bold ${method.featured ? "" : "text-pink-ink"}`}
                >
                  {method.action}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Continue studying</h2>
          {activeAttempt ? (
            <span className="text-xs font-bold text-muted-foreground">In progress</span>
          ) : null}
        </div>
        {activeAttempt ? (
          <Card className="border-0 soft-shadow">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-pink-ink">
                    {activeAttempt.reviewerTitle}
                  </p>
                  <h3 className="mt-2 text-xl font-bold">
                    Question {Math.min(activeAttempt.cursor + 1, totalQuestions)} of{" "}
                    {totalQuestions}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {answeredCount} of {totalQuestions} answered · saved locally
                  </p>
                </div>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage-soft text-success-ink">
                  <BookOpenCheck />
                </span>
              </div>
              <Progress
                value={progressPercent}
                className="mt-5 h-2.5 [&_[data-slot=progress-indicator]]:bg-sage"
              />
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="font-bold">{progressPercent}% complete</span>
                <Button asChild>
                  <Link href={`/quiz/${activeAttempt.reviewerId}`}>
                    <Play />
                    Resume
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <StatePanel
            title="No active quiz attempt"
            description="Start from a saved reviewer or choose one of the creation methods above."
            action={
              <Button asChild variant="outline">
                <Link href="/library">Browse library</Link>
              </Button>
            }
          />
        )}
      </section>
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent reviewers</h2>
          <Link href="/library" className="text-sm font-bold text-pink-ink hover:underline">
            See library
          </Link>
        </div>
        {recentReviewers.length ? (
          <div className="grid gap-3">
            {recentReviewers.map((reviewer) => (
              <Link
                key={reviewer.id}
                href={`/reviewers/${reviewer.id}`}
                className="flex min-h-20 items-center gap-4 rounded-2xl border bg-card p-4 transition hover:-translate-y-0.5 hover:soft-shadow"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
                  <BookOpenCheck className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{reviewer.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {reviewer.questionCount} questions · {reviewer.updatedLabel}
                  </span>
                </span>
                {typeof reviewer.latestScore === "number" ? (
                  <span className="rounded-full bg-sage-soft px-3 py-1 text-sm font-extrabold text-success-ink">
                    {reviewer.latestScore}%
                  </span>
                ) : (
                  <span className="text-xs font-bold text-muted-foreground">Not started</span>
                )}
                <ArrowRight className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        ) : (
          <StatePanel
            title="No reviewers yet"
            description="Choose a creation method above to prepare your first reviewer."
            action={
              <Button asChild>
                <Link href="/import?workflow=existing-reviewer">Import a reviewer</Link>
              </Button>
            }
          />
        )}
      </section>
    </div>
  );
}
