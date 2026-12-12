"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpenText, FileText, PencilLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { DemoBadge, PageHeading } from "@/components/study/shared";
import { demoModule } from "@/fixtures/study-demo";
import type { DocumentEntity } from "@/domain/local-data";
import { documentRepository } from "@/services/local";
import { useStudyStore } from "@/stores/study-store";

const sampleText =
  "The OSI model separates network communication into seven conceptual layers. At the transport layer, TCP provides reliable and ordered delivery while UDP offers connectionless datagrams. DNS resolves domain names to IP addresses, while DHCP dynamically leases network configuration to clients.";
export function ModuleScreen() {
  const moduleRecord = useStudyStore((state) =>
    state.modules.find((item) => item.id === demoModule.id),
  );
  const [text, setText] = useState(sampleText);
  const [editing, setEditing] = useState(false);
  const [documents, setDocuments] = useState<DocumentEntity[]>([]);
  useEffect(() => {
    void documentRepository.listByModule(demoModule.id).then(setDocuments);
  }, []);
  return (
    <div>
      <PageHeading
        eyebrow="Sample module"
        title={moduleRecord?.title ?? demoModule.title}
        description={moduleRecord?.description ?? demoModule.description}
        actions={
          <>
            <DemoBadge />
            <Button asChild>
              <Link href="/reviewers/new">Create reviewer</Link>
            </Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.3fr_.7fr]">
        <Card className="border-0 soft-shadow">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BookOpenText className="size-5 text-pink-ink" /> Source preview
            </CardTitle>
            <Button variant="outline" size="sm" onClick={() => setEditing(!editing)}>
              <PencilLine /> {editing ? "Done editing" : "Edit sample text"}
            </Button>
          </CardHeader>
          <CardContent>
            {editing ? (
              <>
                <Textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  className="min-h-72 leading-7"
                  aria-label="Sample extracted text"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Changes are temporary and reset when the page reloads.
                </p>
              </>
            ) : (
              <div className="min-h-72 rounded-xl bg-muted/70 p-5 leading-8">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Page 12 · Network services
                </p>
                {text}
              </div>
            )}
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(documents.length ? documents : demoModule.documents).map((document) => (
                <div key={document.id} className="flex items-center gap-3 rounded-xl border p-3">
                  <FileText className="size-5 text-pink-ink" />
                  <div>
                    <p className="text-sm font-bold">{document.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {"size" in document
                        ? `${formatBytes(document.size)} · stored locally`
                        : `${document.meta} · sample`}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Topic summary</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {demoModule.topics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-full bg-sage-soft px-3 py-1.5 text-sm font-bold text-success-ink"
                >
                  {topic}
                </span>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
