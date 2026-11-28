import { TestResult } from '../../types/exam';
import { getSupabaseClient } from '../supabase/supabaseClient';

const LEGACY_STORAGE_KEY_RESULTS = 'mocktest_user_results';

/**
 * Returns the current active user ID or 'guest'
 */
export function getActiveUserIdentifier(overrideId?: string): string {
  if (overrideId && overrideId.trim()) {
    return overrideId.trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, '_');
  }
  try {
    const email = localStorage.getItem('mocktest_user_email');
    if (email && email.trim()) {
      return email.trim().toLowerCase().replace(/[^a-z0-9_@.-]/g, '_');
    }
  } catch {}
  return 'guest';
}

function getResultsStorageKey(userId?: string): string {
  const uid = getActiveUserIdentifier(userId);
  return `mocktest_user_results_${uid}`;
}

function getDeletedResultsKey(userId?: string): string {
  const uid = getActiveUserIdentifier(userId);
  return `mocktest_deleted_results_${uid}`;
}

function getDeletedResultIds(userId?: string): Set<string> {
  try {
    const raw = localStorage.getItem(getDeletedResultsKey(userId));
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function markResultDeleted(id: string, userId?: string): void {
  try {
    const set = getDeletedResultIds(userId);
    set.add(id);
    localStorage.setItem(getDeletedResultsKey(userId), JSON.stringify(Array.from(set)));
  } catch (err) {
    console.warn('Failed to record result deletion tombstone', err);
  }
}

/**
 * Saves a completed test result into namespaced local storage and Supabase if authenticated.
 */
export async function saveTestResult(result: TestResult, userId?: string): Promise<void> {
  const currentKey = getResultsStorageKey(userId);
  const current = getLocalResults(userId);
  const updated = [result, ...current.filter((r) => r.id !== result.id)];
  localStorage.setItem(currentKey, JSON.stringify(updated));

  // Try saving to Supabase if connected and user is logged into real Supabase session
  try {
    const supabase = getSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        await supabase.from('test_results').upsert({
          id: result.id,
          user_id: user.id,
          test_title: result.testTitle,
          exam_type: result.examType,
          total_score: result.totalScore,
          max_score: result.maxScore,
          accuracy: result.accuracy,
          time_taken_seconds: result.timeTakenSeconds,
          cleared_cutoff: result.clearedCutoff,
          result_data: result,
          completed_at: result.completedAt,
        });
      }
    }
  } catch (err) {
    console.warn('Could not sync test result to Supabase:', err);
  }
}

/**
 * Retrieves results for current user with backward-compatible migration from legacy key.
 */
export function getLocalResults(userId?: string): TestResult[] {
  const currentKey = getResultsStorageKey(userId);
  const raw = localStorage.getItem(currentKey);

  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  // Backward-compatible migration: Check if legacy un-namespaced key exists
  const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY_RESULTS);
  if (legacyRaw !== null) {
    try {
      const legacyParsed: TestResult[] = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        // Migrate to current user's namespace
        localStorage.setItem(currentKey, JSON.stringify(legacyParsed));
        return legacyParsed;
      }
    } catch {}
  }

  localStorage.setItem(currentKey, '[]');
  return [];
}

export function clearTestHistory(userId?: string): void {
  const currentKey = getResultsStorageKey(userId);
  const results = getLocalResults(userId);
  results.forEach((r) => markResultDeleted(r.id, userId));
  localStorage.setItem(currentKey, '[]');
}

export function deleteTestResult(id: string, userId?: string): void {
  const currentKey = getResultsStorageKey(userId);
  const current = getLocalResults(userId);
  const updated = current.filter((r) => r.id !== id);
  localStorage.setItem(currentKey, JSON.stringify(updated));

  // Record tombstone so cloud sync never resurrects this deleted test
  markResultDeleted(id, userId);

  const supabase = getSupabaseClient();
  if (supabase) {
    Promise.resolve(supabase.from('test_results').delete().eq('id', id)).catch(() => {});
  }
}

/**
 * Synchronize test results bidirectionally with Supabase Cloud
 * Respects deletion tombstones and isolates guest vs authenticated data.
 */
