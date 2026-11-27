import { MockTest, UserAnswerState } from '../../types/exam';

export interface ActiveExamAttempt {
  attemptId: string;
  testId: string;
  userId: string;
  test: MockTest;
  startTime: number;
  deadlineAt: number;
  currentIndex: number;
  userAnswers: Record<string, UserAnswerState>;
  selectedOption: number | null;
  questionTimes: Record<string, number>;
  lastUpdated: number;
}

function getAttemptKey(testId: string, userId: string): string {
  const safeUser = (userId || 'guest').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  return `mocktest_attempt_${safeUser}_${testId}`;
}

export function getActiveAttempt(testId: string, userId: string): ActiveExamAttempt | null {
  try {
    const raw = localStorage.getItem(getAttemptKey(testId, userId));
    if (!raw) return null;
    const parsed: ActiveExamAttempt = JSON.parse(raw);
    if (!parsed || parsed.testId !== testId) return null;
    return parsed;
  } catch (err) {
    console.warn('Failed to parse active exam attempt from storage', err);
    return null;
  }
}

export function saveActiveAttempt(attempt: ActiveExamAttempt): void {
  try {
    const key = getAttemptKey(attempt.testId, attempt.userId);
    localStorage.setItem(key, JSON.stringify({
      ...attempt,
      lastUpdated: Date.now(),
    }));
  } catch (err) {
    console.warn('Failed to persist active exam attempt', err);
  }
}

export function clearActiveAttempt(testId: string, userId: string): void {
  try {
    const key = getAttemptKey(testId, userId);
    localStorage.removeItem(key);
  } catch (err) {
    console.warn('Failed to clear active exam attempt', err);
  }
}
