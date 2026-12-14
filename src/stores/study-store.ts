"use client";

import { create } from "zustand";
import { getDatabase } from "@/lib/db/database";
import {
  commitAnswer,
  completeAttempt,
  createAttempt,
  createMistakeAttempt,
  createRetake,
  setAttemptCursor,
} from "@/domain/quiz-engine";
import type {
  AnswerSelection,
  CapabilitySnapshot,
  GenerationJob,
  ModuleRecord,
  Question,
  QuizAttempt,
  ReviewerConfig,
  ReviewerDetail,
  ReviewerSummary,
} from "@/domain/study";
import {
  capabilityService,
  generationJobRepository,
  generationService,
  settingsRepository,
  studyRepository,
} from "@/services/local";

const defaultConfig: ReviewerConfig = {
  questionCount: 50,
  questionTypes: ["mcq", "multi_select", "matching", "true_false"],
  difficulty: "mixed",
};

const defaultCapabilities: CapabilitySnapshot = {
  offlinePractice: "ready",
  localGeneration: "not_prepared",
  documentParsing: "not_prepared",
  ocr: "not_prepared",
};

type StudyState = {
  initialized: boolean;
  busy: boolean;
  modules: ModuleRecord[];
  reviewers: ReviewerSummary[];
  reviewerDetails: Record<string, ReviewerDetail>;
  attempts: Record<string, QuizAttempt>;
  config: ReviewerConfig;
  activeModuleId?: string;
  generationJob?: GenerationJob;
  capabilities: CapabilitySnapshot;
  error?: string;
  initialize: () => Promise<void>;
  renameModule: (id: string, title: string) => Promise<void>;
  deleteModule: (id: string) => Promise<void>;
  deleteAttempt: (id: string) => Promise<void>;
  clearAllData: () => Promise<void>;
  loadReviewer: (id: string) => Promise<ReviewerDetail | undefined>;
  updateQuestion: (reviewerId: string, question: Question) => Promise<void>;
  deleteQuestion: (reviewerId: string, questionId: string) => Promise<void>;
  saveConfig: (config: ReviewerConfig, moduleId: string) => Promise<void>;
  reload: () => Promise<void>;
  ensureAttempt: (id: string) => Promise<QuizAttempt>;
  commitAttemptAnswer: (
    attemptId: string,
    questionId: string,
    selection: AnswerSelection,
  ) => Promise<void>;
  moveAttemptCursor: (attemptId: string, cursor: number) => Promise<void>;
  finishAttempt: (attemptId: string) => Promise<void>;
  startGeneration: () => Promise<void>;
  advanceGeneration: () => Promise<void>;
  cancelGeneration: () => Promise<void>;
  retryGeneration: () => Promise<void>;
  acceptPartialGeneration: () => Promise<void>;
};

