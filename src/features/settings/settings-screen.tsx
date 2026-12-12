"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, CloudOff, Database, Download, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { DemoBadge, PageHeading } from "@/components/study/shared";

export function SettingsScreen() {
  const [feedback, setFeedback] = useState(true);
  return (
    <div>
      <PageHeading
        eyebrow="Preferences"
        title="Settings"
        description="Preview privacy, storage, and study controls. Changes are temporary in phase 01."
        actions={<DemoBadge />}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Study preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex min-h-16 items-center justify-between gap-4 rounded-xl border p-4">
              <span>
                <span className="block font-bold">Immediate answer feedback</span>
                <span className="text-sm text-muted-foreground">
                  Show explanation after committing
                </span>
              </span>
              <Switch checked={feedback} onCheckedChange={setFeedback} />
            </label>
            <div className="flex min-h-16 items-center justify-between gap-4 rounded-xl border p-4">
              <span>
                <span className="block font-bold">Question timer</span>
                <span className="text-sm text-muted-foreground">Off by default</span>
              </span>
              <span className="text-sm font-bold text-muted-foreground">Off</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Device & privacy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <SettingsLink
              href="/settings/offline"
              icon={CloudOff}
              title="Offline manager"
              detail="Preview capability and install states"
            />
            <SettingsLink
              href="/settings/offline#storage"
              icon={Database}
              title="Storage"
              detail="Sample usage and storage-full warning"
            />
            <div className="flex min-h-16 items-center gap-3 rounded-xl border p-4">
              <LockKeyhole className="size-5 text-pink-ink" />
              <div>
                <p className="font-bold">Private by design</p>
                <p className="text-sm text-muted-foreground">
                  No account and no source transfer without consent
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Backup</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-6 text-muted-foreground">
              Export/import will be implemented with versioned validation in a later phase. These
              actions are intentionally unavailable.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="outline" disabled>
                <Download /> Export backup (unavailable)
              </Button>
              <Button variant="outline" disabled>
                Import backup (unavailable)
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
function SettingsLink({
  href,
  icon: Icon,
  title,
  detail,
}: {
  href: string;
  icon: typeof CloudOff;
  title: string;
  detail: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-16 items-center gap-3 rounded-xl border p-4 hover:bg-muted"
    >
      <Icon className="size-5 text-pink-ink" />
      <span className="flex-1">
        <span className="block font-bold">{title}</span>
        <span className="text-sm text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight className="size-4" />
    </Link>
  );
}
