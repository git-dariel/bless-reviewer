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
import { cn } from "@/lib/utils";

const presets = [10, 20, 30, 50, 100];
const types = [
  { id: "mcq", label: "Multiple choice", icon: ListChecks },
  { id: "multi", label: "Enumeration", icon: Check },
  { id: "matching", label: "Matching", icon: Network },
  { id: "tf", label: "True or false", icon: ToggleLeft },
];
export function ConfigureReviewerScreen() {
  const router = useRouter();
  const [count, setCount] = useState(50);
  const [custom, setCustom] = useState("");
  const [selectedTypes, setSelectedTypes] = useState(types.map((type) => type.id));
  const [difficulty, setDifficulty] = useState("mixed");
  const [mode, setMode] = useState("smart");
  const [consent, setConsent] = useState(false);
  const valid = count >= 1 && count <= 100 && selectedTypes.length > 0;
  function toggleType(id: string) {
    setSelectedTypes(
      selectedTypes.includes(id)
        ? selectedTypes.filter((item) => item !== id)
        : [...selectedTypes, id],
    );
  }
  function setCustomCount(value: string) {
    setCustom(value);
    const parsed = Number(value);
    setCount(Number.isInteger(parsed) ? parsed : 0);
  }
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeading
        eyebrow="Step 3 of 3"
        title="Shape your reviewer"
        description="Choose the sample quiz mix. Generation remains a deterministic UI preview in this phase."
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
                className="h-12"
              />
            </div>
            {!valid && count !== 0 ? (
              <p role="alert" className="mt-3 text-sm font-bold text-error-ink">
                Enter 1–100 and select at least one question type.
              </p>
            ) : null}
            <p className="mt-4 rounded-xl bg-blush p-3 text-sm text-pink-ink">
              <strong>Source estimate:</strong> about 40–60 grounded questions. The final count may
              be lower; this demo never promises fabricated items.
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
          </CardContent>
        </Card>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Difficulty</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup value={difficulty} onValueChange={setDifficulty} className="space-y-2">
                {["mixed", "easy", "medium", "hard"].map((item) => (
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
              <RadioGroup value={mode} onValueChange={setMode} className="space-y-2">
                <Label className="flex min-h-16 items-center gap-3 rounded-xl border px-3">
                  <RadioGroupItem value="smart" />
                  <Laptop className="size-5 text-pink-ink" />
                  <span>
                    <span className="block font-bold">Smart mode</span>
                    <span className="text-xs text-muted-foreground">
                      Recommends local first when available later
                    </span>
                  </span>
                </Label>
                <Label className="flex min-h-16 items-center gap-3 rounded-xl border px-3">
                  <RadioGroupItem value="online" />
                  <Cloud className="size-5 text-pink-ink" />
                  <span>
                    <span className="block font-bold">Online preview</span>
                    <span className="text-xs text-muted-foreground">
                      Requires per-job consent in a future phase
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
        <Button
          size="lg"
          disabled={!valid}
          onClick={() =>
            mode === "online" ? setConsent(true) : router.push("/reviewers/generating")
          }
        >
          <Sparkles /> Generate sample reviewer
        </Button>
      </div>
      <Dialog open={consent} onOpenChange={setConsent}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Online consent preview</DialogTitle>
            <DialogDescription>
              A future online job would list the provider, exact excerpts, retention details, and
              cost protections before anything leaves this device.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl bg-muted p-4 text-sm">
            <p className="font-bold">Nothing will be transmitted now.</p>
            <p className="mt-1 text-muted-foreground">
              This dialog demonstrates informed per-job consent only.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConsent(false)}>
              Cancel
            </Button>
            <Button asChild>
              <Link href="/reviewers/generating">
                <BookCheck /> Continue to mock progress
              </Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
