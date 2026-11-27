import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  CheckCircle2,
  XCircle,
  Clock,
  Zap,
  Target,
  BarChart3,
  Lightbulb,
  Sparkles,
  Printer,
  FileDown,
  RotateCcw,
  LayoutDashboard,
  Filter,
  Check,
  X,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { TestResult, MockTest, AIWeaknessFeedback } from '../../types/exam';
import { MathRenderer } from '../common/MathRenderer';
import { analyzeWeaknesses } from '../../services/ai/aiService';
import { saveTestResult } from '../../services/storage/historyStore';
import { downloadMockPaperPDF } from '../../utils/pdfExport';
import { createWeakTopicDrill } from '../../services/exam/stageExamService';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface ResultsViewProps {
  result: TestResult;
  test: MockTest;
  onRetake: () => void;
  onGoHome: () => void;
  onStartDrill?: (drillTest: MockTest) => void;
}

export const ResultsView: React.FC<ResultsViewProps> = ({
  result,
  test,
  onRetake,
  onGoHome,
  onStartDrill,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'correct' | 'incorrect' | 'unattempted'>('all');
  const [weaknesses, setWeaknesses] = useState<AIWeaknessFeedback[]>(result.weaknessReport || []);
  const [isLoadingAiTips, setIsLoadingAiTips] = useState<boolean>(false);
  const [drillFeedback, setDrillFeedback] = useState<{ topic: string; message: string } | null>(null);

  const handleLaunchDrill = (topic: string) => {
    setDrillFeedback(null);
    const res = createWeakTopicDrill(topic, test.examType);
    if (res.success && res.test && onStartDrill) {
      onStartDrill(res.test);
    } else {
      setDrillFeedback({
        topic,
        message: res.message || 'Unable to build practice drill for this topic.',
      });
    }
  };

  // Trigger celebration confetti if cut-off is cleared or score >= 60%
  useEffect(() => {
    saveTestResult(result);

    if (result.clearedCutoff || result.percentage >= 60) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (e) {}
    }

    // Trigger AI Weakness Analysis if empty
    if (!result.weaknessReport || result.weaknessReport.length === 0) {
      fetchAiWeaknesses();
    }
  }, [result]);

  const fetchAiWeaknesses = async () => {
    setIsLoadingAiTips(true);
    const incorrectTopics = test.questions
      .filter((q) => {
        const ans = result.userAnswers[q.id];
        return ans && ans.selectedOption !== null && ans.selectedOption !== q.correctAnswer;
      })
      .map((q) => `${q.section}: ${q.topic || 'Core'}`);

    const avgSpeed = Math.round(result.timeTakenSeconds / (result.attemptedCount || 1));
    const timeSummary = `Average ${avgSpeed}s/question across ${result.attemptedCount} attempted.`;

    try {
      const tips = await analyzeWeaknesses(test.title, [...new Set(incorrectTopics)], timeSummary);
      setWeaknesses(tips);
    } catch (e) {
      console.warn('Weakness generation error', e);
    } finally {
      setIsLoadingAiTips(false);
    }
  };

  // Filtered Questions for Question Review
  const filteredQuestions = test.questions.filter((q) => {
    const ans = result.userAnswers[q.id];
    const attempted = ans && ans.selectedOption !== null;
    const isCorrect = attempted && ans.selectedOption === q.correctAnswer;

    if (filterMode === 'correct') return isCorrect;
    if (filterMode === 'incorrect') return attempted && !isCorrect;
    if (filterMode === 'unattempted') return !attempted;
    return true;
  });

  // Benchmark Performance Cohort (Based purely on empirical score & accuracy, no fabricated percentile)
  const performanceCohort = (() => {
    if (result.percentage >= 80 && result.accuracy >= 85)
      return { label: 'Top Tier (High Speed & Precision)', variant: 'mint' as const };
    if (result.percentage >= 65 && result.accuracy >= 75)
      return { label: 'Competitive (Safe Qualifying Range)', variant: 'brand' as const };
    if (result.percentage >= 45)
      return { label: 'Moderate (Needs Subject Consolidation)', variant: 'warning' as const };
    return { label: 'Foundational (Focus on Accuracy First)', variant: 'danger' as const };
  })();

  const effectiveCutoff = result.scaledCutoff ?? result.cutoffs?.general ?? 0;
  const fullExamCutoff = result.fullCutoff ?? result.cutoffs?.general ?? 0;
  const isScaled = result.scaledCutoff !== undefined && result.maxScore < 100;

  const formatSecs = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="min-h-screen py-6 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* 1. Top Header Bar with Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-navy-200/80 dark:border-navy-800">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="brand" size="xs">
                Performance Scorecard
              </Badge>
              <span className="text-xs text-navy-400 font-medium">
                {new Date(result.completedAt).toLocaleDateString()}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-navy-900 dark:text-white mt-1">
              {result.testTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 no-print flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadMockPaperPDF(test, { includeSolutions: true })}
              leftIcon={<FileDown className="w-4 h-4 text-brand-600 dark:text-brand-400" />}
              title="Download question paper with full answers and step-by-step solutions"
            >
              Solutions PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              leftIcon={<Printer className="w-4 h-4" />}
            >
              Print Scorecard
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onRetake}
              leftIcon={<RotateCcw className="w-4 h-4" />}
            >
              Retake Test
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={onGoHome}
              leftIcon={<LayoutDashboard className="w-4 h-4" />}
            >
              Dashboard
            </Button>
          </div>
        </div>

        {/* 2. Hero Score Card & Cut-Off Verdict */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Score Box */}
          <div className="lg:col-span-2 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-navy-950 via-brand-950 to-navy-900 text-white shadow-premium border border-navy-800 relative overflow-hidden flex flex-col justify-between">
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-brand-300 uppercase tracking-widest">
                  Official Calculated Score
                </span>
                <div className="flex items-baseline gap-3 mt-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-white">
                    {result.totalScore}
                  </span>
                  <span className="text-base sm:text-lg font-semibold text-brand-300">
                    / {result.maxScore} marks
                  </span>
                </div>
              </div>

              {/* Performance Benchmark Badge */}
              <div className="bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl text-right">
                <div className="text-[10px] uppercase font-bold text-brand-200">
                  Cohort Benchmark
                </div>
                <div className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                  {performanceCohort.label}
                </div>
              </div>
            </div>

            {/* Cut-off Verdict Indicator with scaling notice */}
            <div className="mt-6 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 relative z-10">
              <div className="flex items-center justify-between flex-wrap gap-2 font-bold text-sm">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-mint-400" />
                  <span>Cut-off Benchmark Analysis</span>
                </div>
                {isScaled && (
                  <Badge variant="brand" size="xs">
                    Scaled Illustrative Benchmark
                  </Badge>
                )}
              </div>
              <div className="text-xs text-navy-200 mt-1.5 leading-relaxed font-normal">
                {isScaled ? (
                  <>
                    Scaled qualifying cut-off benchmark for this {result.maxScore}-mark mock is{' '}
                    <strong className="text-white font-bold">~{effectiveCutoff} marks</strong>{' '}
                    (proportional to the official full paper standard of ~{fullExamCutoff} marks).
                  </>
                ) : (
                  <>
                    Expected General (UR) Cut-off for this examination is{' '}
                    <strong className="text-white font-bold">~{effectiveCutoff} marks</strong>.
                  </>
                )}
                {result.clearedCutoff ? (
                  <span className="text-mint-300 font-bold block sm:inline ml-1 mt-1 sm:mt-0">
                    🎉 Excellent! Your score exceeds the qualifying cut-off benchmark.
                  </span>
                ) : (
                  <span className="text-amber-300 font-medium block sm:inline ml-1 mt-1 sm:mt-0">
                    Gap of {Math.max(0, effectiveCutoff - result.totalScore).toFixed(2)} marks to reach the safe benchmark zone.
                  </span>
                )}
              </div>
            </div>

            {/* Micro Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10 relative z-10 text-center">
              <div>
                <div className="text-xs text-brand-200 font-medium">Accuracy</div>
                <div className="text-xl font-black text-white mt-0.5">{result.accuracy}%</div>
              </div>
              <div>
                <div className="text-xs text-brand-200 font-medium">Attempted</div>
                <div className="text-xl font-black text-white mt-0.5">
                  {result.attemptedCount}/{result.totalQuestions}
                </div>
              </div>
              <div>
                <div className="text-xs text-brand-200 font-medium">Time Taken</div>
                <div className="text-xl font-black text-white mt-0.5">
                  {formatSecs(result.timeTakenSeconds)}
                </div>
              </div>
              <div>
                <div className="text-xs text-brand-200 font-medium">Avg Speed</div>
                <div className="text-xl font-black text-white mt-0.5">
                  {result.attemptedCount > 0
                    ? `${Math.round(result.timeTakenSeconds / result.attemptedCount)}s/Q`
                    : 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Attempt Breakdown Card */}
          <Card className="p-6 flex flex-col justify-between space-y-4">
            <h3 className="text-sm font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-600" />
              <span>Attempt Distribution</span>
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs p-3 rounded-2xl bg-mint-50 dark:bg-mint-950/40 border border-mint-200 dark:border-mint-800/60">
                <div className="flex items-center gap-2 text-mint-800 dark:text-mint-300 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-mint-600" />
                  <span>Correct Answers</span>
                </div>
                <span className="font-extrabold text-mint-600 dark:text-mint-400 text-sm">
                  {result.correctCount}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300 font-semibold">
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>Incorrect Answers</span>
                </div>
                <span className="font-extrabold text-rose-600 dark:text-rose-400 text-sm">
                  {result.incorrectCount}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs p-3 rounded-2xl bg-navy-100 dark:bg-navy-800 border border-navy-200 dark:border-navy-700">
                <div className="flex items-center gap-2 text-navy-700 dark:text-navy-300 font-semibold">
                  <HelpCircle className="w-4 h-4 text-navy-400" />
                  <span>Unattempted</span>
                </div>
                <span className="font-extrabold text-navy-600 dark:text-navy-300 text-sm">
                  {result.unattemptedCount}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 text-xs text-brand-900 dark:text-brand-300 flex items-start gap-2.5">
              <Zap className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
              <div>
                Negative Penalty:{' '}
                <strong className="text-rose-600 dark:text-rose-400 font-bold">
                  -{(result.incorrectCount * test.negativeMark).toFixed(2)} marks
                </strong>{' '}
                lost to wrong choices.
              </div>
            </div>
          </Card>
        </div>

        {/* 3. Sectional Performance Breakdown */}
        <Card className="p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-navy-900 dark:text-white">
              Section-wise Performance Breakdown
            </h2>
            <p className="text-xs text-navy-500 dark:text-navy-400 mt-0.5">
              Analyze sectional accuracy, time allocation, and individual topic weightages.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-navy-200/80 dark:border-navy-800 text-navy-400 font-semibold">
                    <th className="pb-2.5">Section</th>
                    <th className="pb-2.5 text-center">Attempted</th>
                    <th className="pb-2.5 text-center">Correct</th>
                    <th className="pb-2.5 text-center">Score</th>
                    <th className="pb-2.5 text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100 dark:divide-navy-800 font-medium">
                  {result.sectionBreakdown.map((sec) => (
                    <tr key={sec.sectionName} className="hover:bg-navy-50/50 dark:hover:bg-navy-850/50">
                      <td className="py-3 font-bold text-navy-900 dark:text-white">
                        {sec.sectionName}
                      </td>
                      <td className="py-3 text-center text-navy-600 dark:text-navy-300">
                        {sec.attempted}/{sec.totalQuestions}
                      </td>
                      <td className="py-3 text-center text-mint-600 dark:text-mint-400 font-bold">
                        {sec.correct}
                      </td>
                      <td className="py-3 text-center text-navy-900 dark:text-white font-bold">
                        {sec.score}
                      </td>
                      <td className="py-3 text-right font-extrabold text-brand-600 dark:text-brand-400">
                        {sec.accuracy}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Recharts Bar Chart */}
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.sectionBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="sectionName" tick={{ fontSize: 10 }} interval={0} />
                  <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111827',
                      borderRadius: '12px',
                      border: '1px solid #1E293B',
                      color: '#F8FAFC',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="accuracy" name="Accuracy %" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

        {/* 4. AI Weakness Diagnosis */}
        <div className="p-6 sm:p-8 rounded-3xl bg-brand-50/60 dark:bg-brand-950/20 border border-brand-200/80 dark:border-brand-900/50 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-brand-600 text-white shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-navy-900 dark:text-white">
                  AI Mentor Diagnosis &amp; Weakness Identifier
                </h3>
                <p className="text-xs text-navy-500 dark:text-navy-400">
                  Targeted analysis generated to boost your score in the next exam attempt.
                </p>
              </div>
            </div>
            <button
              onClick={fetchAiWeaknesses}
              disabled={isLoadingAiTips}
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1.5"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoadingAiTips ? 'animate-spin' : ''}`} />
              <span>Refresh Diagnosis</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {weaknesses.map((item, idx) => (
              <Card key={idx} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-navy-900 dark:text-white">
                    {item.topic}
                  </span>
                  <Badge variant={item.severity === 'high' ? 'danger' : 'warning'} size="xs">
                    {item.severity} priority
                  </Badge>
                </div>
                <p className="text-xs text-navy-600 dark:text-navy-300 leading-relaxed">
                  {item.issueDescription}
                </p>
                <div className="text-[11px] text-brand-700 dark:text-brand-300 font-medium bg-brand-50/70 dark:bg-brand-950/50 p-2.5 rounded-xl border border-brand-100 dark:border-brand-900/40">
                  💡 <strong>Action Tip:</strong> {item.actionAdvice}
                </div>

                {drillFeedback?.topic === item.topic && (
                  <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300">
                    {drillFeedback.message}
                  </div>
                )}

                {onStartDrill && (
                  <button
                    type="button"
                    onClick={() => handleLaunchDrill(item.topic)}
                    className="w-full mt-2 py-1.5 px-3 rounded-lg bg-[#5147da] hover:bg-[#4338ca] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>Start 10-Question Drill on {item.topic}</span>
                  </button>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* 5. Complete Question Paper Review */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-navy-900 dark:text-white">
                Detailed Question Review &amp; Official Solutions
              </h2>
              <p className="text-xs text-navy-500 dark:text-navy-400">
                Review step-by-step solutions, correct answer keys, and your attempt choices.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 bg-navy-100/60 dark:bg-navy-900/60 p-1 rounded-2xl border border-navy-200/50 dark:border-navy-800/50 self-start sm:self-auto flex-wrap">
              {(['all', 'correct', 'incorrect', 'unattempted'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setFilterMode(mode)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                    filterMode === mode
                      ? 'bg-white dark:bg-navy-800 text-brand-600 dark:text-brand-400 shadow-xs'
                      : 'text-navy-600 dark:text-navy-400 hover:text-navy-900 dark:hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Question List */}
          <div className="space-y-4">
            {filteredQuestions.map((q, idx) => {
              const ans = result.userAnswers[q.id];
              const userOpt = ans ? ans.selectedOption : null;
              const isAttempted = userOpt !== null;
              const isCorrect = isAttempted && userOpt === q.correctAnswer;

              return (
                <Card key={q.id} className="p-6 space-y-4">
                  {/* Question header info */}
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-navy-100 dark:border-navy-800">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-navy-900 dark:text-white">
                        Question #{test.questions.findIndex((orig) => orig.id === q.id) + 1}
                      </span>
                      <Badge variant="brand" size="xs">
                        {q.section}
                      </Badge>
                    </div>

                    <Badge
                      variant={
                        !isAttempted ? 'neutral' : isCorrect ? 'mint' : 'danger'
                      }
                      size="xs"
                      dot
                    >
                      {!isAttempted ? 'Unattempted' : isCorrect ? 'Correct (+1)' : 'Incorrect (Neg Mark)'}
                    </Badge>
                  </div>

                  {/* Question text */}
                  <div className="text-sm font-semibold text-navy-900 dark:text-white leading-relaxed">
                    <MathRenderer text={q.questionText} />
                  </div>

                  {/* Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const letter = String.fromCharCode(65 + optIdx);
                      const isCandidateChoice = userOpt === optIdx;
                      const isCorrectChoice = q.correctAnswer === optIdx;

                      let borderClass = 'border-navy-200 dark:border-navy-800 bg-white dark:bg-navy-900';
                      if (isCorrectChoice) {
                        borderClass = 'border-mint-500 bg-mint-50/70 dark:bg-mint-950/40 text-mint-900 dark:text-mint-200 ring-1 ring-mint-500';
                      } else if (isCandidateChoice && !isCorrectChoice) {
                        borderClass = 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 ring-1 ring-rose-500';
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`p-3 rounded-2xl border text-xs font-medium flex items-start gap-2.5 ${borderClass}`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0 ${
                              isCorrectChoice
                                ? 'bg-mint-500 text-white'
                                : isCandidateChoice
                                ? 'bg-rose-500 text-white'
                                : 'bg-navy-100 dark:bg-navy-800 text-navy-700 dark:text-navy-300'
                            }`}
                          >
                            {letter}
                          </span>
                          <div className="pt-0.5 flex-1">
                            <MathRenderer text={opt} />
                          </div>
                          {isCorrectChoice && <Check className="w-4 h-4 text-mint-600 shrink-0 mt-0.5" />}
                          {isCandidateChoice && !isCorrectChoice && (
                            <X className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Step-by-step Solution */}
                  {q.explanation && (
                    <div className="p-4 rounded-2xl bg-navy-50/80 dark:bg-navy-850/80 border border-navy-200 dark:border-navy-800 text-xs text-navy-700 dark:text-navy-300 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-navy-900 dark:text-white">
                        <Lightbulb className="w-4 h-4 text-amber-500" />
                        <span>Step-by-Step Official Explanation:</span>
                      </div>
                      <div className="text-xs leading-relaxed text-navy-600 dark:text-navy-300">
                        <MathRenderer text={q.explanation} />
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
