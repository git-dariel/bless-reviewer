import type {
  DocumentRepository,
  GenerationService,
  StudyRepository,
} from "@/application/contracts";
import { reviewerConfigSchema } from "@/domain/schemas";
import type { GenerationJob, ReviewerConfig } from "@/domain/study";
import { ReviewerEngine } from "@/engines/reviewer";
import { DATABASE_VERSION } from "@/lib/db/database";

const BATCH_SIZE = 10;

export class LocalGenerationService implements GenerationService {
  private active = false;
  private readonly engine = new ReviewerEngine();

  constructor(
    private readonly documents: DocumentRepository,
    private readonly study: StudyRepository,
  ) {}

  private async loadSource(moduleId: string) {
    const documents = (await this.documents.listByModule(moduleId)).filter(
      (document) => document.extractionStatus === "completed",
    );
    const chunks = (
      await Promise.all(
        documents.map(async (document) =>
          (await this.documents.listChunks(document.id)).map((chunk) => ({
            id: chunk.id,
            text: chunk.text,
            location: chunk.pageOrSection,
            documentId: document.id,
            documentName: document.name,
          })),
        ),
      )
    )
      .flat()
      .filter((chunk) => chunk.text.trim().length >= 20);
    return { documents, chunks };
  }

  async start(config: ReviewerConfig, moduleId: string): Promise<GenerationJob> {
    if (this.active) throw new Error("Another reviewer preparation job is already running.");
    const parsed = reviewerConfigSchema.safeParse(config);
    if (!parsed.success)
      throw new Error(parsed.error.issues[0]?.message ?? "Invalid reviewer configuration.");
    if (!(await this.study.listModules()).some((module) => module.id === moduleId))
      throw new Error("The selected study module could not be found in local storage.");
    const { chunks } = await this.loadSource(moduleId);
    if (!chunks.length)
      throw new Error("No processed source chunks are available for reviewer preparation.");
    return {
      id: crypto.randomUUID(),
      status: "running",
      targetCount: config.questionCount,
      completedCount: 0,
      batch: 0,
      totalBatches: Math.max(1, Math.ceil(config.questionCount / BATCH_SIZE)),
      moduleId,
      stage: "Analyzing learning content",
      validatedQuestions: [],
      warnings: [],
      config,
    };
  }

  async advance(job: GenerationJob): Promise<GenerationJob> {
    if (job.status !== "running") return job;
    if (this.active) throw new Error("Another reviewer preparation job is already running.");
    this.active = true;
    try {
      const { documents, chunks } = await this.loadSource(job.moduleId);
      const byDocument = new Map(documents.map((document) => [document.id, document]));
      const inputs = [...new Set(chunks.map((chunk) => chunk.documentId))].map((documentId) => ({
        documentId,
        documentName: byDocument.get(documentId)?.name ?? "Imported document",
        text: chunks
          .filter((chunk) => chunk.documentId === documentId)
          .map((chunk) => chunk.text)
          .join("\n"),
        chunks: chunks
          .filter((chunk) => chunk.documentId === documentId)
          .map((chunk) => ({ id: chunk.id, text: chunk.text, location: chunk.location })),
      }));
      const constructed = inputs.flatMap((input) =>
        this.engine.construct(input, job.config.questionTypes, job.config.difficulty),
      );
      const unique = [
        ...new Map(constructed.map((question) => [question.id, question])).values(),
      ].filter(
        (question) => !job.validatedQuestions.some((existing) => existing.id === question.id),
      );
      const nextQuestions = [
        ...job.validatedQuestions,
        ...unique.slice(0, Math.min(BATCH_SIZE, job.targetCount - job.completedCount)),
      ];
      const completed = nextQuestions.length >= job.targetCount;
      const exhausted = unique.length === 0 || job.batch + 1 >= job.totalBatches;
      const status = completed
        ? "completed"
        : exhausted
          ? nextQuestions.length
            ? "partial"
            : "failed"
          : "running";
      const warning =
        exhausted && !completed
          ? `The source supports ${nextQuestions.length} validated questions for the selected types. No filler questions were created.`
          : undefined;
      const next: GenerationJob = {
        ...job,
        batch: job.batch + 1,
        completedCount: nextQuestions.length,
        validatedQuestions: nextQuestions,
        status,
        stage: completed
          ? "Reviewer ready"
          : status === "running"
            ? "Constructing source-supported questions"
            : "Reviewer preparation finished with limitations",
        warnings: warning ? [...job.warnings, warning] : job.warnings,
        error:
          status === "failed"
            ? "No reliable questions could be constructed from the available source relationships. Try multiple choice or true/false, add clearer definitions, or use Reviewer Prompt Builder."
            : undefined,
      };
      if (status === "completed") await this.saveReviewer(next);
      return next;
    } finally {
      this.active = false;
    }
  }

  private async saveReviewer(job: GenerationJob) {
    if (job.reviewerId) return;
    const id = `reviewer-${job.id}`;
    const now = new Date().toISOString();
    await this.study.createReviewer(
      {
        id,
        moduleId: job.moduleId,
        title: `Reviewer · ${job.validatedQuestions.length} questions`,
        config: { ...job.config, questionCount: job.validatedQuestions.length },
        questionRevisionIds: job.validatedQuestions.map((question) => question.revisionId),
        createdAt: now,
        updatedAt: now,
        schemaVersion: DATABASE_VERSION,
      },
      job.validatedQuestions,
    );
    job.reviewerId = id;
  }

  async fail(job: GenerationJob, message: string) {
    return {
      ...job,
      status: "failed" as const,
      stage: "Reviewer preparation failed",
      error: message,
    };
  }
  async cancel(job: GenerationJob) {
    this.active = false;
    return {
      ...job,
      status: job.completedCount ? ("partial" as const) : ("cancelled" as const),
      stage: "Cancelled",
    };
  }
  async retry(job: GenerationJob) {
    return {
      ...job,
      status: "running" as const,
      stage: "Retrying reviewer preparation",
      error: undefined,
      totalBatches: Math.max(job.totalBatches, job.batch + 1),
    };
  }
  async acceptPartial(job: GenerationJob) {
    if (!job.validatedQuestions.length)
      throw new Error("No validated questions are available to keep.");
    const next = {
      ...job,
      status: "completed" as const,
      targetCount: job.validatedQuestions.length,
      stage: "Partial reviewer saved",
    };
    await this.saveReviewer(next);
    return next;
  }
}
