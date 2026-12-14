"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  HelpCircle,
  MessageSquareText,
  Settings2,
  Sparkles,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageHeading } from "@/components/shared/page-primitives";
import {
  buildExternalPrompt,
  buildTemplateGuide,
  buildTextPdf,
  type PromptConfiguration,
} from "@/engines/reviewer/templates/template-builder";
import type { StandardQuestionType } from "@/engines/reviewer/templates/format-specification";
import { PromptBuilderOnboardingModal } from "./prompt-builder-onboarding-modal";
import { cn } from "@/lib/utils";

const ONBOARDING_STORAGE_KEY = "bless:prompt-builder-onboarding-seen";
const COUNT_PRESETS = [10, 20, 30, 50, 100] as const;
const MAX_CUSTOM_COUNT = 200;

const typeOptions: Array<{ id: StandardQuestionType; label: string }> = [
  { id: "MULTIPLE_CHOICE", label: "Multiple choice" },
  { id: "TRUE_FALSE", label: "True or false" },
  { id: "MULTIPLE_SELECT", label: "Multiple select" },
  { id: "ENUMERATION", label: "Enumeration" },
  { id: "MATCHING", label: "Matching type" },
  { id: "IDENTIFICATION", label: "Identification" },
  { id: "SHORT_ANSWER", label: "Short answer" },
  { id: "ESSAY", label: "Essay" },
];

const difficulties: Array<{ value: PromptConfiguration["difficulty"]; label: string }> = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
  { value: "MIXED", label: "Mixed" },
];

const languages: PromptConfiguration["language"][] = [
  "English",
  "Filipino",
  "Taglish",
  "Same language as the learning materials",
];

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function distributeEvenly(
  types: StandardQuestionType[],
  total: number,
): Partial<Record<StandardQuestionType, number>> {
  if (!types.length) return {};
  const base = Math.floor(total / types.length);
  let remainder = total % types.length;
  const result: Partial<Record<StandardQuestionType, number>> = {};
  for (const type of types) {
    result[type] = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
  }
  return result;
}

