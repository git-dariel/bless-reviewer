"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Copy,
  FileUp,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const steps = [
  {
    title: "Prepare your study materials",
    icon: BookOpen,
    summary:
      "Gather the lecture modules, notes, slides, or handouts you want to turn into a reviewer.",
    bullets: [
      "Keep your source files ready on this device.",
      "Clear headings and definitions produce stronger questions.",
    ],
  },
  {
    title: "Customize your reviewer",
    icon: SlidersHorizontal,
    summary: "Set your question count, question types, difficulty, language, and study options.",
    bullets: [
      "Choose from quick presets or a custom question count.",
      "Use automatic or custom distribution across question types.",
    ],
  },
  {
    title: "Copy your prompt & download the Bless reference",
    icon: Copy,
    summary:
      "Bless builds a personalized prompt and the official Bless Reviewer Format v1 PDF reference.",
    bullets: [
      "Copy the generated prompt with one tap.",
      "Download the Bless Reviewer Format v1 PDF reference so your AI matches the exact structure.",
    ],
  },
  {
    title: "Use your preferred AI assistant",
    icon: Sparkles,
    summary:
      "Open ChatGPT, Gemini, Claude, or another assistant outside Bless to generate your reviewer.",
    bullets: [
      "Upload your study materials and the Bless PDF reference.",
      "Paste the generated prompt and ask for the completed reviewer PDF.",
      "Everything external is manual — Bless never uploads your files automatically.",
    ],
  },
  {
    title: "Import and start studying",
    icon: FileUp,
    summary: "Download the completed reviewer PDF, bring it back to Bless, and start practicing.",
    bullets: [
      "Upload the completed reviewer to preview and confirm extracted questions.",
      "Launch an interactive quiz with instant feedback, explanations, and saved progress.",
    ],
  },
] as const;

export function PromptBuilderOnboardingModal({
  open,
  onOpenChange,
  onComplete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = steps[stepIndex];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      onComplete();
      setStepIndex(0);
    }
    onOpenChange(nextOpen);
  }

  function finish() {
    onComplete();
    setStepIndex(0);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg rounded-[24px] p-6 sm:p-7">
        <DialogHeader className="text-left">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-blush text-pink-ink">
              <Icon className="size-6" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
              Step {stepIndex + 1} of {steps.length}
            </span>
          </div>
          <DialogTitle className="font-heading text-xl font-extrabold">{current.title}</DialogTitle>
          <DialogDescription className="mt-1.5 text-sm leading-6 text-muted-foreground">
            {current.summary}
          </DialogDescription>
        </DialogHeader>

        <ul className="mt-2 space-y-2.5 rounded-2xl border bg-background/70 p-4">
          {current.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
              <CheckCircle2
                className="mt-1 size-4 shrink-0 text-success-ink"
                aria-hidden="true"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        <div className="mt-2 flex items-center justify-center gap-1.5" aria-hidden="true">
          {steps.map((step, index) => (
            <span
              key={step.title}
              className={cn(
                "h-2 rounded-full transition-all",
                index === stepIndex ? "w-6 bg-pink-ink" : "w-2 bg-border",
              )}
            />
          ))}
        </div>

        <DialogFooter className="mt-3 flex-row items-center justify-between gap-2 sm:justify-between">
          <Button variant="ghost" size="sm" onClick={finish}>
            Skip
          </Button>
          <div className="flex items-center gap-2">
            {!isFirst ? (
              <Button variant="outline" onClick={() => setStepIndex((i) => Math.max(0, i - 1))}>
                <ArrowLeft className="size-4" />
                Previous
              </Button>
            ) : null}
            {isLast ? (
              <Button onClick={finish}>Get Started</Button>
            ) : (
              <Button onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}>
                Next
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
