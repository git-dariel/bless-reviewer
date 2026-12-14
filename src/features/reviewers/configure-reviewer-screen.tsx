"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ListChecks, Network, Sparkles, ToggleLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { PageHeading } from "@/components/shared/page-primitives";
import { reviewerConfigSchema } from "@/domain/schemas";
import type { Difficulty, QuestionType, ReviewerConfig } from "@/domain/study";
import { analyzeContent, estimateCapacity, type EducationalFact } from "@/engines/reviewer";
import { cn } from "@/lib/utils";
import { documentRepository } from "@/services/local";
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
  const searchModuleId = useSearchParams().get("moduleId");
  const activeModuleId = useStudyStore((state) => state.activeModuleId);
  const firstModuleId = useStudyStore((state) => state.modules[0]?.id);
  const moduleId = searchModuleId ?? activeModuleId ?? firstModuleId ?? null;
  const savedConfig = useStudyStore((state) => state.config);
  const saveConfig = useStudyStore((state) => state.saveConfig);
  const [count, setCount] = useState(savedConfig.questionCount);
  const [custom, setCustom] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(savedConfig.questionTypes);
  const [difficulty, setDifficulty] = useState<Difficulty>(savedConfig.difficulty);
  const [submitted, setSubmitted] = useState(false);
  const [facts, setFacts] = useState<EducationalFact[] | null>(null);

  useEffect(() => {
    if (!moduleId) return;
    let active = true;
    void documentRepository.listByModule(moduleId).then(async (documents) => {
      const completed = documents.filter((document) => document.extractionStatus === "completed");
      const chunks = (
        await Promise.all(completed.map((document) => documentRepository.listChunks(document.id)))
      )
        .flat()
        .filter((chunk) => chunk.text.trim().length >= 20);
      const analyzed = completed.flatMap((document) =>
        analyzeContent({
          documentId: document.id,
          documentName: document.name,
          text: chunks
            .filter((chunk) => chunk.documentId === document.id)
            .map((chunk) => chunk.text)
            .join("\n"),
          chunks: chunks
            .filter((chunk) => chunk.documentId === document.id)
            .map((chunk) => ({ id: chunk.id, text: chunk.text, location: chunk.pageOrSection })),
        }),
      );
      if (active) setFacts(analyzed);
    });
    return () => {
      active = false;
    };
  }, [moduleId]);

  const draft: ReviewerConfig = { questionCount: count, questionTypes: selectedTypes, difficulty };
  const capacity = facts ? estimateCapacity(facts, selectedTypes) : undefined;
  const countError =
    capacity === undefined
      ? undefined
      : capacity === 0
        ? "The selected types are not supported by reliable source relationships in this material."
        : count < 1 || count > capacity
          ? `The current selection supports up to ${capacity} questions. Choose a value between 1 and ${capacity}.`
          : undefined;
  const typeError = selectedTypes.length ? undefined : "Select at least one question type.";
  const canGenerate = Boolean(
    moduleId &&
    reviewerConfigSchema.safeParse(draft).success &&
    capacity &&
    !countError &&
    !typeError,
  );
  function toggleType(id: QuestionType) {
    setSubmitted(true);
    setSelectedTypes((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }
  function setCustomCount(value: string) {
    setSubmitted(true);
    setCustom(value);
    setCount(/^\d+$/.test(value.trim()) ? Number(value) : 0);
  }
  async function requestGeneration() {
    setSubmitted(true);
    if (!canGenerate || !moduleId) return;
    await saveConfig(draft, moduleId);
    router.push("/reviewers/generating");
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading
        eyebrow="Step 3 of 3"
        title="Shape your reviewer"
        description="Choose a quiz mix for deterministic local construction. Your source and reviewer stay on this device."
      />
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>How many questions?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {presets.map((preset) => (
                <Button
                  key={preset}
                  variant={count === preset && !custom ? "default" : "outline"}
                  disabled={capacity === undefined || !capacity || preset > capacity}
                  className="min-h-12"
                  onClick={() => {
                    setSubmitted(true);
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
                disabled={!capacity}
                inputMode="numeric"
                placeholder="Custom"
                aria-label="Custom question count"
                className="h-12"
              />
            </div>
            {submitted && countError ? (
              <p role="alert" className="mt-3 text-sm font-bold text-error-ink">
                {countError}
              </p>
            ) : null}
            <p className="mt-4 rounded-xl bg-blush p-3 text-sm text-pink-ink">
              <strong>Source capacity:</strong>{" "}
              {capacity === undefined
                ? "analyzing processed material…"
                : capacity
                  ? `up to ${capacity} reliable questions for the current type selection.`
                  : "no reliable questions for this selection. Clear term-definition relationships improve capacity."}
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
              Select mixed
            </button>
            <div className="grid gap-3 sm:grid-cols-2">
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
                      "flex min-h-20 items-center gap-3 rounded-2xl border p-4 text-left",
                      active ? "border-sage bg-sage-soft text-success-ink" : "bg-card",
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
              <p role="alert" className="mt-3 text-sm font-bold text-error-ink">
                {typeError}
              </p>
            ) : null}
          </CardContent>
        </Card>
        <div className="grid gap-6 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Difficulty</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={difficulty}
                onValueChange={(value) => setDifficulty(value as Difficulty)}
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
              <CardTitle>Need more question styles?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Identification, essay, and scenario-based reviewers can be prepared with the
                standardized template workflow and reviewed before saving.
              </p>
              <Button variant="outline" asChild>
                <Link href="/reviewers/prompt-builder">Open Reviewer Prompt Builder</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href={moduleId ? `/modules/${moduleId}` : "/library"}>Back</Link>
        </Button>
        <Button size="lg" disabled={!canGenerate} onClick={() => void requestGeneration()}>
          <Sparkles />
          Prepare reviewer locally
        </Button>
      </div>
    </div>
  );
}
