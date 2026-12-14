"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Bug,
  Check,
  Code2,
  Copy,
  FileText,
  FlaskConical,
  GitFork,
  GraduationCap,
  Heart,
  Lightbulb,
  LockKeyhole,
  Palette,
  Scale,
  Sparkles,
  Star,
  WifiOff,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const REPO_URL = "https://github.com/git-dariel/bless-reviewer";
const ISSUES_URL = `${REPO_URL}/issues`;
const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;
const PROFILE_URL = "https://github.com/git-dariel";

const principles = [
  { icon: BookOpen, label: "Accessible learning" },
  { icon: WifiOff, label: "Offline-first experience" },
  { icon: LockKeyhole, label: "Privacy-focused architecture" },
  { icon: Sparkles, label: "Simple and distraction-free studying" },
  { icon: GraduationCap, label: "Student-centered development" },
] as const;

const contributionAreas = [
  {
    icon: Code2,
    title: "Development",
    description:
      "Help improve application features, fix bugs, optimize performance, and maintain the offline-first architecture.",
    href: REPO_URL,
    cta: "Explore codebase",
  },
  {
    icon: Palette,
    title: "UI/UX Design",
    description:
      "Help make Bless more intuitive, accessible, responsive, and enjoyable to use.",
    href: ISSUES_URL,
    cta: "Share design ideas",
  },
  {
    icon: Bug,
    title: "Bug Reports",
    description:
      "Report unexpected behavior, incorrect question extraction, layout issues, or other problems encountered while using the application.",
    href: ISSUES_URL,
    cta: "Report an issue",
  },
  {
    icon: Lightbulb,
    title: "Feature Suggestions",
    description: "Share ideas that could improve the studying experience for students.",
    href: ISSUES_URL,
    cta: "Suggest a feature",
  },
  {
    icon: FlaskConical,
    title: "Testing",
    description:
      "Help verify the application across browsers, smartphones, tablets, laptops, and different document formats.",
    href: ISSUES_URL,
    cta: "Share test feedback",
  },
  {
    icon: FileText,
    title: "Documentation",
    description:
      "Improve setup instructions, contribution guides, reviewer format documentation, and user tutorials.",
    href: REPO_URL,
    cta: "Improve docs",
  },
] as const;

const devSteps = [
  {
    id: "step-1",
    title: "Step 1 — Fork the repository",
    body: "Visit the Bless repository on GitHub and create your own fork.",
    link: { label: REPO_URL, href: REPO_URL },
  },
  {
    id: "step-2",
    title: "Step 2 — Clone your fork",
    body: "Clone your forked repository locally and move into the project directory.",
    code: "git clone https://github.com/YOUR_USERNAME/bless-reviewer.git\ncd bless-reviewer",
  },
  {
    id: "step-3",
    title: "Step 3 — Install dependencies",
    body: "Bless uses pnpm as its package manager.",
    code: "pnpm install",
  },
  {
    id: "step-4",
    title: "Step 4 — Start the development environment",
    body: "Run the local Next.js development server.",
    code: "pnpm dev",
  },
  {
    id: "step-5",
    title: "Step 5 — Create a feature branch",
    body: "Keep each improvement isolated on a descriptive branch.",
    code: "git checkout -b feat/your-improvement",
  },
  {
    id: "step-6",
    title: "Step 6 — Make and verify your changes",
    body: "Read AGENTS.md, README.md, DESIGN.md, and ARCHITECTURE.md before editing. Follow the existing architecture, coding conventions, design guidelines, and local-first policies, then verify your work:",
    code: "pnpm typecheck\npnpm lint\npnpm test",
  },
  {
    id: "step-7",
    title: "Step 7 — Commit and push changes",
    body: "Stage your changes with a clear commit message and push your branch.",
    code: 'git add .\ngit commit -m "feat: describe your improvement"\ngit push origin feat/your-improvement',
  },
  {
    id: "step-8",
    title: "Step 8 — Submit a pull request",
    body: "Open a pull request against the original Bless repository and explain what was changed, why it is useful, how it was verified, and any known limitations.",
    link: { label: "Open Pull Requests on GitHub", href: `${REPO_URL}/pulls` },
  },
] as const;

