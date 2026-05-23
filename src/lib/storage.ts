'use client';

export interface ScoreEntry {
  score: number;
  date: string;
}

const STORAGE_KEY = 'puyo_high_scores';

export function saveScore(score: number) {
  if (score <= 0) return;

  const scores = getHighScores();
  const newEntry: ScoreEntry = {
    score,
    date: new Date().toLocaleDateString(),
  };

  const newScores = [...scores, newEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(newScores));
  return newScores;
}

export function getHighScores(): ScoreEntry[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}
