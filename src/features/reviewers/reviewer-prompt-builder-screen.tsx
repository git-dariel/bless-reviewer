"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileCheck2,
  FileText,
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
import { cn } from "@/lib/utils";

const typeOptions: Array<{ id: StandardQuestionType; label: string }> = [
  { id: "MULTIPLE_CHOICE", label: "Multiple choice" },
  { id: "TRUE_FALSE", label: "True or false" },
  { id: "MULTIPLE_SELECT", label: "Multiple select" },
  { id: "ENUMERATION", label: "Enumeration" },
  { id: "MATCHING", label: "Matching" },
  { id: "IDENTIFICATION", label: "Identification" },
  { id: "SHORT_ANSWER", label: "Short answer" },
  { id: "ESSAY", label: "Essay" },
];

const difficulties: PromptConfiguration["difficulty"][] = ["MIXED", "EASY", "MEDIUM", "HARD"];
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

export function ReviewerPromptBuilderScreen() {
  const [title, setTitle] = useState("My reviewer");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(30);
  const [types, setTypes] = useState<StandardQuestionType[]>(["MULTIPLE_CHOICE", "TRUE_FALSE"]);
  const [difficulty, setDifficulty] = useState<PromptConfiguration["difficulty"]>("MIXED");
  const [language, setLanguage] = useState<PromptConfiguration["language"]>("English");
  const [scenarioBased, setScenarioBased] = useState(false);
  const [explanations, setExplanations] = useState(true);
  const [sourceReferences, setSourceReferences] = useState(true);
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [copied, setCopied] = useState(false);

  const config = useMemo<PromptConfiguration>(
    () => ({
      title,
      subject,
      topic,
      types,
      count,
      difficulty,
      language,
      scenarioBased,
      explanations,
      sourceReferences,
      additionalInstructions,
    }),
    [
      title,
      subject,
      topic,
      types,
      count,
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
  const ready = Boolean(title.trim() && subject.trim() && types.length);

  function toggleType(id: StandardQuestionType) {
    setCopied(false);
    setTypes((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  async function copyPrompt() {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeading
        eyebrow="Create with a template"
        title="Build your reviewer prompt"
        description="Set the reviewer you need, then copy one complete prompt for your preferred external assistant. Nothing is sent automatically."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.82fr)]">
        <div className="space-y-5">
          <section
            aria-labelledby="reviewer-details"
            className="rounded-[22px] border bg-card p-5 sm:p-6"
          >
            <SectionHeading
              icon={FileText}
              title="Reviewer details"
              description="Name the reviewer and identify the material it should cover."
            />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Reviewer title" htmlFor="reviewer-title">
                <Input
                  id="reviewer-title"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    setCopied(false);
                  }}
                  placeholder="e.g. Midterm reviewer"
                />
              </Field>
              <Field label="Subject" htmlFor="reviewer-subject" required>
                <Input
                  id="reviewer-subject"
                  value={subject}
                  onChange={(event) => {
                    setSubject(event.target.value);
                    setCopied(false);
                  }}
                  placeholder="e.g. Science and Technology"
                  aria-invalid={!subject.trim()}
                />
              </Field>
              <Field
                label="Topic"
                htmlFor="reviewer-topic"
                hint="Optional"
                className="sm:col-span-2"
              >
                <Input
                  id="reviewer-topic"
                  value={topic}
                  onChange={(event) => {
                    setTopic(event.target.value);
                    setCopied(false);
                  }}
                  placeholder="Narrow the reviewer to a chapter, lecture, or unit"
                />
              </Field>
            </div>
          </section>

          <section
            aria-labelledby="question-plan"
            className="rounded-[22px] border bg-card p-5 sm:p-6"
          >
            <SectionHeading
              icon={Settings2}
              title="Question plan"
              description="Choose the size, question mix, difficulty, and language."
            />
            <div className="mt-5 grid gap-5 sm:grid-cols-[150px_1fr]">
              <Field label="Question count" htmlFor="question-count">
                <Input
                  id="question-count"
                  type="number"
                  min={1}
                  max={100}
                  value={count}
                  onChange={(event) => {
                    setCount(Math.max(1, Math.min(100, Number(event.target.value) || 1)));
                    setCopied(false);
                  }}
                />
              </Field>
              <fieldset>
                <legend className="text-sm font-bold">Difficulty</legend>
                <RadioGroup
                  value={difficulty}
                  onValueChange={(value) => {
                    setDifficulty(value as PromptConfiguration["difficulty"]);
                    setCopied(false);
                  }}
                  className="mt-2 grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {difficulties.map((item) => (
                    <Label
                      key={item}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition",
                        difficulty === item
                          ? "border-primary bg-blush text-pink-ink ring-1 ring-primary/35"
                          : "hover:bg-muted",
                      )}
                    >
                      <RadioGroupItem value={item} className="sr-only" />
                      {item.charAt(0) + item.slice(1).toLowerCase()}
                    </Label>
                  ))}
                </RadioGroup>
              </fieldset>
            </div>

            <fieldset className="mt-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <legend className="text-sm font-bold">Question types</legend>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select one or combine several types.
                  </p>
                </div>
                <button
                  type="button"
                  className="min-h-10 text-sm font-bold text-pink-ink hover:underline"
                  onClick={() => {
                    setTypes(typeOptions.map((option) => option.id));
                    setCopied(false);
                  }}
                >
                  Select all
                </button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {typeOptions.map((option) => {
                  const selected = types.includes(option.id);
                  return (
                    <button
                      type="button"
                      key={option.id}
                      aria-pressed={selected}
                      onClick={() => toggleType(option.id)}
                      className={cn(
                        "flex min-h-12 items-center gap-2 rounded-xl border px-3 text-left text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-ink",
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
                      {option.label}
                    </button>
                  );
                })}
              </div>
              {!types.length ? (
                <p className="mt-2 text-sm font-bold text-error-ink" role="alert">
                  Select at least one question type.
                </p>
              ) : null}
            </fieldset>

            <fieldset className="mt-6">
              <legend className="text-sm font-bold">Reviewer language</legend>
              <RadioGroup
                value={language}
                onValueChange={(value) => {
                  setLanguage(value as PromptConfiguration["language"]);
                  setCopied(false);
                }}
                className="mt-3 grid gap-2 sm:grid-cols-2"
              >
                {languages.map((item) => (
                  <Label
                    key={item}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 text-sm transition",
                      language === item
                        ? "border-primary bg-blush text-pink-ink"
                        : "hover:bg-muted",
                    )}
                  >
                    <RadioGroupItem value={item} />
                    <span className="font-bold">{item}</span>
                  </Label>
                ))}
              </RadioGroup>
            </fieldset>
          </section>

          <section
            aria-labelledby="reviewer-options"
            className="rounded-[22px] border bg-card p-5 sm:p-6"
          >
            <SectionHeading
              icon={Sparkles}
              title="Reviewer options"
              description="Add only the details that help you study."
            />
            <div className="mt-5 divide-y rounded-2xl border">
              <Preference
                label="Scenario-based questions"
                description="Request scenarios only when the learning material can support them."
                checked={scenarioBased}
                onCheckedChange={(value) => {
                  setScenarioBased(value);
                  setCopied(false);
                }}
              />
              <Preference
                label="Answer explanations"
                description="Ask for a source-supported explanation after each answer."
                checked={explanations}
                onCheckedChange={(value) => {
                  setExplanations(value);
                  setCopied(false);
                }}
              />
              <Preference
                label="Source references"
                description="Include identifiable pages, sections, or headings when available."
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
                placeholder="Add preferences that do not change the required Study Bloom format."
                className="min-h-28 resize-y"
              />
            </Field>
          </section>
        </div>

        <aside className="xl:sticky xl:top-6">
          <Card className="overflow-hidden border-primary/40 soft-shadow">
            <div className="flex items-center justify-between gap-3 border-b bg-blush/45 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <MessageSquareText className="size-5 text-pink-ink" />
                  <h2 className="font-extrabold">Your generated package</h2>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Prompt and Format v1 guide</p>
              </div>
              <Badge variant={ready ? "default" : "outline"}>
                {ready ? "Ready" : "Needs subject"}
              </Badge>
            </div>
            <CardContent className="p-4 sm:p-5">
              <Tabs defaultValue="prompt">
                <TabsList className="h-10 w-full rounded-xl bg-muted p-1">
                  <TabsTrigger value="prompt" className="rounded-lg py-1.5">
                    Prompt
                  </TabsTrigger>
                  <TabsTrigger value="template" className="rounded-lg py-1.5">
                    Template guide
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="prompt" className="mt-4">
                  <DocumentPreview text={prompt} label="Generated prompt preview" />
                </TabsContent>
                <TabsContent value="template" className="mt-4">
                  <DocumentPreview text={guide} label="Template guide preview" />
                </TabsContent>
              </Tabs>

              {!subject.trim() ? (
                <p className="mt-3 rounded-xl bg-error-soft px-3 py-2 text-sm font-bold text-error-ink">
                  Add a subject to finish your prompt.
                </p>
              ) : null}
              <Button
                className="mt-4 w-full"
                size="lg"
                disabled={!ready}
                onClick={() => void copyPrompt()}
              >
                {copied ? <Check /> : <Copy />}
                {copied ? "Prompt copied" : "Copy prompt"}
              </Button>

              <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    download(
                      new Blob([guide], { type: "text/plain;charset=utf-8" }),
                      "study-bloom-reviewer-template-v1.txt",
                    )
                  }
                >
                  <Download /> Text guide
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    download(buildTextPdf(guide), "study-bloom-reviewer-template-v1.pdf")
                  }
                >
                  <Download /> PDF guide
                </Button>
              </div>
              <Button variant="secondary" className="mt-2 w-full" asChild>
                <Link href="/import?workflow=existing-reviewer">
                  <Upload /> Upload completed reviewer
                </Link>
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      <section
        className="mt-8 rounded-[22px] border bg-card p-5 sm:p-7"
        aria-labelledby="prompt-steps"
      >
        <div className="max-w-2xl">
          <h2 id="prompt-steps" className="text-xl font-extrabold">
            From prompt to practice
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            You stay in control of every external step.
          </p>
        </div>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          <Step
            icon={Download}
            number="1"
            title="Prepare"
            description="Copy your prompt and download the Format v1 guide."
          />
          <Step
            icon={MessageSquareText}
            number="2"
            title="Create externally"
            description="Open your preferred assistant and share materials manually."
          />
          <Step
            icon={FileCheck2}
            number="3"
            title="Bring it back"
            description="Upload the completed PDF or TXT for validation and review."
          />
        </ol>
        <div className="mt-6 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-sm text-muted-foreground">
            External providers have their own privacy policies. Study Bloom never submits your
            prompt or learning materials for you.
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              ["ChatGPT", "https://chatgpt.com/"],
              ["Gemini", "https://gemini.google.com/"],
              ["Claude", "https://claude.ai/"],
            ].map(([label, url]) => (
              <Button key={label} variant="outline" size="sm" asChild>
                <a href={url} target="_blank" rel="noreferrer">
                  {label} <ArrowUpRight />
                </a>
              </Button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
        <Icon className="size-5" />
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
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <Label htmlFor={htmlFor} className="font-bold">
          {label}
          {required ? <span className="ml-1 text-error-ink">*</span> : null}
        </Label>
        {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      {children}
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
    <div className="flex min-h-20 items-center justify-between gap-5 px-4 py-3">
      <div>
        <p className="text-sm font-bold">{label}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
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
        <span className="flex gap-1">
          <i className="size-2 rounded-full bg-primary" />
          <i className="size-2 rounded-full bg-sage" />
        </span>
      </div>
      <pre className="max-h-[470px] min-h-[390px] overflow-auto whitespace-pre-wrap p-4 font-sans text-[13px] leading-6 text-foreground">
        {text}
      </pre>
    </div>
  );
}

function Step({
  icon: Icon,
  number,
  title,
  description,
}: {
  icon: typeof Download;
  number: string;
  title: string;
  description: string;
}) {
  return (
    <li className="flex gap-4 rounded-2xl bg-muted/60 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-pink-ink">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-xs font-bold text-pink-ink">Step {number}</p>
        <h3 className="mt-1 font-extrabold">{title}</h3>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">{description}</p>
      </div>
    </li>
  );
}