export function AboutScreen() {
  return (
    <div className="mx-auto max-w-4xl space-y-12 pb-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>
        </Button>
      </div>

      {/* Hero Section */}
      <section className="flex flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/bless-icon.svg"
          alt="Bless logo"
          width={68}
          height={68}
          className="size-17 rounded-2xl soft-shadow"
        />
        <h1 className="mt-6 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
          Built for someone special. Shared with everyone.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
          A personal project that started with love and grew into something that could help every
          student learn a little better.
        </p>
      </section>

      {/* The Story Behind Bless */}
      <section aria-labelledby="why-i-built-bless" className="mx-auto max-w-2xl space-y-4">
        <h2 id="why-i-built-bless" className="text-2xl font-extrabold tracking-tight">
          Why I built Bless
        </h2>
        <div className="space-y-4 text-[15px] leading-7 text-foreground/90 sm:text-base">
          <p>Bless started as a personal project for my girlfriend.</p>
          <p>
            I wanted to create something that could make studying easier for her, especially when
            preparing for examinations and reviewing multiple learning materials. Instead of
            repeatedly reading lengthy documents or manually preparing practice questions, I wanted
            her to have a dedicated space where she could study interactively, track her progress,
            and learn at her own pace.
          </p>
          <p>
            As a software engineer, I realized that this was not a problem unique to her. Many
            students face the same challenges when preparing for exams, organizing reviewers, and
            finding effective ways to study.
          </p>
          <p>
            What started as a small personal project became an opportunity to build something
            meaningful for other students.
          </p>
          <p className="font-semibold text-pink-ink">
            That is why I decided to share Bless with everyone.
          </p>
        </div>
      </section>

      {/* Our Purpose */}
      <section
        aria-labelledby="our-purpose"
        className="rounded-[24px] border bg-card p-6 sm:p-8"
      >
        <div className="max-w-2xl space-y-3">
          <h2 id="our-purpose" className="text-2xl font-extrabold tracking-tight">
            Making studying a little easier
          </h2>
          <p className="text-[15px] leading-7 text-muted-foreground">
            Bless is designed to make reviewing more accessible, interactive, and convenient.
            Students can turn existing reviewers into interactive quizzes, customize reviewer
            prompts, practice at their own pace, and access their saved study materials offline
            after preparation.
          </p>
          <p className="text-[15px] leading-7 text-muted-foreground">
            The goal is not to replace traditional learning, but to provide a better way to
            practice, understand, and remember what matters.
          </p>
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="flex items-center gap-3 rounded-2xl border bg-background px-4 py-3 text-sm font-bold"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
                <Icon className="size-4.5" aria-hidden="true" />
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Open-Source Section */}
      <section
        aria-labelledby="open-source"
        className="rounded-[24px] bg-primary/25 p-6 sm:p-8"
      >
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="open-source"
              className="text-2xl font-extrabold tracking-tight text-primary-foreground"
            >
              Open source. Open to everyone.
            </h2>
            <Badge className="gap-1 bg-card text-pink-ink hover:bg-card">
              <Scale className="size-3.5" aria-hidden="true" />
              MIT License
            </Badge>
          </div>
          <p className="text-[15px] leading-7 text-foreground/90">
            Bless is released under the MIT License. Developers, designers, students, and anyone
            passionate about improving the learning experience are welcome to contribute.
          </p>
          <p className="text-[15px] leading-7 text-foreground/90">
            Whether you are an experienced software engineer, someone learning how to code, or a
            student with an idea for a useful feature, your contribution can make a difference.
            Together, we can make Bless more accessible, reliable, and helpful for students.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              View on GitHub
              <ArrowUpRight className="size-4" />
            </a>
          </Button>
          <Button variant="outline" className="bg-card" asChild>
            <a href={ISSUES_URL} target="_blank" rel="noreferrer">
              <GitFork className="size-4" />
              Contribute to Bless
            </a>
          </Button>
          <Button variant="outline" className="bg-card" asChild>
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              <Star className="size-4" />
              Star the repository
            </a>
          </Button>
          <Button variant="outline" className="bg-card" asChild>
            <a href={LICENSE_URL} target="_blank" rel="noreferrer">
              <Scale className="size-4" />
              View License
            </a>
          </Button>
        </div>
      </section>

      {/* How You Can Contribute */}
      <section aria-labelledby="how-to-contribute" className="space-y-5">
        <div className="max-w-2xl">
          <h2 id="how-to-contribute" className="text-2xl font-extrabold tracking-tight">
            How you can contribute
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Contributions are not limited to writing code. Every perspective helps make Bless better
            for students.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contributionAreas.map(({ icon: Icon, title, description, href, cta }) => (
            <Card key={title} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-blush text-pink-ink">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold">{title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-6 text-muted-foreground">
                  {description}
                </p>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-pink-ink hover:underline"
                >
                  {cta}
                  <ArrowUpRight className="size-3.5" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Developer Contribution Guide */}
      <section aria-labelledby="developer-guide" className="space-y-4">
        <div className="max-w-2xl">
          <h2 id="developer-guide" className="text-2xl font-extrabold tracking-tight">
            Developer contribution guide
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
            Follow these steps to set up Bless locally and submit a pull request.
          </p>
        </div>

        <Accordion className="rounded-2xl border bg-card px-5">
          {devSteps.map((step) => (
            <AccordionItem key={step.id} value={step.id}>
              <AccordionTrigger className="text-left font-heading text-sm font-bold sm:text-base">
                {step.title}
              </AccordionTrigger>
              <AccordionContent className="space-y-3 pb-4 text-sm leading-6 text-muted-foreground">
                <p>{step.body}</p>
                {"code" in step && step.code ? <CopyableCode code={step.code} /> : null}
                {"link" in step && step.link ? (
                  <a
                    href={step.link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-pink-ink hover:underline"
                  >
                    {step.link.label}
                    <ArrowUpRight className="size-3.5" />
                  </a>
                ) : null}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Personal Closing Section */}
      <section
        aria-labelledby="closing-note"
        className="mx-auto max-w-2xl rounded-[24px] border bg-card p-6 text-center sm:p-8"
      >
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-blush text-pink-ink">
          <Heart className="size-5" aria-hidden="true" />
        </span>
        <h2 id="closing-note" className="mt-4 text-2xl font-extrabold tracking-tight">
          From a personal project to a shared purpose.
        </h2>
        <div className="mt-4 space-y-3 text-[15px] leading-7 text-muted-foreground">
          <p>
            Bless began as my way of supporting someone I love. I hope it can become something that
            supports other students too.
          </p>
          <p>
            If this application makes your study sessions a little easier, helps you understand a
            difficult lesson, or gives you more confidence before an examination, then building it
            was worth it.
          </p>
          <p>Thank you for being part of the journey.</p>
        </div>
        <div className="mt-6 border-t pt-5">
          <p className="font-heading text-base font-extrabold text-foreground">Dariel Avila</p>
          <p className="text-xs font-semibold text-muted-foreground">Creator of Bless</p>
          <a
            href={PROFILE_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-pink-ink hover:underline"
          >
            github.com/git-dariel
            <ArrowUpRight className="size-3.5" />
          </a>
        </div>
      </section>
    </div>
  );
}

function CopyableCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="relative overflow-hidden rounded-xl border bg-background">
      <pre className="overflow-x-auto p-3.5 pr-12 font-mono text-xs leading-6 text-foreground">
        <code>{code}</code>
      </pre>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => void handleCopy()}
        aria-label={copied ? "Copied command" : "Copy command"}
        className="absolute top-2 right-2 size-8"
      >
        {copied ? (
          <Check className="size-3.5 text-success-ink" />
        ) : (
          <Copy className="size-3.5 text-muted-foreground" />
        )}
      </Button>
    </div>
  );
}
