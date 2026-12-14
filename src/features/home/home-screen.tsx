"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  FileCheck2,
  HardDrive,
  Play,
  WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RouteScreenSkeleton, StatePanel } from "@/components/shared/page-primitives";
import { useStudyStore } from "@/stores/study-store";

const creationMethods = [
  {
    title: "Import a Reviewer",
    description:
      "Already have questions and answers? Import an existing reviewer or examination and turn it into an interactive study session.",
    action: "Import reviewer",
    href: "/import?workflow=existing-reviewer",
    icon: FileCheck2,
    featured: true,
  },
  {
    title: "Create with a Template",
    description:
      "Customize your reviewer, generate a personalized prompt, and prepare your questions using your preferred AI assistant.",
    action: "Create a prompt",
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
  const capabilities = useStudyStore((state) => state.capabilities);

  if (!initialized) return <RouteScreenSkeleton label="Loading Bless workspace" />;

  const activeAttempt = Object.values(attempts)
    .filter((attempt) => attempt.status === "in_progress")
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
  const totalQuestions = activeAttempt?.questions.length ?? 0;
  const answeredCount = activeAttempt ? Object.keys(activeAttempt.answers).length : 0;
  const progressPercent = totalQuestions ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const recentReviewers = reviewers.slice(0, 5);

  return (
    <div className="space-y-9">
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive"
        >
          {error}
        </div>
      ) : null}

      <section aria-labelledby="create-reviewer-heading">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1
              id="create-reviewer-heading"
              className="text-3xl font-extrabold tracking-tight sm:text-4xl"
            >
              Ready to study?
            </h1>
            <p className="mt-2 leading-7 text-muted-foreground">
              Import an existing reviewer or prepare a custom Bless prompt for your preferred AI
              assistant. Everything stays private on your device.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
            <Link
              href="/settings/offline"
              className="inline-flex min-h-10 items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-bold text-muted-foreground transition hover:border-primary hover:text-pink-ink"
            >
              <HardDrive className="size-3.5 text-success-ink" aria-hidden="true" />
              <span>
                {capabilities.offlinePractice === "ready" ? "Stored locally" : "Local workspace"}
              </span>
            </Link>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Link
                    href="/about"
                    aria-label="About Bless & Open Source"
                    className="inline-flex size-10 items-center justify-center rounded-full border bg-card text-muted-foreground transition hover:border-primary hover:text-pink-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink"
                  />
                }
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4.5 fill-current"
                  aria-hidden="true"
                >
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.42.36.79 1.07.79 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
              </TooltipTrigger>
              <TooltipContent>About Bless &amp; Open Source</TooltipContent>
            </Tooltip>
          </div>
        </header>

        <div className="grid gap-5 md:grid-cols-2">
          {creationMethods.map((method) => {
            const Icon = method.icon;
            return (
              <Link
                key={method.title}
                href={method.href}
                className={`group flex min-h-60 flex-col rounded-[22px] p-6 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink focus-visible:ring-offset-2 sm:p-7 ${
                  method.featured
                    ? "bg-primary text-primary-foreground soft-shadow hover:brightness-[0.98]"
                    : "border bg-card hover:border-primary hover:soft-shadow"
                }`}
              >
                <span
                  className={`grid size-12 place-items-center rounded-2xl ${
                    method.featured ? "bg-white/65 text-primary-foreground" : "bg-blush text-pink-ink"
                  }`}
                >
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-6 text-2xl font-extrabold">{method.title}</h2>
                <p
                  className={`mt-2.5 flex-1 text-sm leading-6 sm:text-[15px] ${
                    method.featured ? "text-primary-foreground/90" : "text-muted-foreground"
                  }`}
                >
                  {method.description}
                </p>
                <span
                  className={`mt-6 inline-flex items-center gap-2 text-sm font-bold ${
                    method.featured ? "text-primary-foreground" : "text-pink-ink"
                  }`}
                >
                  {method.action}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="continue-studying-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="continue-studying-heading" className="text-lg font-bold">
            Continue studying
          </h2>
          {activeAttempt ? (
            <span className="text-xs font-bold text-muted-foreground">In progress</span>
          ) : null}
        </div>
        {activeAttempt ? (
          <Card className="border-0 soft-shadow">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-xs font-extrabold uppercase tracking-wider text-pink-ink">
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
                  <BookOpenCheck aria-hidden="true" />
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
            description="Start from a saved reviewer in your library or create a new one above."
            action={
              <Button asChild variant="outline">
                <Link href="/library">Browse library</Link>
              </Button>
            }
          />
        )}
      </section>

      <section aria-labelledby="recent-reviewers-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-reviewers-heading" className="text-lg font-bold">
            Recent reviewers
          </h2>
          <Link href="/library" className="text-sm font-bold text-pink-ink hover:underline">
            Open library
          </Link>
        </div>
        {recentReviewers.length ? (
          <div className="grid grid-cols-1 gap-3">
            {recentReviewers.map((reviewer) => (
              <Link
                key={reviewer.id}
                href={`/reviewers/${reviewer.id}`}
                className="flex min-h-20 w-full min-w-0 items-center gap-3 rounded-2xl border bg-card p-4 transition hover:-translate-y-0.5 hover:soft-shadow sm:gap-4"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
                  <BookOpenCheck className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 break-words font-bold leading-snug">
                    {reviewer.title}
                  </span>
                  <span className="mt-1 block truncate text-sm text-muted-foreground">
                    {reviewer.questionCount} questions · {reviewer.updatedLabel}
                  </span>
                </span>
                {typeof reviewer.latestScore === "number" ? (
                  <span className="shrink-0 rounded-full bg-sage-soft px-3 py-1 text-sm font-extrabold text-success-ink">
                    {reviewer.latestScore}%
                  </span>
                ) : (
                  <span className="shrink-0 text-xs font-bold text-muted-foreground">
                    Not started
                  </span>
                )}
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            ))}
          </div>
        ) : (
          <StatePanel
            title="No reviewers yet"
            description="Import an existing reviewer or build a custom prompt to get started."
            action={
              <Button asChild>
                <Link href="/import?workflow=existing-reviewer">Import reviewer</Link>
              </Button>
            }
          />
        )}
      </section>
    </div>
  );
}
