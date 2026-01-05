
export interface PerformanceLevel {
  label: string;
  minPercentage: number;
  color: string;
}

export interface Question {
  id: string;
  number: number;
  maxScore: number;
  objectiveType: string;
}

export interface Test {
  id: string;
  title: string;
  subject: string;
  grade: string;
  date: string;
  questions: Question[];
  objectiveCategories: string[];
  performanceLevels: PerformanceLevel[];
  createdAt: number;
}

export interface StudentScore {
  studentName: string;
  studentId: string;
  scores: Record<string, number>;
}

export interface TestData {
  testId: string;
  studentScores: StudentScore[];
}

export interface CTTAnalysis {
  overall: {
    mean: number;
    median: number;
    stdDev: number;
    cronbachAlpha: number;
    totalStudents: number;
    maxPossible: number;
  };
  questions: {
    questionId: string;
    difficultyIndex: number;
    discriminationIndex: number;
    meanScore: number;
    status: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
    recommendation: string;
  }[];
  studentLevels: {
    level: string;
    count: number;
    percentage: number;
    color: string;
  }[];
  individualStudents: {
    studentName: string;
    studentId: string;
    totalScore: number;
    percentage: number;
    level: string;
    color: string;
    objectivePerformance: Record<string, number>; // objectiveName -> percentage
    remedialNeeds: string[]; // List of objective names where performance is low
  }[];
}
