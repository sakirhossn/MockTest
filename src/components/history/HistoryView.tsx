import React, { useState, useEffect } from 'react';
import { History, Trash2, ArrowLeft, RotateCcw, Target, Clock, Trophy, ChevronRight } from 'lucide-react';
import { TestResult, ExamCategory } from '../../types/exam';
import { getLocalResults, clearTestHistory, deleteTestResult, syncCloudTestResults } from '../../services/storage/historyStore';
import { EXAM_CONFIGS } from '../../data/mockExams';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface HistoryViewProps {
  onSelectResult: (result: TestResult) => void;
  onBackToDashboard: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  onSelectResult,
  onBackToDashboard,
}) => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [filterExam, setFilterExam] = useState<string>('all');

  useEffect(() => {
    setResults(getLocalResults());
    syncCloudTestResults().then((synced) => {
      if (synced) setResults(synced);
    });
  }, []);

  const handleDeleteOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this test record?')) {
      deleteTestResult(id);
      setResults(getLocalResults());
    }
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear your local test attempt history?')) {
      clearTestHistory();
      setResults([]);
    }
  };

  const filteredResults = results.filter((r) => {
    if (filterExam === 'all') return true;
    return r.examType === filterExam;
  });

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-navy-200/80 dark:border-navy-800">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onBackToDashboard}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
          >
            Dashboard
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-navy-900 dark:text-white">
              Test Attempt Archive
            </h1>
            <p className="text-xs text-navy-500 dark:text-navy-400">
              Detailed records of all completed mock tests, cut-off benchmarks, and solutions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Exam Filter Dropdown */}
          <select
            value={filterExam}
            onChange={(e) => setFilterExam(e.target.value)}
            className="text-xs font-semibold px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-navy-800 dark:text-navy-200 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            aria-label="Filter by Exam"
          >
            <option value="all">All Examinations</option>
            {EXAM_CONFIGS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.shortName}
              </option>
            ))}
          </select>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            disabled={results.length === 0}
            leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
            className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            Clear All
          </Button>
        </div>
      </div>

      {/* Table of Past Attempts */}
      {filteredResults.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <History className="w-12 h-12 text-navy-300 dark:text-navy-600 mx-auto" />
          <h3 className="font-bold text-base text-navy-800 dark:text-navy-200">
            No Test Attempts Found
          </h3>
          <p className="text-xs text-navy-500 max-w-sm mx-auto">
            Take a mock test or generate a custom AI exam to start recording your score analytics!
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={onBackToDashboard}
          >
            Back to Dashboard
          </Button>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-navy-200/80 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-850/50 text-navy-400 font-semibold">
                  <th className="py-3 px-4">Test Title</th>
                  <th className="py-3 px-4 text-center">Score</th>
                  <th className="py-3 px-4 text-center">Accuracy</th>
                  <th className="py-3 px-4 text-center">Duration</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {filteredResults.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => onSelectResult(r)}
                    className="hover:bg-navy-50/70 dark:hover:bg-navy-850/50 transition cursor-pointer"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-navy-900 dark:text-white">{r.testTitle}</div>
                      <div className="text-[10px] text-navy-400 mt-0.5">
                        {new Date(r.completedAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center font-black text-navy-900 dark:text-white">
                      {r.totalScore} / {r.maxScore}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-brand-600 dark:text-brand-400">
                      {r.accuracy}%
                    </td>
                    <td className="py-3.5 px-4 text-center text-navy-500 dark:text-navy-400">
                      {Math.round(r.timeTakenSeconds / 60)} min
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Badge variant={r.clearedCutoff ? 'mint' : 'warning'} size="xs" dot>
                        {r.clearedCutoff ? 'Cleared' : 'Gap'}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectResult(r);
                        }}
                        rightIcon={<ChevronRight className="w-3 h-3" />}
                      >
                        Review
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={(e) => handleDeleteOne(r.id, e)}
                        className="text-rose-500 hover:text-rose-700"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