export const useStudyStore = create<StudyState>((set, get) => ({
  initialized: false,
  busy: false,
  modules: [],
  reviewers: [],
  reviewerDetails: {},
  attempts: {},
  config: defaultConfig,
  capabilities: defaultCapabilities,

  initialize: async () => {
    if (get().initialized) return;
    set({ busy: true, error: undefined });
    try {
      const [modules, reviewers, capabilities, savedAttempts, savedConfig, jobs] =
        await Promise.all([
          studyRepository.listModules(),
          studyRepository.listReviewers(),
          capabilityService.getSnapshot(),
          studyRepository.listAttempts(),
          settingsRepository.get<ReviewerConfig>("reviewer-config"),
          generationJobRepository.list(),
        ]);
      const attempts: Record<string, QuizAttempt> = {};
      savedAttempts.forEach((attempt) => {
        attempts[attempt.id] = attempt;
      });
      set({
        modules,
        reviewers,
        capabilities,
        attempts,
        config: savedConfig ?? get().config,
        generationJob: jobs[0],
        initialized: true,
        busy: false,
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Unable to load local data",
        busy: false,
      });
    }
  },

  reload: async () => {
    set({ initialized: false });
    await get().initialize();
  },

  renameModule: async (id, title) => {
    set({ busy: true, error: undefined });
    try {
      const previousTitle = get().modules.find((item) => item.id === id)?.title;
      const moduleRecord = await studyRepository.renameModule(id, title);
      set((state) => ({
        modules: state.modules.map((item) => (item.id === id ? moduleRecord : item)),
        reviewers: state.reviewers.map((item) =>
          item.moduleTitle === previousTitle ? { ...item, moduleTitle: moduleRecord.title } : item,
        ),
        busy: false,
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Unable to rename module",
        busy: false,
      });
      throw error;
    }
  },

  deleteModule: async (id) => {
    set({ busy: true, error: undefined });
    try {
      await studyRepository.deleteModule(id);
      set((state) => ({
        modules: state.modules.filter((item) => item.id !== id),
        reviewers: [],
        busy: false,
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Unable to delete this local module",
        busy: false,
      });
      throw error;
    }
  },

  deleteAttempt: async (id) => {
    set({ busy: true, error: undefined });
    try {
      await studyRepository.deleteAttempt(id);
      set((state) => {
        const nextAttempts = { ...state.attempts };
        delete nextAttempts[id];
        return { attempts: nextAttempts, busy: false };
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Unable to delete this quiz attempt",
        busy: false,
      });
      throw error;
    }
  },

  clearAllData: async () => {
    set({ busy: true, error: undefined });
    try {
      const db = getDatabase();
      await db.transaction(
        "rw",
        [
          db.modules,
          db.documents,
          db.chunks,
          db.reviewers,
          db.questionRevisions,
          db.attempts,
          db.answers,
          db.jobs,
          db.settings,
        ],
        async () => {
          await Promise.all([
            db.modules.clear(),
            db.documents.clear(),
            db.chunks.clear(),
            db.reviewers.clear(),
            db.questionRevisions.clear(),
            db.attempts.clear(),
            db.answers.clear(),
            db.jobs.clear(),
            db.settings.clear(),
          ]);
        },
      );
      set({
        modules: [],
        reviewers: [],
        reviewerDetails: {},
        attempts: {},
        config: defaultConfig,
        activeModuleId: undefined,
        generationJob: undefined,
        busy: false,
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Unable to clear local data",
        busy: false,
      });
      throw error;
    }
  },

  loadReviewer: async (id) => {
    const existing = get().reviewerDetails[id];
    if (existing) return existing;
    const reviewer = await studyRepository.getReviewer(id);
    if (reviewer) {
      set((state) => ({ reviewerDetails: { ...state.reviewerDetails, [id]: reviewer } }));
    }
    return reviewer;
  },

  updateQuestion: async (reviewerId, question) => {
    const revision = await studyRepository.updateQuestion(reviewerId, question);
    set((state) => {
      const reviewer = state.reviewerDetails[reviewerId];
      if (!reviewer) return state;
      return {
        reviewerDetails: {
          ...state.reviewerDetails,
          [reviewerId]: {
            ...reviewer,
            questions: reviewer.questions.map((item) =>
              item.id === revision.id ? revision : item,
            ),
          },
        },
      };
    });
  },

  deleteQuestion: async (reviewerId, questionId) => {
    await studyRepository.deleteQuestion(reviewerId, questionId);
    set((state) => {
      const reviewer = state.reviewerDetails[reviewerId];
      if (!reviewer) return state;
      return {
        reviewerDetails: {
          ...state.reviewerDetails,
          [reviewerId]: {
            ...reviewer,
            questions: reviewer.questions.filter((item) => item.id !== questionId),
          },
        },
      };
    });
  },

  saveConfig: async (config, moduleId) => {
    const saved = structuredClone(config);
    set({ config: saved, activeModuleId: moduleId, generationJob: undefined });
    await settingsRepository.set("reviewer-config", saved);
  },

  ensureAttempt: async (id) => {
    const existing = get().attempts[id];
    if (existing) return existing;
    const saved = await studyRepository.getAttempt(id);
    if (saved) {
      set((state) => ({ attempts: { ...state.attempts, [id]: saved } }));
      return saved;
    }
    const sourceId = id.startsWith("retake-")
      ? id.slice("retake-".length)
      : id.startsWith("mistakes-")
        ? id.slice("mistakes-".length)
        : undefined;
    let attempt: QuizAttempt;
    if (sourceId) {
      const source = get().attempts[sourceId] ?? (await studyRepository.getAttempt(sourceId));
      if (!source) throw new Error("The original quiz attempt could not be found.");
      attempt = id.startsWith("mistakes-")
        ? createMistakeAttempt(source, id)
        : createRetake(source, id);
    } else {
      const reviewer = await studyRepository.getReviewer(id);
      if (!reviewer || !reviewer.questions.length)
        throw new Error("This reviewer has no questions yet.");
      if (reviewer.questions.some((question) => question.type === "essay")) {
        throw new Error(
          "This reviewer includes essay questions that require manual scoring. Open the reviewer to study the complete question set.",
        );
      }
      attempt = createAttempt({
        id,
        reviewerId: reviewer.id,
        reviewerTitle: reviewer.title,
        questions: reviewer.questions,
      });
    }
    await studyRepository.saveAttempt(attempt);
    set((state) => ({ attempts: { ...state.attempts, [id]: attempt } }));
    return attempt;
  },

  commitAttemptAnswer: async (attemptId, questionId, selection) => {
    const attempt = get().attempts[attemptId];
    if (!attempt) throw new Error("Attempt not loaded");
    const next = commitAnswer(attempt, questionId, selection);
    await studyRepository.saveAttempt(next);
    set((state) => ({ attempts: { ...state.attempts, [attemptId]: next } }));
  },

  moveAttemptCursor: async (attemptId, cursor) => {
    const attempt = get().attempts[attemptId];
    if (!attempt) throw new Error("Attempt not loaded");
    const next = setAttemptCursor(attempt, cursor);
    await studyRepository.saveAttempt(next);
    set((state) => ({ attempts: { ...state.attempts, [attemptId]: next } }));
  },

  finishAttempt: async (attemptId) => {
    const attempt = get().attempts[attemptId];
    if (!attempt) throw new Error("Attempt not loaded");
    const next = completeAttempt(attempt);
    await studyRepository.saveAttempt(next);
    set((state) => ({ attempts: { ...state.attempts, [attemptId]: next } }));
  },

  startGeneration: async () => {
    set({ busy: true, error: undefined });
    try {
      const moduleId = get().activeModuleId;
      if (!moduleId) throw new Error("Choose a module before generating a reviewer.");
      const generationJob = await generationService.start(get().config, moduleId);
      set({ generationJob, busy: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Local generation could not start.",
        busy: false,
      });
    }
  },
  advanceGeneration: async () => {
    const job = get().generationJob;
    if (!job || job.status !== "running") return;
    try {
      const next = await generationService.advance(job);
      const currentStatus = get().generationJob?.status;
      if (currentStatus === "cancelled" || currentStatus === "partial") return;
      set({ generationJob: next, error: undefined });
    } catch (error) {
      const currentStatus = get().generationJob?.status;
      if (currentStatus === "cancelled" || currentStatus === "partial") return;
      const message = error instanceof Error ? error.message : "Local generation failed.";
      set({ generationJob: await generationService.fail(job, message), error: message });
    }
  },
  cancelGeneration: async () => {
    const job = get().generationJob;
    if (!job) return;
    set({ generationJob: await generationService.cancel(job) });
  },
  retryGeneration: async () => {
    const job = get().generationJob;
    if (!job) return;
    set({ generationJob: await generationService.retry(job) });
  },
  acceptPartialGeneration: async () => {
    const job = get().generationJob;
    if (!job) return;
    set({ generationJob: await generationService.acceptPartial(job) });
  },
}));
