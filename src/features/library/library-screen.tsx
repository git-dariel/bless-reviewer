"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  FilePlus2,
  LibraryBig,
  MoreHorizontal,
  Pencil,
  Play,
  Search,
  Trash2,
} from "lucide-react";
import { PageHeading, StatePanel } from "@/components/shared/page-primitives";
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
import { scoreAttempt } from "@/domain/quiz-engine";
import { moduleNameSchema } from "@/domain/schemas";
import { useStudyStore } from "@/stores/study-store";

export function LibraryScreen() {
  const modules = useStudyStore((state) => state.modules);
  const allReviewers = useStudyStore((state) => state.reviewers);
  const attemptsMap = useStudyStore((state) => state.attempts);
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
  const attemptList = useMemo(
    () =>
      Object.values(attemptsMap)
        .filter((attempt) => attempt.reviewerTitle.toLowerCase().includes(normalizedQuery))
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [attemptsMap, normalizedQuery],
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
        title="Library"
        actions={
          <Button asChild>
            <Link href="/">
              <FilePlus2 /> Create reviewer
            </Link>
          </Button>
        }
      />
      <div className="relative mb-5 max-w-lg">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search reviewers and modules"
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
      <Tabs defaultValue="reviewers">
        <TabsList className="mb-5 h-auto flex-wrap">
          <TabsTrigger value="reviewers">Reviewers ({allReviewers.length})</TabsTrigger>
          <TabsTrigger value="history">
            Study history ({Object.keys(attemptsMap).length})
          </TabsTrigger>
          <TabsTrigger value="modules">Source modules ({modules.length})</TabsTrigger>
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
              title={modules.length ? "No modules found" : "Your library is empty"}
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
                    <Link href="/import?workflow=existing-reviewer">Import reviewer</Link>
                  </Button>
                )
              }
            />
          )}
        </TabsContent>
        <TabsContent value="history">
          {attemptList.length ? (
            <div className="space-y-3">
              {attemptList.map((attempt) => {
                const score = scoreAttempt(attempt);
                const inProgress = attempt.status === "in_progress";
                return (
                  <div
                    key={attempt.id}
                    className="flex w-full min-w-0 items-center gap-3 rounded-xl border bg-card p-3 sm:p-4"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
                      <Clock3 className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="line-clamp-2 break-words font-heading font-semibold leading-snug">
                        {attempt.reviewerTitle}
                      </h2>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {inProgress
                          ? `${Object.keys(attempt.answers).length} of ${attempt.questions.length} answered · In progress`
                          : `${score.correct}/${score.total} correct · ${new Date(attempt.createdAt).toLocaleDateString()}`}
                      </p>
                    </div>
                    {!inProgress ? (
                      <span className="hidden shrink-0 rounded-full bg-sage-soft px-3 py-1 text-sm font-semibold text-success-ink sm:inline-flex">
                        {score.percentage}%
                      </span>
                    ) : null}
                    <Button variant="outline" size="sm" className="shrink-0" asChild>
                      <Link
                        href={
                          inProgress ? `/quiz/${attempt.reviewerId}` : `/results/${attempt.id}`
                        }
                      >
                        {inProgress ? (
                          <>
                            <Play /> Resume
                          </>
                        ) : (
                          <>
                            Results <ArrowRight />
                          </>
                        )}
                      </Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          ) : (
            <StatePanel
              title={
                Object.keys(attemptsMap).length ? "No attempts found" : "No study history yet"
              }
              description={
                Object.keys(attemptsMap).length
                  ? "Try another search."
                  : "Complete or start a quiz from any reviewer and your attempts will appear here."
              }
              action={
                Object.keys(attemptsMap).length ? (
                  <Button variant="outline" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button asChild>
                    <Link href="/">Create reviewer</Link>
                  </Button>
                )
              }
            />
          )}
        </TabsContent>
        <TabsContent value="reviewers">
          {reviewers.length ? (
            <div className="space-y-3">
              {reviewers.map((item) => (
                <div
                  key={item.id}
                  className="flex w-full min-w-0 items-center gap-3 rounded-xl border bg-card p-3 sm:p-4"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-pink-ink">
                    <LibraryBig className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="line-clamp-2 break-words font-heading font-semibold leading-snug">
                      {item.title}
                    </h2>
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {item.questionCount} questions · {item.moduleTitle}
                    </p>
                  </div>
                  {item.latestScore !== undefined ? (
                    <span className="hidden shrink-0 rounded-full bg-sage-soft px-3 py-1 text-sm font-semibold text-success-ink sm:inline-flex">
                      {item.latestScore}%
                    </span>
                  ) : null}
                  <Button variant="outline" size="sm" className="shrink-0" asChild>
                    <Link href={`/reviewers/${item.id}`}>
                      Open <ArrowRight />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <StatePanel
              title={allReviewers.length ? "No reviewers found" : "No reviewers saved yet"}
              description={
                allReviewers.length
                  ? "Try another search."
                  : "Create or import a reviewer, then it will appear here."
              }
              action={
                allReviewers.length ? (
                  <Button variant="outline" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button asChild>
                    <Link href="/">Create reviewer</Link>
                  </Button>
                )
              }
            />
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(renameId)} onOpenChange={(open) => !open && setRenameId(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename module</DialogTitle>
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
              Save name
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
            <AlertDialogTitle>Delete this module?</AlertDialogTitle>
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
              Delete module
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
