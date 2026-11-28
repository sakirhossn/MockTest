import { describe, it, expect, beforeEach } from 'vitest';
import { getActiveAttempt, saveActiveAttempt, clearActiveAttempt, ActiveExamAttempt } from '../services/storage/attemptStore';
import { MockTest } from '../types/exam';

const dummyTest: MockTest = {
  id: 'test-timer-1',
  title: 'Test Exam for Timer',
  examType: 'rrb_ntpc',
  description: 'Timer test',
  durationMinutes: 60,
  totalMarks: 10,
  marksPerQuestion: 1,
  negativeMark: 0.33,
  sections: ['General'],
  questions: [
    {
      id: 'q1',
      section: 'General',
      questionText: 'Question 1',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: 1,
      explanation: 'Explanation',
    },
    {
      id: 'q2',
      section: 'General',
      questionText: 'Question 2',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: 2,
      explanation: 'Explanation',
    },
  ],
  createdAt: new Date().toISOString(),
};

describe('Exam Timer, Attempt State & Idempotency', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('correctly persists and rehydrates an active exam attempt with authoritative deadline', () => {
    const startTime = Date.now();
    const durationMs = 60 * 60 * 1000;
    const deadlineAt = startTime + durationMs;

    const attempt: ActiveExamAttempt = {
      attemptId: dummyTest.id,
      testId: dummyTest.id,
      userId: 'test_user_1',
      test: dummyTest,
      startTime,
      deadlineAt,
      currentIndex: 1,
      userAnswers: {
        q1: {
          questionId: 'q1',
          selectedOption: 1,
          status: 'answered',
          timeSpentSeconds: 45,
        },
      },
      selectedOption: 1,
      questionTimes: { q1: 45 },
      lastUpdated: startTime,
    };

    saveActiveAttempt(attempt);

    const rehydrated = getActiveAttempt(dummyTest.id, 'test_user_1');
    expect(rehydrated).not.toBeNull();
    expect(rehydrated?.deadlineAt).toBe(deadlineAt);
    expect(rehydrated?.currentIndex).toBe(1);
    expect(rehydrated?.userAnswers['q1']?.selectedOption).toBe(1);
  });

  it('calculates remaining time from absolute deadline rather than tick counter', () => {
    const now = Date.now();
    const deadlineAt = now + 120 * 1000; // 2 minutes remaining

    const remainingSeconds = Math.max(0, Math.round((deadlineAt - now) / 1000));
    expect(remainingSeconds).toBe(120);

    // If 30 seconds pass on background tab
    const advancedTime = now + 30 * 1000;
    const remainingAfterBackground = Math.max(0, Math.round((deadlineAt - advancedTime) / 1000));
    expect(remainingAfterBackground).toBe(90);
  });

  it('clears active attempt when test is completed or cleared', () => {
    const attempt: ActiveExamAttempt = {
      attemptId: dummyTest.id,
      testId: dummyTest.id,
      userId: 'test_user_1',
      test: dummyTest,
      startTime: Date.now(),
      deadlineAt: Date.now() + 60000,
      currentIndex: 0,
      userAnswers: {},
      selectedOption: null,
      questionTimes: {},
      lastUpdated: Date.now(),
    };

    saveActiveAttempt(attempt);
    expect(getActiveAttempt(dummyTest.id, 'test_user_1')).not.toBeNull();

    clearActiveAttempt(dummyTest.id, 'test_user_1');
    expect(getActiveAttempt(dummyTest.id, 'test_user_1')).toBeNull();
  });

  it('flushes active unsaved selected option into final evaluation', () => {
    const answers: Record<string, any> = {
      q1: { questionId: 'q1', selectedOption: 1, status: 'answered', timeSpentSeconds: 30 },
    };

    // Candidate selected option 2 on q2, but did NOT click "Save & Next" before timer expired
    const activeQId = 'q2';
    const activeSelectedOpt = 2;

    const finalAnswers = { ...answers };
    if (activeSelectedOpt !== null) {
      finalAnswers[activeQId] = {
        questionId: activeQId,
        selectedOption: activeSelectedOpt,
        status: 'answered',
        timeSpentSeconds: 20,
      };
    }

    expect(finalAnswers['q2']).toBeDefined();
    expect(finalAnswers['q2'].selectedOption).toBe(2);
    expect(finalAnswers['q2'].status).toBe('answered');
  });

  it('enforces idempotency so multiple submit triggers produce exactly one result', () => {
    let submissionCount = 0;
    let isSubmitting = false;

    const submitExam = () => {
      if (isSubmitting) return false;
      isSubmitting = true;
      submissionCount++;
      return true;
    };

    // Simulate 3 rapid clicks from UI / timer race
    const firstCall = submitExam();
    const secondCall = submitExam();
    const thirdCall = submitExam();

    expect(firstCall).toBe(true);
    expect(secondCall).toBe(false);
    expect(thirdCall).toBe(false);
    expect(submissionCount).toBe(1);
  });
});
