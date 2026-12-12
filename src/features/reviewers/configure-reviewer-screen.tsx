"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookCheck,
  Check,
  Cloud,
  Laptop,
  ListChecks,
  Network,
  Sparkles,
  ToggleLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { DemoBadge, PageHeading } from "@/components/study/shared";
import { reviewerConfigSchema } from "@/domain/schemas";
import type { Difficulty, GenerationMode, QuestionType, ReviewerConfig } from "@/domain/study";
import { cn } from "@/lib/utils";
import { useStudyStore } from "@/stores/study-store";

const presets = [10, 20, 30, 50, 100];
const types: Array<{ id: QuestionType; label: string; icon: typeof ListChecks }> = [
  { id: "mcq", label: "Multiple choice", icon: ListChecks },
  { id: "multi_select", label: "Enumeration", icon: Check },
  { id: "matching", label: "Matching", icon: Network },
  { id: "true_false", label: "True or false", icon: ToggleLeft },
];

export function ConfigureReviewerScreen() {
  const router = useRouter();
  const savedConfig = useStudyStore((state) => state.config);
  const saveConfig = useStudyStore((state) => state.saveConfig);
  const [count, setCount] = useState(savedConfig.questionCount);
  const [custom, setCustom] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(savedConfig.questionTypes);
  const [difficulty, setDifficulty] = useState<Difficulty>(savedConfig.difficulty);
  const [mode, setMode] = useState<GenerationMode>(savedConfig.mode);
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const draft: ReviewerConfig = {
    questionCount: count,
    questionTypes: selectedTypes,
    difficulty,
    mode,
    onlineConsent: mode !== "online",
  };
  const validation = reviewerConfigSchema.safeParse({ ...draft, onlineConsent: true });
  const countError = count < 1 || count > 100 ? "Enter a whole number from 1 to 100" : undefined;
  const typeError = selectedTypes.length === 0 ? "Select at least one question type" : undefined;

  function toggleType(id: QuestionType) {
    setSubmitted(true);
    setSelectedTypes((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function setCustomCount(value: string) {
    setSubmitted(true);
    setCustom(value);
    const parsed = Number(value);
    setCount(Number.isInteger(parsed) ? parsed : 0);
  }

  async function requestGeneration() {
    setSubmitted(true);
    if (!validation.success) return;
    if (mode === "online") {
      setConsent(true);
      return;
    }
    await saveConfig(draft);
    router.push("/reviewers/generating");
  }

  async function grantConsent() {
    const consented = reviewerConfigSchema.parse({ ...draft, onlineConsent: true });
    await saveConfig(consented);
    setConsent(false);
    router.push("/reviewers/generating");
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading
        eyebrow="Step 3 of 3"
        title="Shape your reviewer"
        description="Choose the sample quiz mix. The frontend validates this configuration before a replaceable adapter receives it."
        actions={<DemoBadge />}
      />
      <div className="space-y-6">
        <Card className="border-0 soft-shadow">
          <CardHeader>
            <CardTitle>How many questions?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {presets.map((preset) => (
                <Button
                  key={preset}
                  variant={count === preset && !custom ? "default" : "outline"}
                  className={cn(
                    "min-h-12",
                    count === preset && !custom && "ring-2 ring-pink-ink/25",
                  )}
                  onClick={() => {
                    setCount(preset);
                    setCustom("");
                  }}
                >
                  {preset}
                </Button>
              ))}
              <Input
                value={custom}
                onChange={(event) => setCustomCount(event.target.value)}
                inputMode="numeric"
                placeholder="Custom"
                aria-label="Custom question count"
                aria-invalid={Boolean(submitted && countError)}
                aria-describedby={submitted && countError ? "count-error" : undefined}
                className="h-12"
              />
            </div>
            {submitted && countError ? (
              <p id="count-error" role="alert" className="mt-3 text-sm font-bold text-error-ink">
                {countError}
              </p>
            ) : null}
            <p className="mt-4 rounded-xl bg-blush p-3 text-sm text-pink-ink">
              <strong>Source estimate:</strong> about 40–60 grounded questions. The final count may
              be lower; the adapter will never pad the requested count with invented items.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Question types</CardTitle>
          </CardHeader>
          <CardContent>
            <button
              type="button"
              onClick={() => setSelectedTypes(types.map((type) => type.id))}
              className="mb-3 min-h-11 text-sm font-bold text-pink-ink hover:underline"
            >
              Select mixed (recommended)
            </button>
            <div className="grid gap-3 sm:grid-cols-2" aria-describedby="type-error">
              {types.map((type) => {
                const Icon = type.icon;
                const active = selectedTypes.includes(type.id);
                return (
                  <button
                    type="button"
                    key={type.id}
                    aria-pressed={active}
                    onClick={() => toggleType(type.id)}
                    className={cn(
                      "flex min-h-20 items-center gap-3 rounded-2xl border p-4 text-left transition",
                      active
                        ? "border-sage bg-sage-soft text-success-ink ring-1 ring-sage"
                        : "bg-card hover:bg-muted",
                    )}
                  >
                    <span className="grid size-10 place-items-center rounded-xl bg-white">
                      <Icon className="size-5" />
                    </span>
                    <span className="font-bold">{type.label}</span>
                    {active ? <Check className="ml-auto size-5" /> : null}
                  </button>
                );
              })}
            </div>
            {submitted && typeError ? (
              <p id="type-error" role="alert" className="mt-3 text-sm font-bold text-error-ink">
                {typeError}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Difficulty</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={difficulty}
                onValueChange={(value) => setDifficulty(value as Difficulty)}
                className="space-y-2"
              >
                {(["mixed", "easy", "medium", "hard"] as Difficulty[]).map((item) => (
                  <Label
                    key={item}
                    className="flex min-h-11 items-center gap-3 rounded-xl border px-3 capitalize"
                  >
                    <RadioGroupItem value={item} />
                    {item}
                  </Label>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Generation mode</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={mode}
                onValueChange={(value) => setMode(value as GenerationMode)}
                className="space-y-2"
              >
                <Label className="flex min-h-16 items-center gap-3 rounded-xl border px-3">
                  <RadioGroupItem value="smart" />
                  <Laptop className="size-5 text-pink-ink" />
                  <span>
                    <span className="block font-bold">Smart mode</span>
                    <span className="text-xs text-muted-foreground">
                      Uses the mock adapter now; local readiness is evaluated later
                    </span>
                  </span>
                </Label>
                <Label className="flex min-h-16 items-center gap-3 rounded-xl border px-3">
                  <RadioGroupItem value="online" />
                  <Cloud className="size-5 text-pink-ink" />
                  <span>
                    <span className="block font-bold">Online preview</span>
                    <span className="text-xs text-muted-foreground">
                      Requires explicit consent for this job; no data is sent
                    </span>
                  </span>
                </Label>
              </RadioGroup>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href="/modules/networking-fundamentals">Back</Link>
        </Button>
        <Button size="lg" disabled={!validation.success} onClick={() => void requestGeneration()}>
          <Sparkles /> Generate sample reviewer
        </Button>
      </div>

      <Dialog open={consent} onOpenChange={setConsent}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Consent for this online preview job</DialogTitle>
            <DialogDescription>
              A future adapter would send bounded extracted excerpts to a named provider. Provider,
              exact data scope, retention, and cost controls must be shown again when that adapter
              exists.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl bg-muted p-4 text-sm">
            <p className="font-bold">Nothing will be transmitted in Phase 02.</p>
            <p className="mt-1 text-muted-foreground">
              Consent is stored only on this local mock job and is never a silent global fallback.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConsent(false)}>
              Cancel
            </Button>
            <Button onClick={() => void grantConsent()}>
              <BookCheck /> I consent for this mock job
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
