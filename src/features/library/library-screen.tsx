"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, FilePlus2, MoreHorizontal, Pencil, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DemoBadge, PageHeading, StatePanel } from "@/components/study/shared";
import { demoModule, demoReviewers } from "@/fixtures/study-demo";

export function LibraryScreen() {
  const [query, setQuery] = useState("");
  const [renameOpen, setRenameOpen] = useState(false);
  const [name, setName] = useState<string>(demoModule.title);
  const reviewers = useMemo(
    () => demoReviewers.filter((item) => item.title.toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  return (
    <div>
      <PageHeading
        eyebrow="Your study space"
        title="Library"
        description="Browse sample modules and reviewers. Persistent local storage arrives in a later phase."
        actions={
          <>
            <DemoBadge />
            <Button asChild>
              <Link href="/import">
                <FilePlus2 /> Import
              </Link>
            </Button>
          </>
        }
      />
      <div className="relative mb-5 max-w-lg">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search sample library"
          aria-label="Search library"
          className="h-11 pl-10"
        />
      </div>
      <Tabs defaultValue="modules">
        <TabsList className="mb-5">
          <TabsTrigger value="modules">Modules</TabsTrigger>
          <TabsTrigger value="reviewers">Reviewers</TabsTrigger>
        </TabsList>
        <TabsContent value="modules">
          <Card className="border-0 soft-shadow">
            <CardContent className="p-0">
              <div className="flex items-start gap-4 p-5">
                <Link
                  href={`/modules/${demoModule.id}`}
                  className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blush text-pink-ink"
                >
                  <BookOpen />
                </Link>
                <Link href={`/modules/${demoModule.id}`} className="min-w-0 flex-1">
                  <h2 className="font-heading text-lg font-bold">{name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    2 documents · 5 topics · Updated today
                  </p>
                  <p className="mt-3 line-clamp-2 text-sm leading-6">{demoModule.description}</p>
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Open module actions">
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => setRenameOpen(true)}>
                      <Pencil /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled>
                      <Trash2 /> Delete (disabled in demo)
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardContent>
          </Card>
          <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Rename sample module</DialogTitle>
                <DialogDescription>
                  This changes only temporary UI state and will reset on reload.
                </DialogDescription>
              </DialogHeader>
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-label="Module name"
              />
              <DialogFooter>
                <Button variant="outline" onClick={() => setRenameOpen(false)}>
                  Cancel
                </Button>
                <Button disabled={!name.trim()} onClick={() => setRenameOpen(false)}>
                  Save sample name
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>
        <TabsContent value="reviewers">
          {reviewers.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {reviewers.map((item) => (
                <Link
                  key={item.id}
                  href={`/reviewers/${item.id}`}
                  className="rounded-2xl border bg-card p-5 transition hover:soft-shadow"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-heading font-bold">{item.title}</h2>
                    {item.latestScore ? (
                      <span className="rounded-full bg-sage-soft px-3 py-1 text-sm font-bold text-success-ink">
                        {item.latestScore}%
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.questionCount} questions · {item.moduleTitle}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <StatePanel
              title="No sample reviewers found"
              description="Try another search. A real empty library will offer an import action once persistence is implemented."
              action={
                <Button variant="outline" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              }
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
