import Link from "next/link";
import { BookOpenCheck, CheckCircle2, Pencil, Play, RefreshCw, Sparkles } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DemoBadge, PageHeading } from "@/components/study/shared";
import { demoQuestions, questionTypeLabel } from "@/fixtures/study-demo";

export function ReviewerScreen() {
  return (
    <div>
      <PageHeading
        eyebrow="Sample reviewer"
        title="Networking Midterm Review"
        description="50-question metadata with four fully playable fixture questions for interaction review."
        actions={<DemoBadge />}
      />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
        <div>
          <Card className="border-0 soft-shadow">
            <CardContent className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl bg-blush text-pink-ink">
                    <BookOpenCheck />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold">Ready to practice</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Networking Fundamentals · 50 questions
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" asChild>
                    <Link href="/reviewers/new">
                      <Sparkles /> New generation
                    </Link>
                  </Button>
                  <Button asChild>
                    <Link href="/quiz/networking-50">
                      <Play /> Start sample
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">Question preview</h2>
              <Badge variant="secondary">4 interaction fixtures</Badge>
            </div>
            <Accordion>
              {demoQuestions.map((question, index) => (
                <AccordionItem key={question.id} value={question.id}>
                  <AccordionTrigger>
                    <span className="flex items-center gap-3 text-left">
                      <span className="grid size-8 place-items-center rounded-lg bg-blush text-sm font-bold text-pink-ink">
                        {index + 1}
                      </span>
                      <span>
                        <span className="block line-clamp-1 font-bold">{question.prompt}</span>
                        <span className="text-xs font-semibold text-muted-foreground">
                          {questionTypeLabel[question.type]}
                        </span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="pl-11 text-sm leading-6 text-muted-foreground">
                      {question.explanation}
                    </p>
                    <Button variant="ghost" size="sm" className="ml-9 mt-2" disabled>
                      <Pencil /> Editing is visual-only in phase 01
                    </Button>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Latest attempt</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-sage-soft text-success-ink">
                  <CheckCircle2 />
                </span>
                <div>
                  <p className="text-2xl font-extrabold">84%</p>
                  <p className="text-sm text-muted-foreground">42 of 50 · 18m 42s</p>
                </div>
              </div>
              <Button variant="outline" className="mt-5 w-full" asChild>
                <Link href="/results/result-42">
                  <RefreshCw /> View result
                </Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Question mix</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {[
                "Multiple choice · 20",
                "Enumeration · 10",
                "Matching · 10",
                "True or false · 10",
              ].map((item) => (
                <div key={item} className="rounded-xl bg-muted px-3 py-2 font-semibold">
                  {item}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