export function ReviewerPromptBuilderScreen() {
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const [touchedCustomCount, setTouchedCustomCount] = useState(false);
  const [attemptedCopy, setAttemptedCopy] = useState(false);

  const [countMode, setCountMode] = useState<string>("30");
  const [customCountInput, setCustomCountInput] = useState("40");

  const [types, setTypes] = useState<StandardQuestionType[]>(["MULTIPLE_CHOICE", "TRUE_FALSE"]);
  const [distributionMode, setDistributionMode] = useState<"auto" | "custom">("auto");
  const [customDistribution, setCustomDistribution] = useState<
    Partial<Record<StandardQuestionType, number>>
  >({ MULTIPLE_CHOICE: 15, TRUE_FALSE: 15 });

  const [difficulty, setDifficulty] = useState<PromptConfiguration["difficulty"]>("MIXED");
  const [language, setLanguage] = useState<PromptConfiguration["language"]>("English");
  const [scenarioBased, setScenarioBased] = useState(false);
  const [explanations, setExplanations] = useState(true);
  const [sourceReferences, setSourceReferences] = useState(true);
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(ONBOARDING_STORAGE_KEY)) {
        queueMicrotask(() => setOnboardingOpen(true));
      }
    } catch {
      // Ignore storage access errors in private browsing contexts.
    }
  }, []);

  function markOnboardingSeen() {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access errors.
    }
  }

  const parsedCustomCount = Number(customCountInput);
  const customCountValid =
    countMode !== "custom" ||
    (Number.isInteger(parsedCustomCount) &&
      parsedCustomCount >= 1 &&
      parsedCustomCount <= MAX_CUSTOM_COUNT);
  const effectiveCount =
    countMode === "custom" ? (customCountValid ? parsedCustomCount : 0) : Number(countMode);

  const allocatedCount = useMemo(
    () => types.reduce((sum, type) => sum + (customDistribution[type] ?? 0), 0),
    [types, customDistribution],
  );
  const remainingCount = effectiveCount - allocatedCount;
  const distributionValid =
    distributionMode === "auto" || (effectiveCount > 0 && remainingCount === 0);

  const showCustomCountError = (touchedCustomCount || attemptedCopy) && !customCountValid;

  const ready = Boolean(types.length > 0 && customCountValid && distributionValid);

  const readinessLabel = !types.length
    ? "Select types"
    : !customCountValid
      ? "Check count"
      : !distributionValid
        ? `${Math.abs(remainingCount)} ${remainingCount > 0 ? "left" : "over"}`
        : "Ready";

  const config = useMemo<PromptConfiguration>(
    () => ({
      types,
      count: effectiveCount || 30,
      distribution: distributionMode === "custom" ? customDistribution : undefined,
      difficulty,
      language,
      scenarioBased,
      explanations,
      sourceReferences,
      additionalInstructions,
    }),
    [
      types,
      effectiveCount,
      distributionMode,
      customDistribution,
      difficulty,
      language,
      scenarioBased,
      explanations,
      sourceReferences,
      additionalInstructions,
    ],
  );

  const prompt = useMemo(() => buildExternalPrompt(config), [config]);
  const guide = useMemo(() => buildTemplateGuide(config), [config]);

  function handleCountModeChange(nextMode: string) {
    setCountMode(nextMode);
    setCopied(false);
    const nextTotal = nextMode === "custom" ? parsedCustomCount || 30 : Number(nextMode);
    if (distributionMode === "custom" && nextTotal > 0) {
      setCustomDistribution(distributeEvenly(types, nextTotal));
    }
  }

  function toggleType(id: StandardQuestionType) {
    setCopied(false);
    setTypes((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      if (distributionMode === "custom" && effectiveCount > 0) {
        setCustomDistribution(distributeEvenly(next, effectiveCount));
      }
      return next;
    });
  }

  function selectAllTypes() {
    const all = typeOptions.map((option) => option.id);
    setTypes(all);
    setCopied(false);
    if (distributionMode === "custom" && effectiveCount > 0) {
      setCustomDistribution(distributeEvenly(all, effectiveCount));
    }
  }

  function clearAllTypes() {
    setTypes([]);
    setCustomDistribution({});
    setCopied(false);
  }

  function switchDistributionMode(mode: "auto" | "custom") {
    setDistributionMode(mode);
    setCopied(false);
    if (mode === "custom" && effectiveCount > 0) {
      setCustomDistribution(distributeEvenly(types, effectiveCount));
    }
  }

  async function copyPrompt() {
    setAttemptedCopy(true);
    if (!ready) return;
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeading
        title="Reviewer Prompt Builder"
        actions={
          <Button variant="outline" onClick={() => setOnboardingOpen(true)}>
            <HelpCircle className="size-4" />
            How it works
          </Button>
        }
      />

      <PromptBuilderOnboardingModal
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
        onComplete={markOnboardingSeen}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(370px,0.84fr)]">
        <div className="space-y-5">
          {/* Question Plan */}
          <section
            aria-labelledby="question-plan"
            className="rounded-[22px] border bg-card p-5 sm:p-6"
          >
            <SectionHeading
              icon={Settings2}
              title="Question plan"
              description="Choose how many questions to create, which types to include, and how they are distributed."
            />

            {/* Question Count Presets */}
            <fieldset className="mt-5">
              <legend className="text-sm font-bold">Question count</legend>
              <RadioGroup
                value={countMode}
                onValueChange={handleCountModeChange}
                className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6"
              >
                {COUNT_PRESETS.map((preset) => {
                  const value = String(preset);
                  const active = countMode === value;
                  return (
                    <Label
                      key={value}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-bold transition",
                        active
                          ? "border-primary bg-blush text-pink-ink ring-1 ring-primary/35"
                          : "bg-background hover:bg-muted",
                      )}
                    >
                      <RadioGroupItem value={value} className="sr-only" />
                      {preset}
                    </Label>
                  );
                })}
                <Label
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-bold transition",
                    countMode === "custom"
                      ? "border-primary bg-blush text-pink-ink ring-1 ring-primary/35"
                      : "bg-background hover:bg-muted",
                  )}
                >
                  <RadioGroupItem value="custom" className="sr-only" />
                  Custom
                </Label>
              </RadioGroup>

              {countMode === "custom" ? (
                <div className="mt-3 max-w-xs">
                  <Label htmlFor="custom-question-count" className="text-xs font-bold text-muted-foreground">
                    Custom count (1–{MAX_CUSTOM_COUNT})
                  </Label>
                  <Input
                    id="custom-question-count"
                    type="number"
                    min={1}
                    max={MAX_CUSTOM_COUNT}
                    className="mt-1.5 h-11"
                    value={customCountInput}
                    onBlur={() => setTouchedCustomCount(true)}
                    onChange={(event) => {
                      setCustomCountInput(event.target.value);
                      setCopied(false);
                    }}
                    aria-invalid={showCustomCountError}
                  />
                  {showCustomCountError ? (
                    <p role="alert" className="mt-1.5 text-xs font-bold text-error-ink">
                      Enter a whole number between 1 and {MAX_CUSTOM_COUNT}.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </fieldset>

            {/* Question Types */}
            <fieldset className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <legend className="text-sm font-bold">Question types</legend>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="min-h-9 text-xs font-bold text-pink-ink hover:underline"
                    onClick={selectAllTypes}
                  >
                    Select all
                  </button>
                  <span className="text-border" aria-hidden="true">
                    |
                  </span>
                  <button
                    type="button"
                    className="min-h-9 text-xs font-bold text-muted-foreground hover:text-foreground hover:underline"
                    onClick={clearAllTypes}
                  >
                    Clear all
                  </button>
                </div>
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {typeOptions.map((option) => {
                  const selected = types.includes(option.id);
                  return (
                    <button
                      type="button"
                      key={option.id}
                      aria-pressed={selected}
                      onClick={() => toggleType(option.id)}
                      className={cn(
                        "flex min-h-12 items-center gap-2.5 rounded-xl border px-3 text-left text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink",
                        selected
                          ? "border-sage bg-sage-soft text-success-ink"
                          : "bg-background hover:border-primary hover:bg-blush/30",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-md border",
                          selected ? "border-sage bg-sage text-white" : "border-border bg-white",
                        )}
                      >
                        {selected ? <Check className="size-3.5" /> : null}
                      </span>
                      <span className="leading-tight">{option.label}</span>
                    </button>
                  );
                })}
              </div>
              {!types.length ? (
                <p className="mt-2 text-xs font-bold text-error-ink" role="alert">
                  Select at least one question type.
                </p>
              ) : null}
            </fieldset>

            {/* Question Distribution */}
            <fieldset className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <legend className="text-sm font-bold">Question distribution</legend>
                {distributionMode === "custom" && effectiveCount > 0 ? (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-bold",
                      remainingCount === 0
                        ? "bg-sage-soft text-success-ink"
                        : "bg-error-soft text-error-ink",
                    )}
                  >
                    {remainingCount === 0
                      ? `All ${effectiveCount} allocated`
                      : remainingCount > 0
                        ? `${remainingCount} remaining`
                        : `${Math.abs(remainingCount)} over limit`}
                  </span>
                ) : null}
              </div>
              <RadioGroup
                value={distributionMode}
                onValueChange={(value) => switchDistributionMode(value as "auto" | "custom")}
                className="mt-2.5 grid grid-cols-2 gap-2"
              >
                <Label
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-bold transition",
                    distributionMode === "auto"
                      ? "border-primary bg-blush text-pink-ink ring-1 ring-primary/35"
                      : "bg-background hover:bg-muted",
                  )}
                >
                  <RadioGroupItem value="auto" className="sr-only" />
                  Automatic
                </Label>
                <Label
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-bold transition",
                    distributionMode === "custom"
                      ? "border-primary bg-blush text-pink-ink ring-1 ring-primary/35"
                      : "bg-background hover:bg-muted",
                  )}
                >
                  <RadioGroupItem value="custom" className="sr-only" />
                  Custom distribution
                </Label>
              </RadioGroup>

              {distributionMode === "custom" && types.length > 0 ? (
                <div className="mt-3 grid gap-2.5 rounded-2xl border bg-background/60 p-3.5 sm:grid-cols-2">
                  {types.map((typeId) => {
                    const option = typeOptions.find((item) => item.id === typeId);
                    const value = customDistribution[typeId] ?? 0;
                    return (
                      <div
                        key={typeId}
                        className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2"
                      >
                        <Label htmlFor={`dist-${typeId}`} className="text-sm font-semibold">
                          {option?.label}
                        </Label>
                        <Input
                          id={`dist-${typeId}`}
                          type="number"
                          min={0}
                          max={effectiveCount || MAX_CUSTOM_COUNT}
                          value={value}
                          onChange={(event) => {
                            const nextVal = Math.max(0, Math.floor(Number(event.target.value) || 0));
                            setCustomDistribution((prev) => ({ ...prev, [typeId]: nextVal }));
                            setCopied(false);
                          }}
                          className="h-9 w-20 text-center font-bold"
                        />
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </fieldset>

            {/* Difficulty */}
            <fieldset className="mt-6">
              <legend className="text-sm font-bold">Difficulty</legend>
              <RadioGroup
                value={difficulty}
                onValueChange={(value) => {
                  setDifficulty(value as PromptConfiguration["difficulty"]);
                  setCopied(false);
                }}
                className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {difficulties.map((item) => (
                  <Label
                    key={item.value}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-bold transition",
                      difficulty === item.value
                        ? "border-primary bg-blush text-pink-ink ring-1 ring-primary/35"
                        : "bg-background hover:bg-muted",
                    )}
                  >
                    <RadioGroupItem value={item.value} className="sr-only" />
                    {item.label}
                  </Label>
                ))}
              </RadioGroup>
            </fieldset>

            {/* Language */}
            <fieldset className="mt-6">
              <legend className="text-sm font-bold">Reviewer language</legend>
              <RadioGroup
                value={language}
                onValueChange={(value) => {
                  setLanguage(value as PromptConfiguration["language"]);
                  setCopied(false);
                }}
                className="mt-2.5 grid gap-2 sm:grid-cols-2"
              >
                {languages.map((item) => (
                  <Label
                    key={item}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-4 text-sm transition",
                      language === item
                        ? "border-primary bg-blush text-pink-ink"
                        : "bg-background hover:bg-muted",
                    )}
                  >
                    <RadioGroupItem value={item} />
                    <span className="font-bold">{item}</span>
                  </Label>
                ))}
              </RadioGroup>
            </fieldset>
          </section>

          {/* Additional Preferences */}
          <section
            aria-labelledby="reviewer-options"
            className="rounded-[22px] border bg-card p-5 sm:p-6"
          >
            <SectionHeading
              icon={Sparkles}
              title="Additional preferences"
              description="Fine-tune explanations, references, and extra notes."
            />
            <div className="mt-5 divide-y rounded-2xl border">
              <Preference
                label="Scenario-based questions"
                description="Include applied scenarios when supported by your material."
                checked={scenarioBased}
                onCheckedChange={(value) => {
                  setScenarioBased(value);
                  setCopied(false);
                }}
              />
              <Preference
                label="Answer explanations"
                description="Add a short source-supported explanation after each answer."
                checked={explanations}
                onCheckedChange={(value) => {
                  setExplanations(value);
                  setCopied(false);
                }}
              />
              <Preference
                label="Source references"
                description="Cite identifiable pages, sections, or headings when available."
                checked={sourceReferences}
                onCheckedChange={(value) => {
                  setSourceReferences(value);
                  setCopied(false);
                }}
              />
            </div>
            <Field
              label="Additional instructions"
              htmlFor="additional-instructions"
              hint="Optional"
              className="mt-5"
            >
              <Textarea
                id="additional-instructions"
                value={additionalInstructions}
                onChange={(event) => {
                  setAdditionalInstructions(event.target.value);
                  setCopied(false);
                }}
                placeholder="e.g. Focus on Lecture 5, prioritize important concepts, or include more situational questions."
                className="min-h-24 resize-y"
              />
            </Field>
          </section>
        </div>

        {/* Generated Package */}
        <aside className="xl:sticky xl:top-6">
          <Card className="overflow-hidden border-primary/40 soft-shadow">
            <div className="flex items-center justify-between gap-3 border-b bg-blush/45 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <MessageSquareText className="size-5 text-pink-ink" aria-hidden="true" />
                  <h2 className="font-extrabold">Generated package</h2>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Prompt &amp; Bless Reviewer Format v1
                </p>
              </div>
              <Badge variant={ready ? "default" : "outline"}>{readinessLabel}</Badge>
            </div>
            <CardContent className="p-4 sm:p-5">
              <Tabs defaultValue="prompt">
                <TabsList className="h-10 w-full rounded-xl bg-muted p-1">
                  <TabsTrigger value="prompt" className="rounded-lg py-1.5">
                    Prompt
                  </TabsTrigger>
                  <TabsTrigger value="template" className="rounded-lg py-1.5">
                    Bless Format v1
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="prompt" className="mt-4">
                  <DocumentPreview text={prompt} label="Generated prompt" />
                </TabsContent>
                <TabsContent value="template" className="mt-4">
                  <DocumentPreview text={guide} label="Bless Reviewer Format v1 reference" />
                </TabsContent>
              </Tabs>

              <Button
                className="mt-4 w-full"
                size="lg"
                onClick={() => void copyPrompt()}
                disabled={attemptedCopy && !ready}
              >
                {copied ? <Check /> : <Copy />}
                {copied ? "Prompt copied" : "Copy prompt"}
              </Button>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    download(buildTextPdf(guide), "bless-reviewer-format-v1.pdf")
                  }
                >
                  <Download /> PDF reference
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    download(
                      new Blob([guide], { type: "text/plain;charset=utf-8" }),
                      "bless-reviewer-format-v1.txt",
                    )
                  }
                >
                  <Download /> Text reference
                </Button>
              </div>

              <Button variant="secondary" className="mt-2.5 w-full" asChild>
                <Link href="/import?workflow=existing-reviewer">
                  <Upload /> Upload generated reviewer
                </Link>
              </Button>

              <div className="mt-4 border-t pt-4">
                <p className="text-xs leading-5 text-muted-foreground">
                  Prompt building and PDF/text downloads work offline. Opening external assistants
                  below is manual and requires internet connectivity; Bless never uploads your
                  files.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    ["ChatGPT", "https://chatgpt.com/"],
                    ["Gemini", "https://gemini.google.com/"],
                    ["Claude", "https://claude.ai/"],
                  ].map(([label, url]) => (
                    <Button key={label} variant="outline" size="sm" asChild>
                      <a href={url} target="_blank" rel="noreferrer">
                        {label} <ArrowUpRight className="size-3.5" />
                      </a>
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Settings2;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div>
        <h2 className="font-extrabold" id={title.toLowerCase().replaceAll(" ", "-")}>
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  required,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <Label htmlFor={htmlFor} className="font-bold">
          {label}
          {required ? <span className="ml-1 text-error-ink">*</span> : null}
        </Label>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-bold text-error-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Preference({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex min-h-16 items-center justify-between gap-5 px-4 py-3">
      <div>
        <p className="text-sm font-bold">{label}</p>
        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  );
}

function DocumentPreview({ text, label }: { text: string; label: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-[#fffdfc]">
      <div className="flex items-center justify-between border-b bg-white px-4 py-2.5">
        <span className="text-xs font-bold text-muted-foreground">{label}</span>
        <span className="flex gap-1" aria-hidden="true">
          <i className="size-2 rounded-full bg-primary" />
          <i className="size-2 rounded-full bg-sage" />
        </span>
      </div>
      <pre className="max-h-[420px] min-h-[320px] overflow-auto whitespace-pre-wrap p-4 font-sans text-[13px] leading-6 text-foreground">
        {text}
      </pre>
    </div>
  );
}
