import type { GeneratedStory } from "@workspace/api-client-react";

export interface PersistedStory extends GeneratedStory {
  id: string;
  createdAt: string;
  language?: string;
}

export interface ScoreEntry {
  studentName: string;
  storyTitle: string;
  correctAnswers: number;
  totalScenes: number;
  hintsUsed: number;
  masteryScore: number;
  completedAt: string;
}

export interface ReportData {
  studentName: string;
  correctAnswers: number;
  totalScenes: number;
  hintsUsed: number;
  masteryScore: number;
  completedConcepts: string[];
  weakConcepts: string[];
}

export const StorageKeys = {
  STORIES: "storylearn_stories",
  ACTIVE_STORY: "activeStory",
  SCORES: "storylearn_scores",
  LATEST_REPORT: "storylearn_latestReport",
};

export const getStories = (): PersistedStory[] => {
  const data = localStorage.getItem(StorageKeys.STORIES);
  return data ? JSON.parse(data) : [];
};

export const saveStory = (story: GeneratedStory & { language?: string }): PersistedStory => {
  const stories = getStories();
  const newStory: PersistedStory = {
    ...story,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(StorageKeys.STORIES, JSON.stringify([newStory, ...stories]));
  return newStory;
};

export const getActiveStory = (): PersistedStory | null => {
  const data = localStorage.getItem(StorageKeys.ACTIVE_STORY);
  return data ? JSON.parse(data) : null;
};

export const setActiveStory = (story: PersistedStory) => {
  localStorage.setItem(StorageKeys.ACTIVE_STORY, JSON.stringify(story));
};

export const getScores = (): ScoreEntry[] => {
  const data = localStorage.getItem(StorageKeys.SCORES);
  return data ? JSON.parse(data) : [];
};

export const saveScore = (score: ScoreEntry) => {
  const scores = getScores();
  localStorage.setItem(
    StorageKeys.SCORES,
    JSON.stringify(
      [...scores, score].sort((a, b) => b.masteryScore - a.masteryScore),
    ),
  );
};

export const getStudentRank = (studentName: string, masteryScore: number): number => {
  const scores = getScores();
  const rank = scores.findIndex(
    (s) => s.studentName === studentName && s.masteryScore === masteryScore,
  );
  return rank >= 0 ? rank + 1 : scores.length;
};

export const getLatestReport = (): ReportData | null => {
  const data = localStorage.getItem(StorageKeys.LATEST_REPORT);
  return data ? JSON.parse(data) : null;
};

export const setLatestReport = (report: ReportData) => {
  localStorage.setItem(StorageKeys.LATEST_REPORT, JSON.stringify(report));
};
