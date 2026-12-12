"use client";

import { create } from "zustand";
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
import { demoModule, demoQuestions, demoReviewers } from "@/fixtures/study-demo";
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
  mode: "smart",
  onlineConsent: false,
};

const defaultCapabilities: CapabilitySnapshot = {
  offlinePractice: "ready",
  offlineGeneration: "unsupported",
  documentParsing: "not_prepared",
  ocr: "not_prepared",
  onlineGeneration: "unavailable",
};

const initialModule: ModuleRecord = {
  id: demoModule.id,
  title: demoModule.title,
  description: demoModule.description,
  documentCount: demoModule.documents.length,
  topicCount: demoModule.topics.length,
  updatedLabel: "Today",
};

function historicalAttempt() {
  let attempt = createAttempt({
    id: "result-42",
    reviewerId: "networking-50",
    reviewerTitle: "Networking Midterm Review",
    questions: demoQuestions,
    createdAt: "2026-12-12T08:00:00.000Z",
  });
  attempt = commitAnswer(attempt, demoQuestions[0].id, "dns", "2026-12-12T08:01:00.000Z");
  attempt = commitAnswer(
    attempt,
    demoQuestions[1].id,
    demoQuestions[1].type === "multi_select" ? demoQuestions[1].correctOptionIds : [],
    "2026-12-12T08:02:00.000Z",
  );
  attempt = commitAnswer(
    attempt,
    demoQuestions[2].id,
    demoQuestions[2].type === "matching" ? demoQuestions[2].correctPairs : {},
    "2026-12-12T08:03:00.000Z",
  );
  attempt = commitAnswer(attempt, demoQuestions[3].id, "false", "2026-12-12T08:04:00.000Z");
  return completeAttempt(attempt, "2026-12-12T08:05:00.000Z");
}

type StudyState = {
  initialized: boolean;
  busy: boolean;
  modules: ModuleRecord[];
  reviewers: ReviewerSummary[];
  reviewerDetails: Record<string, ReviewerDetail>;
  attempts: Record<string, QuizAttempt>;
  config: ReviewerConfig;
  generationJob?: GenerationJob;
  capabilities: CapabilitySnapshot;
  error?: string;
  initialize: () => Promise<void>;
  renameModule: (id: string, title: string) => Promise<void>;
  deleteModule: (id: string) => Promise<void>;
  loadReviewer: (id: string) => Promise<ReviewerDetail | undefined>;
  updateQuestion: (reviewerId: string, question: Question) => Promise<void>;
  deleteQuestion: (reviewerId: string, questionId: string) => Promise<void>;
  saveConfig: (config: ReviewerConfig) => Promise<void>;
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
  failGeneration: () => Promise<void>;
  cancelGeneration: () => Promise<void>;
  retryGeneration: () => Promise<void>;
  acceptPartialGeneration: () => Promise<void>;
};

export const useStudyStore = create<StudyState>((set, get) => ({
  initialized: false,
  busy: false,
  modules: [initialModule],
  reviewers: demoReviewers,
  reviewerDetails: {},
  attempts: {},
  config: defaultConfig,
  capabilities: defaultCapabilities,

  initialize: async () => {
    if (get().initialized) return;
    set({ busy: true, error: undefined });
    try {
      await studyRepository.seedIfEmpty();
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
        error: error instanceof Error ? error.message : "Unable to load sample data",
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

  saveConfig: async (config) => {
    const saved = structuredClone(config);
    set({ config: saved, generationJob: undefined });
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
        : "result-42";
    const source =
      get().attempts[sourceId] ??
      (await studyRepository.getAttempt(sourceId)) ??
      get().attempts["result-42"] ??
      (await studyRepository.getAttempt("result-42")) ??
      historicalAttempt();
    const attempt = id.startsWith("mistakes-")
      ? createMistakeAttempt(source, id)
      : id.startsWith("retake-")
        ? createRetake(source, id)
        : createAttempt({
            id,
            reviewerId: "networking-50",
            reviewerTitle: "Networking Midterm Review",
            questions: demoQuestions,
          });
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
    const generationJob = await generationService.start(get().config);
    set({ generationJob });
  },
  advanceGeneration: async () => {
    const job = get().generationJob;
    if (!job) return;
    set({ generationJob: await generationService.advance(job) });
  },
  failGeneration: async () => {
    const job = get().generationJob;
    if (!job) return;
    set({
      generationJob: await generationService.fail(
        job,
        "The mock adapter could not validate the current batch.",
      ),
    });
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
