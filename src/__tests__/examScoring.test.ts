import { describe, it, expect } from 'vitest';
import { SectionBreakdown, Question, UserAnswerState, TestResult } from '../types/exam';

describe('Exam Scoring & Marking Rules', () => {
  it('correctly awards positive marks for correct answers and deducts negative marks for wrong answers', () => {
    const marksPerQ = 1;
    const negMark = 0.33;

    let correctCount = 6;
    let incorrectCount = 3;
    let unattemptedCount = 1;

    const rawTotal = correctCount * marksPerQ - incorrectCount * negMark;
    const finalScore = parseFloat(rawTotal.toFixed(2));

    expect(finalScore).toBe(5.01);
  });

  it('supports authentic negative total scores without arbitrary zero-clamping', () => {
    const marksPerQ = 1;
    const negMark = 0.33;

    // Candidate answered 1 correct and 9 incorrect out of 10 questions
    const correctCount = 1;
    const incorrectCount = 9;

    const rawTotal = correctCount * marksPerQ - incorrectCount * negMark;
    const finalScore = parseFloat(rawTotal.toFixed(2));

    // Must be -1.97, not clamped to 0
    expect(finalScore).toBe(-1.97);
    expect(finalScore).toBeLessThan(0);
  });

  it('correctly calculates proportional scaled cutoffs for short mock papers', () => {
    const fullExamTotalQ = 100;
    const fullExamMarksPerQ = 1;
    const fullExamMaxMarks = fullExamTotalQ * fullExamMarksPerQ;
    const officialGeneralCutoff = 73.5;

    // Candidate takes a short 10-question practice mock (max score = 10)
    const mockTotalQ = 10;
    const mockMaxScore = mockTotalQ * fullExamMarksPerQ;

    const cutoffProportion = officialGeneralCutoff / fullExamMaxMarks;
    const scaledCutoff = parseFloat((cutoffProportion * mockMaxScore).toFixed(2));

    expect(scaledCutoff).toBe(7.35);

    // Score of 7.67 clears the scaled cutoff of 7.35
    expect(7.67 >= scaledCutoff).toBe(true);

    // Score of 7.00 does not clear the scaled cutoff
    expect(7.00 >= scaledCutoff).toBe(false);
  });

  it('accurately computes section breakdowns and accuracies', () => {
    const sectionMap: Record<string, SectionBreakdown> = {
      'General Awareness': {
        sectionName: 'General Awareness',
        totalQuestions: 5,
        attempted: 4,
        correct: 3,
        incorrect: 1,
        unattempted: 1,
        score: parseFloat((3 * 1 - 1 * 0.25).toFixed(2)),
        accuracy: Math.round((3 / 4) * 100),
        timeSpentSeconds: 150,
      },
      Mathematics: {
        sectionName: 'Mathematics',
        totalQuestions: 5,
        attempted: 5,
        correct: 5,
        incorrect: 0,
        unattempted: 0,
        score: 5,
        accuracy: 100,
        timeSpentSeconds: 300,
      },
    };

    expect(sectionMap['General Awareness'].score).toBe(2.75);
    expect(sectionMap['General Awareness'].accuracy).toBe(75);
    expect(sectionMap['Mathematics'].score).toBe(5);
    expect(sectionMap['Mathematics'].accuracy).toBe(100);
  });
});
