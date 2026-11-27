import { describe, it, expect, beforeEach } from 'vitest';
import {
  getLocalResults,
  saveTestResult,
  deleteTestResult,
  clearTestHistory,
  getActiveUserIdentifier,
} from '../services/storage/historyStore';
import {
  getUserBankQuestions,
  saveBankQuestion,
  deleteBankQuestion,
  getQuestionSets,
  saveQuestionSet,
  deleteQuestionSet,
} from '../services/storage/questionBankStore';
import { sendQuestionSetToWebhook } from '../services/api/apiExportService';
import { TestResult, BankQuestion, QuestionSet } from '../types/exam';

describe('Storage Isolation, Tombstone Deletion & Webhook Guard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('correctly isolates local storage test results by authenticated user ID', async () => {
    const resultUserA: TestResult = {
      id: 'res-a',
      testId: 'test-1',
      testTitle: 'User A Test',
      examType: 'rrb_ntpc',
      userId: 'user_a',
      completedAt: new Date().toISOString(),
      timeTakenSeconds: 300,
      totalQuestions: 10,
      attemptedCount: 10,
      correctCount: 9,
      incorrectCount: 1,
      unattemptedCount: 0,
      markedCount: 0,
      totalScore: 8.67,
      maxScore: 10,
      percentage: 86.7,
      accuracy: 90,
      cutoffs: { general: 7.35, obc: 6.8, sc: 6.0, st: 5.5 },
      clearedCutoff: true,
      sectionBreakdown: [],
      userAnswers: {},
      weaknessReport: [],
      speedPerQuestion: [],
    };

    const resultUserB: TestResult = {
      ...resultUserA,
      id: 'res-b',
      testTitle: 'User B Test',
      userId: 'user_b',
    };

    await saveTestResult(resultUserA, 'user_a');
    await saveTestResult(resultUserB, 'user_b');

    const resultsA = getLocalResults('user_a');
    const resultsB = getLocalResults('user_b');

    expect(resultsA.length).toBe(1);
    expect(resultsA[0].id).toBe('res-a');

    expect(resultsB.length).toBe(1);
    expect(resultsB[0].id).toBe('res-b');
  });

  it('records deletion tombstones so deleted results cannot reappear', () => {
    const result: TestResult = {
      id: 'res-del-1',
      testId: 'test-1',
      testTitle: 'To Delete',
      examType: 'rrb_ntpc',
      completedAt: new Date().toISOString(),
      timeTakenSeconds: 100,
      totalQuestions: 5,
      attemptedCount: 5,
      correctCount: 5,
      incorrectCount: 0,
      unattemptedCount: 0,
      markedCount: 0,
      totalScore: 5,
      maxScore: 5,
      percentage: 100,
      accuracy: 100,
      cutoffs: { general: 3.5, obc: 3.0, sc: 2.5, st: 2.0 },
      clearedCutoff: true,
      sectionBreakdown: [],
      userAnswers: {},
      weaknessReport: [],
      speedPerQuestion: [],
    };

    saveTestResult(result, 'user_test');
    expect(getLocalResults('user_test').length).toBe(1);

    deleteTestResult('res-del-1', 'user_test');
    expect(getLocalResults('user_test').length).toBe(0);

    // Verify deletion tombstone is persisted in localStorage
    const tombstonesRaw = localStorage.getItem('mocktest_deleted_results_user_test');
    expect(tombstonesRaw).toContain('res-del-1');
  });

  it('rejects webhook export when 0 questions match the selected set ID', async () => {
    const emptySet: QuestionSet = {
      id: 'set-empty',
      name: 'Empty Set',
      examSlug: 'rrb_ntpc',
      questionCount: 0,
      createdAt: new Date().toISOString(),
    };

    // Pass 0 matching questions
    const res = await sendQuestionSetToWebhook(
      'https://example.com/api/receive-questions',
      'mk_sec_test123',
      'Bearer',
      emptySet,
      []
    );

    expect(res.success).toBe(false);
    expect(res.error).toContain('0 matching questions');
  });
});
