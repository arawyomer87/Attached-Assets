import type { GeneratedStory } from "@workspace/api-client-react";

export interface ScoreEntry {
  studentName: string;
  storyTitle: string;
  correctAnswers: number;
  totalScenes: number;
  hintsUsed: number;
  masteryScore: number; // percentage
  completedAt: string; // ISO string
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

export const getStories = (): GeneratedStory[] => {
  const data = localStorage.getItem(StorageKeys.STORIES);
  return data ? JSON.parse(data) : [];
};

export const saveStory = (story: GeneratedStory) => {
  const stories = getStories();
  const newStory = { ...story, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  localStorage.setItem(StorageKeys.STORIES, JSON.stringify([newStory, ...stories]));
  return newStory;
};

export const getActiveStory = (): GeneratedStory | null => {
  const data = localStorage.getItem(StorageKeys.ACTIVE_STORY);
  return data ? JSON.parse(data) : null;
};

export const setActiveStory = (story: GeneratedStory) => {
  localStorage.setItem(StorageKeys.ACTIVE_STORY, JSON.stringify(story));
};

export const getScores = (): ScoreEntry[] => {
  const data = localStorage.getItem(StorageKeys.SCORES);
  return data ? JSON.parse(data) : [];
};

export const saveScore = (score: ScoreEntry) => {
  const scores = getScores();
  localStorage.setItem(StorageKeys.SCORES, JSON.stringify([...scores, score].sort((a, b) => b.masteryScore - a.masteryScore)));
};

export const getLatestReport = (): ReportData | null => {
  const data = localStorage.getItem(StorageKeys.LATEST_REPORT);
  return data ? JSON.parse(data) : null;
};

export const setLatestReport = (report: ReportData) => {
  localStorage.setItem(StorageKeys.LATEST_REPORT, JSON.stringify(report));
};
