
import { Test, TestData } from './types';

const TESTS_KEY = 'smart_platform_tests';
const SCORES_KEY = 'smart_platform_scores';

export const getTests = (): Test[] => {
  const data = localStorage.getItem(TESTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveTest = (test: Test) => {
  const tests = getTests();
  const updated = [test, ...tests.filter(t => t.id !== test.id)];
  localStorage.setItem(TESTS_KEY, JSON.stringify(updated));
};

export const deleteTest = (id: string) => {
  const tests = getTests();
  localStorage.setItem(TESTS_KEY, JSON.stringify(tests.filter(t => t.id !== id)));
  const scores = getAllScores();
  localStorage.setItem(SCORES_KEY, JSON.stringify(scores.filter(s => s.testId !== id)));
};

export const getAllScores = (): TestData[] => {
  const data = localStorage.getItem(SCORES_KEY);
  return data ? JSON.parse(data) : [];
};

export const getScoresForTest = (testId: string): TestData | null => {
  const all = getAllScores();
  return all.find(s => s.testId === testId) || null;
};

export const saveScores = (testId: string, studentScores: any[]) => {
  const all = getAllScores();
  const updated = [{ testId, studentScores }, ...all.filter(s => s.testId !== testId)];
  localStorage.setItem(SCORES_KEY, JSON.stringify(updated));
};
