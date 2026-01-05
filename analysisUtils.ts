
import { Test, StudentScore, CTTAnalysis, PerformanceLevel } from './types';

export const calculateCTT = (test: Test, scores: StudentScore[]): CTTAnalysis => {
  if (scores.length === 0) {
    return {
      overall: { mean: 0, median: 0, stdDev: 0, cronbachAlpha: 0, totalStudents: 0, maxPossible: 0 },
      questions: [],
      studentLevels: [],
      individualStudents: []
    };
  }

  const totalPossible = test.questions.reduce((sum, q) => sum + q.maxScore, 0);
  
  // Group questions by objective for easier calculation
  const questionsByObjective: Record<string, typeof test.questions> = {};
  test.questions.forEach(q => {
    if (!questionsByObjective[q.objectiveType]) questionsByObjective[q.objectiveType] = [];
    questionsByObjective[q.objectiveType].push(q);
  });

  const studentTotals = scores.map(s => {
    const total = Object.values(s.scores).reduce((sum, val) => sum + val, 0);
    const percentage = (total / (totalPossible || 1)) * 100;
    
    // Calculate performance per objective
    const objectivePerformance: Record<string, number> = {};
    const remedialNeeds: string[] = [];
    
    Object.entries(questionsByObjective).forEach(([objName, qs]) => {
      const objMax = qs.reduce((sum, q) => sum + q.maxScore, 0);
      const objAchieved = qs.reduce((sum, q) => sum + (s.scores[q.id] || 0), 0);
      const objPct = (objAchieved / (objMax || 1)) * 100;
      objectivePerformance[objName] = objPct;
      
      // Threshold for remedial plan: score below 60% in an objective
      if (objPct < 60) {
        remedialNeeds.push(objName);
      }
    });

    return { 
      ...s, 
      totalScore: total, 
      percentage,
      objectivePerformance,
      remedialNeeds
    };
  });
  
  const rawTotals = studentTotals.map(s => s.totalScore);
  const mean = rawTotals.reduce((a, b) => a + b, 0) / scores.length;
  const sortedTotals = [...rawTotals].sort((a, b) => a - b);
  const median = sortedTotals[Math.floor(sortedTotals.length / 2)];
  const variance = rawTotals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / scores.length;
  const stdDev = Math.sqrt(variance);

  const k = test.questions.length;
  let sumItemVariances = 0;
  test.questions.forEach(q => {
    const itemScores = scores.map(s => s.scores[q.id] || 0);
    const itemMean = itemScores.reduce((a, b) => a + b, 0) / scores.length;
    const itemVar = itemScores.reduce((sum, val) => sum + Math.pow(val - itemMean, 2), 0) / scores.length;
    sumItemVariances += itemVar;
  });
  
  const cronbachAlpha = (k / (k - 1)) * (1 - (sumItemVariances / (variance || 1)));

  const levels: PerformanceLevel[] = test.performanceLevels?.length > 0 ? test.performanceLevels : [
    { label: 'ممتاز', minPercentage: 90, color: '#10b981' },
    { label: 'جيد جداً', minPercentage: 80, color: '#3b82f6' },
    { label: 'جيد', minPercentage: 65, color: '#8b5cf6' },
    { label: 'مقبول', minPercentage: 50, color: '#f59e0b' },
    { label: 'ضعيف', minPercentage: 0, color: '#ef4444' },
  ];

  const sortedLevels = [...levels].sort((a, b) => b.minPercentage - a.minPercentage);

  const getLevelInfo = (pct: number) => {
    for (const l of sortedLevels) {
      if (pct >= l.minPercentage) return l;
    }
    return sortedLevels[sortedLevels.length - 1];
  };

  const levelDistribution = levels.map(l => ({ ...l, count: 0 }));
  
  const individualStudents = studentTotals.map(s => {
    const info = getLevelInfo(s.percentage);
    const distItem = levelDistribution.find(d => d.label === info.label);
    if (distItem) distItem.count++;
    
    return {
      studentName: s.studentName,
      studentId: s.studentId,
      totalScore: s.totalScore,
      percentage: s.percentage,
      level: info.label,
      color: info.color,
      objectivePerformance: s.objectivePerformance,
      remedialNeeds: s.remedialNeeds
    };
  });

  const studentLevels = levelDistribution.map(l => ({
    level: l.label,
    count: l.count,
    percentage: (l.count / scores.length) * 100,
    color: l.color
  }));

  const sortedStudentsForAnalysis = [...scores].sort((a, b) => {
    const sumA = Object.values(a.scores).reduce((s, v) => s + v, 0);
    const sumB = Object.values(b.scores).reduce((s, v) => s + v, 0);
    return sumB - sumA;
  });

  const topGroupSize = Math.max(1, Math.floor(scores.length * 0.27));
  const topGroup = sortedStudentsForAnalysis.slice(0, topGroupSize);
  const bottomGroup = sortedStudentsForAnalysis.slice(-topGroupSize);

  const questionAnalysis = test.questions.map(q => {
    const itemScores = scores.map(s => s.scores[q.id] || 0);
    const itemMean = itemScores.reduce((a, b) => a + b, 0) / scores.length;
    const difficultyIndex = itemMean / (q.maxScore || 1);

    const topMean = topGroup.map(s => s.scores[q.id] || 0).reduce((a, b) => a + b, 0) / topGroupSize;
    const bottomMean = bottomGroup.map(s => s.scores[q.id] || 0).reduce((a, b) => a + b, 0) / topGroupSize;
    const discriminationIndex = (topMean - bottomMean) / (q.maxScore || 1);

    let status: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' = 'GOOD';
    let recommendation = 'السؤال جيد ومستقر.';

    if (discriminationIndex < 0.2) {
      status = 'POOR';
      recommendation = 'السؤال لا يميز بين الطلاب بشكل جيد.';
    } else if (difficultyIndex > 0.85) {
      status = 'FAIR';
      recommendation = 'السؤال سهل جداً.';
    } else if (difficultyIndex < 0.2) {
      status = 'FAIR';
      recommendation = 'السؤال صعب جداً.';
    }

    return {
      questionId: q.id,
      difficultyIndex,
      discriminationIndex,
      meanScore: itemMean,
      status,
      recommendation
    };
  });

  return {
    overall: {
      mean,
      median,
      stdDev,
      cronbachAlpha: isNaN(cronbachAlpha) ? 0 : cronbachAlpha,
      totalStudents: scores.length,
      maxPossible: totalPossible
    },
    questions: questionAnalysis,
    studentLevels,
    individualStudents
  };
};
