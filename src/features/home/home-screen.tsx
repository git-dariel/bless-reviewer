import Link from "next/link";
import { ArrowRight, BookOpenCheck, CheckCircle2, CloudOff, FilePlus2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DemoBadge } from "@/components/study/shared";
import { demoReviewers } from "@/fixtures/study-demo";

export function HomeScreen() {
  return (
    <div>
      <div className="mb-7 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-pink-ink">Good afternoon</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">
            Ready for a gentle study session?
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Turn class materials into focused practice and learn from every answer.
          </p>
        </div>
        <DemoBadge />
      </div>
      <section className="relative mb-7 overflow-hidden rounded-[24px] bg-primary p-6 text-primary-foreground soft-shadow sm:p-8">
        <div className="absolute -right-8 -top-10 size-40 rounded-full bg-white/25" />
        <div className="absolute bottom-[-60px] right-24 size-36 rounded-full bg-blush/50" />
        <div className="relative max-w-xl">
          <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-white/55">
            <FilePlus2 />
          </span>
          <h2 className="text-2xl font-extrabold sm:text-3xl">Make a reviewer from your notes</h2>
          <p className="mt-3 leading-6 text-primary-foreground/90">
            Add PDFs, images, DOCX, or text files. This UI preview uses sample files and does not
            extract or upload anything.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-6 min-h-11 bg-[#612b44] px-5 text-white hover:bg-[#713651]"
          >
            <Link href="/import">
              Import study materials <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Continue studying</h2>
            <span className="text-xs font-bold text-muted-foreground">Sample attempt</span>
          </div>
          <Card className="border-0 soft-shadow">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-pink-ink">
                    Networking Midterm Review
                  </p>
                  <h3 className="mt-2 text-xl font-bold">Question 26 of 50</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your committed answers are preserved in this demo.
                  </p>
                </div>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage-soft text-success-ink">
                  <BookOpenCheck />
                </span>
              </div>
              <Progress
                value={50}
                className="mt-5 h-2.5 [&_[data-slot=progress-indicator]]:bg-sage"
              />
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="font-bold">50% complete</span>
                <Button asChild>
                  <Link href="/quiz/networking-50">
                    <Play /> Resume
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Offline status</h2>
            <Link
              href="/settings/offline"
              className="text-sm font-bold text-pink-ink hover:underline"
            >
              View details
            </Link>
          </div>
          <Card className="h-[calc(100%-2rem)] border-0 soft-shadow">
            <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6">
              <div className="flex gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blush text-pink-ink">
                  <CloudOff />
                </span>
                <div>
                  <h3 className="font-bold">Practice works in this preview</h3>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    PWA caching, OCR, and offline generation are not implemented yet. Study records
                    are stored locally in IndexedDB.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2 rounded-xl bg-muted p-3 text-xs font-semibold text-muted-foreground">
                <CheckCircle2 className="size-4 text-success-ink" /> Truthful phase-01 capability
                status
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Recent reviewers</h2>
          <Link href="/library" className="text-sm font-bold text-pink-ink hover:underline">
            See library
          </Link>
        </div>
        <div className="grid gap-3">
          {demoReviewers.map((reviewer) => (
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
              {reviewer.latestScore ? (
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
      </section>
    </div>
  );
}
