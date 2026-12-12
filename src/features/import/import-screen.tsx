"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, FileText, Image as ImageIcon, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DemoBadge, PageHeading } from "@/components/study/shared";

type QueueFile = { id: string; name: string; size: string; valid: boolean };
const initialFiles: QueueFile[] = [
  { id: "file-pdf", name: "Week 3 - Network Layers.pdf", size: "4.8 MB", valid: true },
  { id: "file-img", name: "whiteboard-photo.heic", size: "2.1 MB", valid: false },
];

export function ImportScreen() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState(initialFiles);
  function addMockFile() {
    if (!files.some((file) => file.id === "file-txt"))
      setFiles([
        ...files,
        { id: "file-txt", name: "TCP and UDP Notes.txt", size: "12 KB", valid: true },
      ]);
  }
  return (
    <div>
      <PageHeading
        eyebrow="Step 1 of 3"
        title="Import study materials"
        description="Choose one or more files for a single module. No file is read, stored, or uploaded in this UI-only phase."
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
              onChange={addMockFile}
            />
            <Button className="mt-5" onClick={() => inputRef.current?.click()}>
              Choose sample files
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
                    <AlertCircle className="size-3.5" /> HEIC support is not guaranteed. Convert to
                    JPEG or PNG.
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
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href="/">Cancel</Link>
        </Button>
        <Button asChild disabled={!files.some((file) => file.valid)}>
          <Link href="/import/process">
            Import {files.filter((file) => file.valid).length} valid file
            {files.filter((file) => file.valid).length === 1 ? "" : "s"}
          </Link>
        </Button>
      </div>
    </div>
  );
}