export async function syncCloudTestResults(userId?: string): Promise<TestResult[]> {
  const supabase = getSupabaseClient();
  const local = getLocalResults(userId);
  if (!supabase) return local;

  try {
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (!user || userErr) return local;

    const deletedIds = getDeletedResultIds(userId);

    // Fetch tests from Supabase for this authenticated user
    const { data, error } = await supabase
      .from('test_results')
      .select('*')
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false });

    if (error) {
      console.warn('Supabase test_results fetch error:', error);
      return local;
    }

    if (data && Array.isArray(data)) {
      const cloudResults: TestResult[] = [];
      const cloudIdsToDelete: string[] = [];

      data.forEach((row: any) => {
        if (deletedIds.has(row.id)) {
          // User deleted this locally: propagate deletion to cloud!
          cloudIdsToDelete.push(row.id);
          return;
        }

        if (row.result_data && typeof row.result_data === 'object') {
          cloudResults.push({
            ...row.result_data,
            id: row.id || row.result_data.id,
            completedAt: row.completed_at || row.result_data.completedAt,
          });
        }
      });

      // Purge remotely deleted items
      if (cloudIdsToDelete.length > 0) {
        for (const delId of cloudIdsToDelete) {
          Promise.resolve(supabase.from('test_results').delete().eq('id', delId)).catch(() => {});
        }
      }

      // Merge cloud and local results without resurrecting deleted items
      const map = new Map<string, TestResult>();
      local.forEach((r) => {
        if (!deletedIds.has(r.id)) map.set(r.id, r);
      });
      cloudResults.forEach((r) => {
        if (!deletedIds.has(r.id)) map.set(r.id, r);
      });

      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );

      const currentKey = getResultsStorageKey(userId);
      localStorage.setItem(currentKey, JSON.stringify(merged));

      // Push only local tests created under this user ID that are missing in cloud
      const cloudExistingIds = new Set(data.map((row: any) => row.id));
      for (const r of local) {
        if (!cloudExistingIds.has(r.id) && !deletedIds.has(r.id)) {
          await supabase.from('test_results').upsert({
            id: r.id,
            user_id: user.id,
            test_title: r.testTitle,
            exam_type: r.examType,
            total_score: r.totalScore,
            max_score: r.maxScore,
            accuracy: r.accuracy,
            time_taken_seconds: r.timeTakenSeconds,
            cleared_cutoff: r.clearedCutoff,
            result_data: r,
            completed_at: r.completedAt,
          });
        }
      }

      return merged;
    }
  } catch (err) {
    console.warn('Error during syncCloudTestResults:', err);
  }

  return local;
}

export interface AggregatedStats {
  totalTests: number;
  avgScorePercent: number;
  avgAccuracy: number;
  bestScore: number;
  totalTimeMinutes: number;
  subjectBreakdown: {
    name: string;
    accuracy: number;
    attempted: number;
  }[];
  avgTimePerQuestion: number;
}

export function calculateAggregatedStats(results: TestResult[]): AggregatedStats {
  if (results.length === 0) {
    return {
      totalTests: 0,
      avgScorePercent: 0,
      avgAccuracy: 0,
      bestScore: 0,
      totalTimeMinutes: 0,
      subjectBreakdown: [],
      avgTimePerQuestion: 0,
    };
  }

  const totalTests = results.length;
  const avgScorePercent =
    results.reduce((acc, r) => acc + (r.totalScore / (r.maxScore || 1)) * 100, 0) / totalTests;
  const avgAccuracy = results.reduce((acc, r) => acc + r.accuracy, 0) / totalTests;
  const bestScore = Math.max(...results.map((r) => (r.totalScore / (r.maxScore || 1)) * 100));
  const totalTimeMinutes = Math.round(
    results.reduce((acc, r) => acc + r.timeTakenSeconds, 0) / 60
  );

  const subjectMap: Record<string, { correct: number; total: number }> = {};
  let totalSpeedSeconds = 0;
  let totalSpeedCount = 0;

  results.forEach((r) => {
    r.sectionBreakdown?.forEach((sec) => {
      let norm = sec.sectionName.toLowerCase();
      let label = 'General';
      if (norm.includes('quant') || norm.includes('math') || norm.includes('arithmetic')) label = 'Quantitative Aptitude';
      else if (norm.includes('reasoning') || norm.includes('intelligence')) label = 'Reasoning Ability';
      else if (norm.includes('english')) label = 'English Language';
      else if (norm.includes('awareness') || norm.includes('general studies') || norm.includes('bengal')) label = 'General Awareness';

      if (!subjectMap[label]) subjectMap[label] = { correct: 0, total: 0 };
      subjectMap[label].correct += sec.correct;
      subjectMap[label].total += sec.attempted;
    });

    r.speedPerQuestion?.forEach((s) => {
      totalSpeedSeconds += s.seconds;
      totalSpeedCount++;
    });
  });

  const subjectBreakdown = Object.keys(subjectMap).map((name) => ({
    name,
    accuracy: subjectMap[name].total > 0 ? Math.round((subjectMap[name].correct / subjectMap[name].total) * 100) : 0,
    attempted: subjectMap[name].total,
  }));

  const avgTimePerQuestion = totalSpeedCount > 0 ? Math.round(totalSpeedSeconds / totalSpeedCount) : 48;

  return {
    totalTests,
    avgScorePercent: Math.round(avgScorePercent * 10) / 10,
    avgAccuracy: Math.round(avgAccuracy * 10) / 10,
    bestScore: Math.round(bestScore * 10) / 10,
    totalTimeMinutes,
    subjectBreakdown,
    avgTimePerQuestion,
  };
}
