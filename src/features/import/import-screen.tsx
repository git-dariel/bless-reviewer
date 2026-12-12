"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, FileText, Image as ImageIcon, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DemoBadge, PageHeading } from "@/components/study/shared";
import { DATABASE_VERSION } from "@/lib/db/database";
import { documentRepository, studyRepository } from "@/services/local";

type QueueFile = {
  id: string;
  name: string;
  size: string;
  valid: boolean;
  file?: File;
  error?: string;
};
const initialFiles: QueueFile[] = [
  { id: "file-pdf", name: "Week 3 - Network Layers.pdf", size: "4.8 MB", valid: true },
  { id: "file-img", name: "whiteboard-photo.heic", size: "2.1 MB", valid: false },
];

export function ImportScreen() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState(initialFiles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  function addFiles(selected: FileList | null) {
    if (!selected) return;
    const allowed = new Set(["pdf", "docx", "png", "jpg", "jpeg", "txt"]);
    const incoming = Array.from(selected).map((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      const typeValid = allowed.has(extension);
      const sizeValid = file.size <= 25 * 1024 * 1024;
      return {
        id: globalThis.crypto.randomUUID(),
        name: file.name,
        size: formatBytes(file.size),
        valid: typeValid && sizeValid,
        file,
        error: !typeValid
          ? "Use PDF, DOCX, PNG, JPEG, or TXT."
          : !sizeValid
            ? "This file exceeds the 25 MB local-storage limit."
            : undefined,
      };
    });
    setFiles((current) => [...current.filter((item) => item.file), ...incoming]);
  }

  async function storeFiles() {
    const selected = files.filter((item) => item.valid && item.file);
    if (!selected.length) {
      router.push("/import/process");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await studyRepository.seedIfEmpty();
      const timestamp = new Date().toISOString();
      await Promise.all(
        selected.map(({ id, file }) =>
          documentRepository.create({
            id,
            moduleId: "networking-fundamentals",
            name: file!.name,
            mime: file!.type || "application/octet-stream",
            size: file!.size,
            blob: file!,
            extractionStatus: "stored",
            createdAt: timestamp,
            updatedAt: timestamp,
            schemaVersion: DATABASE_VERSION,
          }),
        ),
      );
      router.push("/import/process");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The files could not be stored locally.");
      setBusy(false);
    }
  }
  return (
    <div>
      <PageHeading
        eyebrow="Step 1 of 3"
        title="Import study materials"
        description="Choose one or more files for a single module. Selected files stay in this browser; extraction remains a Phase 04 mock."
        actions={<DemoBadge />}
      />
      <Card className="border-2 border-dashed border-primary/70 bg-blush/35">
        <CardContent className="grid min-h-60 place-items-center p-6 text-center">
          <div>
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <UploadCloud />
            </span>
            <h2 className="mt-4 text-xl font-bold">Drop files here, or choose from your device</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              PDF, DOCX, PNG, JPEG, or TXT · up to 25 MB each in the future workflow
            </p>
            <input
              ref={inputRef}
              type="file"
              multiple
              className="sr-only"
              aria-label="Choose study files"
              onChange={(event) => addFiles(event.target.files)}
            />
            <Button className="mt-5" onClick={() => inputRef.current?.click()}>
              Choose files
            </Button>
          </div>
        </CardContent>
      </Card>
      <section className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">File queue</h2>
          <span className="text-sm text-muted-foreground">{files.length} files · sample only</span>
        </div>
        <div className="space-y-3">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex min-h-20 items-center gap-4 rounded-2xl border bg-card p-4"
            >
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-xl ${file.valid ? "bg-blush text-pink-ink" : "bg-error-soft text-error-ink"}`}
              >
                {file.name.endsWith(".heic") ? <ImageIcon /> : <FileText />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{file.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{file.size}</p>
                {!file.valid ? (
                  <p className="mt-1 flex items-center gap-1 text-xs font-bold text-error-ink">
                    <AlertCircle className="size-3.5" />{" "}
                    {file.error ?? "HEIC support is not guaranteed. Convert to JPEG or PNG."}
                  </p>
                ) : null}
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${file.name}`}
                onClick={() => setFiles(files.filter((item) => item.id !== file.id))}
              >
                <X />
              </Button>
            </div>
          ))}
        </div>
      </section>
      {error ? (
        <p
          className="mt-4 rounded-xl bg-error-soft p-3 text-sm font-bold text-error-ink"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href="/">Cancel</Link>
        </Button>
        <Button
          disabled={busy || !files.some((file) => file.valid)}
          onClick={() => void storeFiles()}
        >
          {busy
            ? "Saving locally…"
            : `Import ${files.filter((file) => file.valid).length} valid file${files.filter((file) => file.valid).length === 1 ? "" : "s"}`}
        </Button>
      </div>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
