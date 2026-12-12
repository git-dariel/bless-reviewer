import Link from "next/link";
import { Check, RefreshCw, Target, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DemoBadge, PageHeading } from "@/components/study/shared";

const breakdown = [
  { label: "Multiple choice", value: 85, score: "17/20" },
  { label: "Enumeration", value: 80, score: "8/10" },
  { label: "Matching", value: 90, score: "9/10" },
  { label: "True or false", value: 80, score: "8/10" },
];
export function ResultsScreen() {
  return (
    <div>
      <PageHeading
        eyebrow="Sample result"
        title="Nice work — you finished!"
        description="Your answer review turns mistakes into a focused next round."
        actions={<DemoBadge />}
      />
      <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <Card className="border-0 soft-shadow">
          <CardContent className="grid place-items-center p-7 text-center">
            <div
              className="relative grid size-44 place-items-center rounded-full"
              style={{ background: "conic-gradient(#a3c4a1 0 84%, #fbe5ee 84% 100%)" }}
            >
              <div className="grid size-36 place-items-center rounded-full bg-card">
                <div>
                  <p className="text-4xl font-extrabold text-pink-ink">84%</p>
                  <p className="mt-1 text-sm font-bold text-muted-foreground">42 / 50 correct</p>
                </div>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-6 text-muted-foreground">
              Strong work on matching. Review network services and enumeration details before your
              next attempt.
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
                  <p className="text-2xl font-extrabold">42</p>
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
                  <p className="text-2xl font-extrabold">8</p>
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
                <div key={item.label}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-bold">{item.label}</span>
                    <span className="text-muted-foreground">{item.score}</span>
                  </div>
                  <Progress
                    value={item.value}
                    className="h-2 [&_[data-slot=progress-indicator]]:bg-sage"
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href="/results/result-42/review">
            <Target /> Review every answer
          </Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/quiz/mistakes-retake">Practice 8 mistakes</Link>
        </Button>
        <Button asChild>
          <Link href="/quiz/networking-retake">
            <RefreshCw /> Retake shuffled
          </Link>
        </Button>
      </div>
      <p className="mt-3 text-right text-xs text-muted-foreground">
        Retake links create a new sample ordering; the 84% result stays unchanged.
      </p>
    </div>
  );
}
