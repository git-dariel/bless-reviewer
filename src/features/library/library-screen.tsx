"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, FilePlus2, MoreHorizontal, Pencil, Search, Trash2 } from "lucide-react";
import { DemoBadge, PageHeading, StatePanel } from "@/components/study/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { moduleNameSchema } from "@/domain/schemas";
import { useStudyStore } from "@/stores/study-store";

export function LibraryScreen() {
  const modules = useStudyStore((state) => state.modules);
  const allReviewers = useStudyStore((state) => state.reviewers);
  const busy = useStudyStore((state) => state.busy);
  const storeError = useStudyStore((state) => state.error);
  const renameModule = useStudyStore((state) => state.renameModule);
  const deleteModule = useStudyStore((state) => state.deleteModule);
  const [query, setQuery] = useState("");
  const [renameId, setRenameId] = useState<string>();
  const [deleteId, setDeleteId] = useState<string>();
  const [name, setName] = useState("");
  const parsedName = moduleNameSchema.safeParse(name);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredModules = useMemo(
    () =>
      modules.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.description.toLowerCase().includes(normalizedQuery),
      ),
    [modules, normalizedQuery],
  );
  const reviewers = useMemo(
    () => allReviewers.filter((item) => item.title.toLowerCase().includes(normalizedQuery)),
    [allReviewers, normalizedQuery],
  );

  function openRename(id: string, currentName: string) {
    setRenameId(id);
    setName(currentName);
  }

  async function saveName() {
    if (!renameId || !parsedName.success) return;
    await renameModule(renameId, parsedName.data);
    setRenameId(undefined);
  }

  return (
    <div>
      <PageHeading
        eyebrow="Your study space"
        title="Library"
        description="Browse modules and reviewers stored in this browser's local database. Seeded networking content remains labeled as sample data."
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
      {storeError ? (
        <p
          role="alert"
          className="mb-5 rounded-xl bg-error-soft p-3 text-sm font-bold text-error-ink"
        >
          {storeError}
        </p>
      ) : null}
      <Tabs defaultValue="modules">
        <TabsList className="mb-5">
          <TabsTrigger value="modules">Modules</TabsTrigger>
          <TabsTrigger value="reviewers">Reviewers</TabsTrigger>
        </TabsList>
        <TabsContent value="modules">
          {filteredModules.length ? (
            <div className="space-y-4">
              {filteredModules.map((moduleRecord) => (
                <Card key={moduleRecord.id} className="border-0 soft-shadow">
                  <CardContent className="p-0">
                    <div className="flex items-start gap-4 p-5">
                      <Link
                        href={`/modules/${moduleRecord.id}`}
                        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blush text-pink-ink"
                      >
                        <BookOpen />
                      </Link>
                      <Link href={`/modules/${moduleRecord.id}`} className="min-w-0 flex-1">
                        <h2 className="font-heading text-lg font-bold">{moduleRecord.title}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {moduleRecord.documentCount} documents · {moduleRecord.topicCount} topics
                          · Updated {moduleRecord.updatedLabel.toLowerCase()}
                        </p>
                        <p className="mt-3 line-clamp-2 text-sm leading-6">
                          {moduleRecord.description}
                        </p>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Open actions for ${moduleRecord.title}`}
                          >
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => openRename(moduleRecord.id, moduleRecord.title)}
                          >
                            <Pencil /> Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeleteId(moduleRecord.id)}
                            variant="destructive"
                          >
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <StatePanel
              title={modules.length ? "No sample modules found" : "Your sample library is empty"}
              description={
                modules.length
                  ? "Try another search."
                  : "Import a local file to rebuild this device's study library."
              }
              action={
                modules.length ? (
                  <Button variant="outline" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button asChild>
                    <Link href="/import">Import sample material</Link>
                  </Button>
                )
              }
            />
          )}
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
              description="Try another search or create a reviewer from a module."
              action={
                <Button variant="outline" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              }
            />
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(renameId)} onOpenChange={(open) => !open && setRenameId(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename sample module</DialogTitle>
            <DialogDescription>
              This name is saved in the local database on this device.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label="Module name"
            aria-invalid={!parsedName.success}
          />
          {!parsedName.success ? (
            <p role="alert" className="text-sm font-bold text-error-ink">
              Use 1 to 80 characters.
            </p>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameId(undefined)}>
              Cancel
            </Button>
            <Button
              disabled={!parsedName.success || busy}
              onClick={() => void saveName().catch(() => undefined)}
            >
              Save sample name
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => !open && setDeleteId(undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this sample module?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the module, stored documents, reviewers, attempts, answers,
              and related jobs from this browser.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={() => {
                if (deleteId) void deleteModule(deleteId).catch(() => undefined);
                setDeleteId(undefined);
              }}
            >
              Delete sample module
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
