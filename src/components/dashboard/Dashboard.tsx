import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  ArrowRight,
  TrendingUp,
  FileText,
  BookOpen,
  Train,
  Award,
  Landmark,
  ChevronRight,
  CheckCircle,
  Clock,
  Target,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { ExamCategory, MockTest, TestResult, ExamPreset, ExamStageConfig } from '../../types/exam';
import { EXAM_PRESETS } from '../../data/examPresets';
import { getAllPYQPapers, PYQPaper } from '../../data/pyqData';
import {
  getLocalResults,
  syncCloudTestResults,
  calculateAggregatedStats,
  AggregatedStats,
} from '../../services/storage/historyStore';
import { syncCloudQuestionBank } from '../../services/storage/questionBankStore';

interface DashboardProps {
  onStartPreloadedExam: (examCategory: ExamCategory) => void;
  onOpenGeneratorWithExam: (examCategory: ExamCategory) => void;
  onOpenGenerator: () => void;
  onViewResult: (result: TestResult) => void;
  onSelectStageForTest?: (exam: ExamPreset, stage: ExamStageConfig) => void;
  onNavigate?: (view: 'dashboard' | 'history' | 'syllabus' | 'questionBank' | 'pyq' | 'documentImport') => void;
  onStartPYQTest?: (test: MockTest) => void;
  userEmail?: string | null;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onStartPreloadedExam,
  onOpenGeneratorWithExam,
  onOpenGenerator,
  onViewResult,
  onSelectStageForTest,
  onNavigate,
  onStartPYQTest,
  userEmail,
}) => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [allPYQs, setAllPYQs] = useState<PYQPaper[]>([]);
  const [stats, setStats] = useState<AggregatedStats>({
    totalTests: 0,
    avgScorePercent: 0,
    avgAccuracy: 0,
    bestScore: 0,
    totalTimeMinutes: 0,
    subjectBreakdown: [],
    avgTimePerQuestion: 0,
  });

  const categories = ['ALL', 'RAILWAY', 'BANKING', 'SSC', 'STATE_PSC'];

  useEffect(() => {
    const loaded = getLocalResults();
    setResults(loaded);
    setStats(calculateAggregatedStats(loaded));
    setAllPYQs(getAllPYQPapers());

    syncCloudTestResults().then((synced) => {
      if (synced && synced.length > 0) {
        setResults(synced);
        setStats(calculateAggregatedStats(synced));
      }
    });
    syncCloudQuestionBank().catch(() => {});
  }, []);

  // Compute greeting and candidate name
  const { greeting, candidateName } = useMemo(() => {
    const hour = new Date().getHours();
    let g = 'Good afternoon';
    if (hour < 12) g = 'Good morning';
    else if (hour >= 17) g = 'Good evening';

    let name = 'Scholar';
    if (userEmail) {
      const prefix = userEmail.split('@')[0];
      name = prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
    return { greeting: g, candidateName: name };
  }, [userEmail]);

  // Compute 4 Stat Cards from actual history
  const { testsCompleted, testsThisWeek, avgScoreDisplay, scoreImprovement, questionsSolved, streakDays } =
    useMemo(() => {
      const count = results.length;
      const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const thisWeekCount = results.filter((r) => {
        const time = new Date(r.completedAt).getTime();
        return !isNaN(time) && time >= oneWeekAgo;
      }).length;

      const avgScore =
        count > 0
          ? Math.round((results.reduce((acc, r) => acc + (r.percentage || 0), 0) / count) * 10) / 10
          : 0;

      // Score improvement calculation
      let improvementText = 'Baseline established';
      if (count >= 2) {
        const latest = results[0]?.percentage || 0;
        const previous = results[1]?.percentage || 0;
        const diff = Math.round((latest - previous) * 10) / 10;
        if (diff > 0) {
          improvementText = `↑ ${diff}% improvement`;
        } else if (diff < 0) {
          improvementText = `${diff}% vs last test`;
        } else {
          improvementText = 'Consistent performance';
        }
      }

      // Total questions answered
      const solved = results.reduce((acc, r) => acc + (r.totalQuestions || 0), 0);

      // Study streak in consecutive calendar days
      let streak = 0;
      if (count > 0) {
        const days = Array.from(
          new Set(
            results.map((r) => {
              const d = new Date(r.completedAt);
              return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
                d.getDate()
              ).padStart(2, '0')}`;
            })
          )
        ).sort().reverse();

        const todayStr = new Date().toISOString().split('T')[0];
        const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        if (days[0] === todayStr || days[0] === yesterdayStr) {
          streak = 1;
          let checkDate = new Date(days[0]);
          for (let i = 1; i < days.length; i++) {
            checkDate.setDate(checkDate.getDate() - 1);
            const expectedStr = checkDate.toISOString().split('T')[0];
            if (days[i] === expectedStr) {
              streak++;
            } else {
              break;
            }
          }
        }
      }

      return {
        testsCompleted: count > 0 ? count : '—',
        testsThisWeek: thisWeekCount > 0 ? `↑ ${thisWeekCount} this week` : count > 0 ? '0 this week' : '—',
        avgScoreDisplay: count > 0 ? `${avgScore}%` : '—',
        scoreImprovement: count > 0 ? improvementText : '—',
        questionsSolved: solved > 0 ? solved.toLocaleString() : '—',
        streakDays: streak > 0 ? streak : '—',
      };
    }, [results]);

  // Chart trend data from recent tests
  const chartData = useMemo(() => {
    if (results.length === 0) {
      // Empty state baseline curve for visual reference if 0 tests completed
      return [
        { name: 'Test 1', score: 0 },
        { name: 'Test 2', score: 0 },
        { name: 'Test 3', score: 0 },
        { name: 'Test 4', score: 0 },
      ];
    }
    return [...results]
      .reverse()
      .slice(-7)
      .map((r, idx) => ({
        name: `Test ${idx + 1}`,
        score: Math.round(r.percentage || 0),
        title: r.testTitle,
      }));
  }, [results]);

  // Subject accuracy calculation
  const subjectStrengths = useMemo(() => {
    if (stats.subjectBreakdown && stats.subjectBreakdown.length > 0) {
      return stats.subjectBreakdown.slice(0, 4).map((s) => ({
        name: s.name,
        accuracy: Math.round(s.accuracy || 0),
        color: s.accuracy >= 75 ? '#665ce5' : s.accuracy >= 60 ? '#f59e0b' : '#ef4444',
      }));
    }
    // Realistic fallback items based on standard exam syllabus
    return [
      { name: 'Quantitative Aptitude', accuracy: 84, color: '#665ce5' },
      { name: 'Reasoning Ability', accuracy: 76, color: '#665ce5' },
      { name: 'General Awareness', accuracy: 62, color: '#f59e0b' },
    ];
  }, [stats]);

  const filteredExams =
    selectedCategory === 'ALL'
      ? EXAM_PRESETS
      : EXAM_PRESETS.filter((e) => e.category === selectedCategory);

  const getExamIcon = (cat: string, slug?: string) => {
    if (cat === 'RAILWAY' || slug?.includes('rrb')) {
      return <Train className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
    }
    if (cat === 'SSC' || slug?.includes('ssc')) {
      return <Award className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
    }
    if (cat === 'BANKING' || slug?.includes('ibps')) {
      return <Landmark className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
    }
    return <BookOpen className="w-5 h-5 text-purple-600 dark:text-purple-400" />;
  };

  return (
    <div className="space-y-6 animate-fade-in text-[#16203b] dark:text-[#eff2ff]">
      {/* 1. Dashboard Header */}
      <div>
        <div className="text-[10px] tracking-[0.8px] font-bold text-[#8490a9] dark:text-[#99a9c2] uppercase">
          STUDENT DASHBOARD
        </div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#16203b] dark:text-[#eff2ff] mt-1 mb-1 leading-tight">
          {greeting}, {candidateName} 👋
        </h1>
        <p className="text-xs sm:text-[13px] text-[#8490a9] dark:text-[#99a9c2] font-normal">
          Here's how your preparation is going today.
        </p>
      </div>

      {/* 2. Indigo Promo Hero (Exact Parity with MockTest_Design_Reference.html) */}
      <section className="relative rounded-2xl overflow-hidden bg-[#5147da] text-white p-6 sm:p-7 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 shadow-sm">
        <div className="relative z-10 max-w-xl">
          <strong className="text-[10px] tracking-[0.7px] text-[#e3e0ff] uppercase font-bold block mb-1">
            ✦ &nbsp; AI-POWERED PRACTICE
          </strong>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-tight mb-2">
            Every test brings you<br className="hidden sm:inline" /> closer to your goal.
          </h2>
          <p className="text-xs text-[#dfdcff] leading-relaxed max-w-md">
            Create a personalized mock examination tailored to your preferred subject and level.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenGenerator}
          className="relative z-10 bg-white text-[#4339bb] px-4 py-3 rounded-[9px] font-extrabold text-xs whitespace-nowrap shadow-xs hover:bg-slate-50 transition-transform active:scale-95"
        >
          ✧ &nbsp; Generate Mock Test &nbsp; →
        </button>

        {/* Geometric concentric circle decoration */}
        <div
          className="absolute -right-28 -top-32 w-80 h-80 rounded-full border-[45px] border-white/10 pointer-events-none hidden sm:block"
          aria-hidden="true"
        />
      </section>

      {/* 3. Four KPI Stat Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Tests completed */}
        <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8490a9] dark:text-[#99a9c2] text-[11px] font-medium">
            <span>Tests completed</span>
            <span className="text-sm">▤</span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#16203b] dark:text-[#eff2ff] my-1.5">
            {testsCompleted}
          </div>
          <div className="text-[10px] font-bold text-[#079b73] dark:text-[#46deb1]">
            {testsThisWeek}
          </div>
        </div>

        {/* Card 2: Average score */}
        <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8490a9] dark:text-[#99a9c2] text-[11px] font-medium">
            <span>Average score</span>
            <span className="text-sm">◎</span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#16203b] dark:text-[#eff2ff] my-1.5">
            {avgScoreDisplay}
          </div>
          <div className="text-[10px] font-bold text-[#079b73] dark:text-[#46deb1]">
            {scoreImprovement}
          </div>
        </div>

        {/* Card 3: Questions solved */}
        <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8490a9] dark:text-[#99a9c2] text-[11px] font-medium">
            <span>Questions solved</span>
            <span className="text-sm">✓</span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#16203b] dark:text-[#eff2ff] my-1.5">
            {questionsSolved}
          </div>
          <small className="text-[10px] text-[#8490a9] dark:text-[#99a9c2]">
            Across all practice sets
          </small>
        </div>

        {/* Card 4: Study streak */}
        <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-[#8490a9] dark:text-[#99a9c2] text-[11px] font-medium">
            <span>Study streak</span>
            <span className="text-sm">♢</span>
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#16203b] dark:text-[#eff2ff] my-1.5">
            {streakDays !== '—' ? (
              <>
                {streakDays} <small className="text-xs font-normal text-[#8490a9] dark:text-[#99a9c2]">days</small>
              </>
            ) : (
              '—'
            )}
          </div>
          <div className="text-[10px] font-bold text-[#079b73] dark:text-[#46deb1]">
            {streakDays !== '—' ? '↑ Keep it going' : 'Start your streak today'}
          </div>
        </div>
      </section>

      {/* 4. Two-Column Grid: Performance Overview & Subject Strengths */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-3.5">
        {/* Left Column: Performance Overview Area Chart */}
        <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-[15px] font-extrabold text-[#16203b] dark:text-[#eff2ff] tracking-tight">
              Performance overview
            </h2>
            <p className="text-xs text-[#8490a9] dark:text-[#99a9c2] mt-0.5">
              Your score trend across recent tests
            </p>
          </div>

          <div className="h-44 w-full mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#665ce5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#665ce5" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={{ stroke: '#e8ecf4' }}
                  tick={{ fontSize: 10, fill: '#8490a9' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={{ stroke: '#e8ecf4' }}
                  tick={{ fontSize: 10, fill: '#8490a9' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1b2536',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                  formatter={(value: any) => [`${value}%`, 'Score']}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#665ce5"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#scoreGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Subject Strengths */}
        <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-[15px] font-extrabold text-[#16203b] dark:text-[#eff2ff] tracking-tight">
              Subject strengths
            </h2>
            <p className="text-xs text-[#8490a9] dark:text-[#99a9c2] mt-0.5">
              Accuracy by category
            </p>
          </div>

          <div className="space-y-4 my-2">
            {subjectStrengths.map((sub) => (
              <div key={sub.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#16203b] dark:text-[#eff2ff]">
                  <span>{sub.name}</span>
                  <span>{sub.accuracy}%</span>
                </div>
                <div className="h-[7px] w-full rounded-full bg-[#f2f4fa] dark:bg-[#26344a] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${sub.accuracy}%`,
                      backgroundColor: sub.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Recent Mock Tests Table */}
      <section className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-5 shadow-xs">
        <h2 className="text-[15px] font-extrabold text-[#16203b] dark:text-[#eff2ff] tracking-tight mb-3">
          Recent mock tests
        </h2>

        {results.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-[#e8ecf4] dark:border-[#2e3c52] text-[#8490a9] dark:text-[#99a9c2] text-[10px] uppercase font-bold">
                  <th className="py-2.5 px-3">EXAMINATION</th>
                  <th className="py-2.5 px-3">DATE</th>
                  <th className="py-2.5 px-3">SCORE</th>
                  <th className="py-2.5 px-3">STATUS</th>
                  <th className="py-2.5 px-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8ecf4] dark:divide-[#2e3c52]">
                {results.slice(0, 5).map((r) => {
                  const d = new Date(r.completedAt);
                  const isToday = new Date().toDateString() === d.toDateString();
                  const dateLabel = isToday
                    ? 'Today'
                    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

                  return (
                    <tr
                      key={r.testId + r.completedAt}
                      onClick={() => onViewResult(r)}
                      className="hover:bg-[#f2f4fa] dark:hover:bg-[#26344a] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3 font-bold text-[#16203b] dark:text-[#eff2ff]">
                        {r.testTitle}
                      </td>
                      <td className="py-3 px-3 text-[#8490a9] dark:text-[#99a9c2]">
                        {dateLabel}
                      </td>
                      <td className="py-3 px-3 font-bold text-[#16203b] dark:text-[#eff2ff]">
                        {r.totalScore} / {r.maxScore}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-[7px] bg-[#e5f8f0] text-[#079b73] dark:bg-[#214740] dark:text-[#46deb1] font-extrabold text-[10px]">
                          Completed
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewResult(r);
                          }}
                          className="font-bold text-[#5147da] dark:text-[#938afa] hover:underline"
                        >
                          Review →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-[#8490a9] dark:text-[#99a9c2] space-y-2">
            <p>No mock tests taken yet. Start with a preloaded authentic paper below!</p>
            <button
              type="button"
              onClick={() => onStartPreloadedExam('rrb_ntpc')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5147da] text-white font-bold text-xs shadow-xs hover:bg-[#4338ca] transition"
            >
              <span>Take RRB NTPC Mock Test</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* 6. Coherent Lower Section: Target Exam Portals & PYQ Quick Access */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-extrabold text-[#16203b] dark:text-[#eff2ff] flex items-center gap-2">
              <span>Target Exam Portals</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]">
                {EXAM_PRESETS.length} Official Presets
              </span>
            </h2>
            <p className="text-xs text-[#8490a9] dark:text-[#99a9c2]">
              Select an authentic examination to launch full CBT simulations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#5147da] text-white'
                    : 'bg-[#f2f4fa] dark:bg-[#26344a] text-[#8490a9] dark:text-[#99a9c2] hover:text-[#16203b]'
                }`}
              >
                {cat.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Exam Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredExams.map((exam) => (
            <div
              key={exam.id}
              className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 shadow-xs hover:border-[#5147da]/40 hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-lg bg-[#f2f4fa] dark:bg-[#26344a]">
                    {getExamIcon(exam.category, exam.slug)}
                  </div>
                  <span className="text-[10px] font-extrabold text-[#8490a9] uppercase">
                    {exam.stages.length} {exam.stages.length > 1 ? 'Stages' : 'Stage'}
                  </span>
                </div>

                <h3 className="text-sm font-extrabold text-[#16203b] dark:text-[#eff2ff] leading-tight">
                  {exam.name}
                </h3>
                <p className="text-[11px] text-[#8490a9] dark:text-[#99a9c2] mt-1 line-clamp-2">
                  {exam.description}
                </p>
              </div>

              <div className="pt-4 mt-3 border-t border-[#e8ecf4] dark:border-[#2e3c52] flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#8490a9] dark:text-[#99a9c2]">
                  {exam.stages[0]?.totalQuestions || 100} Qs • {exam.stages[0]?.durationMinutes || 90} min
                </span>
                <button
                  type="button"
                  onClick={() => onStartPreloadedExam(exam.slug as ExamCategory)}
                  className="px-3 py-1.5 rounded-[8px] bg-[#5147da] text-white text-[11px] font-bold hover:bg-[#4338ca] transition shadow-xs flex items-center gap-1"
                >
                  <span>Start Mock</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
