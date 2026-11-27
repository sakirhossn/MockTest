import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Trophy,
  CheckCircle,
  Clock,
  Zap,
  ArrowRight,
  TrendingUp,
  FilePlus,
  Upload,
  BookOpen,
  Award,
  Train,
  Landmark,
  ChevronRight,
  Target,
  X,
  FileText,
  ShieldCheck,
  Check,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { ExamCategory, MockTest, TestResult, ExamPreset, ExamStageConfig } from '../../types/exam';
import { EXAM_CONFIGS, PRELOADED_TESTS } from '../../data/mockExams';
import { EXAM_PRESETS } from '../../data/examPresets';
import { getAllPYQPapers, convertPYQToMockTest, PYQPaper } from '../../data/pyqData';
import {
  getLocalResults,
  syncCloudTestResults,
  calculateAggregatedStats,
  AggregatedStats,
} from '../../services/storage/historyStore';
import { syncCloudQuestionBank } from '../../services/storage/questionBankStore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface DashboardProps {
  onStartPreloadedExam: (examCategory: ExamCategory) => void;
  onOpenGeneratorWithExam: (examCategory: ExamCategory) => void;
  onOpenGenerator: () => void;
  onViewResult: (result: TestResult) => void;
  onSelectStageForTest?: (exam: ExamPreset, stage: ExamStageConfig) => void;
  onNavigate?: (view: 'dashboard' | 'history' | 'syllabus' | 'questionBank' | 'pyq') => void;
  onStartPYQTest?: (test: MockTest) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onStartPreloadedExam,
  onOpenGeneratorWithExam,
  onOpenGenerator,
  onViewResult,
  onSelectStageForTest,
  onNavigate,
  onStartPYQTest,
}) => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [inspectExam, setInspectExam] = useState<ExamPreset | null>(null);
  const [pyqModalExam, setPyqModalExam] = useState<ExamPreset | null>(null);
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

  const filteredExams =
    selectedCategory === 'ALL'
      ? EXAM_PRESETS
      : EXAM_PRESETS.filter((e) => e.category === selectedCategory);

  const getCategoryCount = (cat: string) => {
    if (cat === 'ALL') return EXAM_PRESETS.length;
    return EXAM_PRESETS.filter((e) => e.category === cat).length;
  };

  const getPYQCountForExam = (examSlug: string) => {
    return allPYQs.filter(
      (p) => p.examSlug === examSlug || p.examSlug.replace(/_/g, '-') === examSlug.replace(/_/g, '-')
    ).length;
  };

  const getPYQPapersForExam = (examSlug: string) => {
    return allPYQs.filter(
      (p) => p.examSlug === examSlug || p.examSlug.replace(/_/g, '-') === examSlug.replace(/_/g, '-')
    );
  };

  useEffect(() => {
    const loaded = getLocalResults();
    setResults(loaded);
    setStats(calculateAggregatedStats(loaded));
    setAllPYQs(getAllPYQPapers());

    syncCloudTestResults().then((synced) => {
      if (synced) {
        setResults(synced);
        setStats(calculateAggregatedStats(synced));
      }
    });
    syncCloudQuestionBank().catch(() => {});
  }, []);

  // Format progression chart data
  const progressionData = [...results]
    .reverse()
    .slice(-6)
    .map((r, idx) => ({
      name: `Test ${idx + 1}`,
      score: r.percentage,
      accuracy: r.accuracy,
      title: r.testTitle,
    }));

  const getExamIcon = (category: string, slug?: string) => {
    if (category === 'RAILWAY' || slug?.includes('rrb')) {
      return <Train className="w-5 h-5 text-mint-500" />;
    }
    if (category === 'SSC' || slug?.includes('ssc')) {
      return <Award className="w-5 h-5 text-blue-500" />;
    }
    if (category === 'BANKING' || slug?.includes('ibps')) {
      return <Landmark className="w-5 h-5 text-amber-500" />;
    }
    if (category === 'STATE_PSC' || slug?.includes('wbpsc') || slug?.includes('wbcs')) {
      return <BookOpen className="w-5 h-5 text-purple-500" />;
    }
    return <Sparkles className="w-5 h-5 text-brand-500" />;
  };

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Hero SaaS Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-navy-950 via-brand-950 to-navy-900 text-white p-6 sm:p-10 shadow-premium border border-navy-800">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-brand-200 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI-Driven Indian Competitive Exam Simulator</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
            Master RRB, SSC, Banking &amp; WBPSC with Real Exam Patterns
          </h1>

          <p className="text-xs sm:text-sm text-navy-200/90 leading-relaxed max-w-2xl font-normal">
            Simulate authentic TCS iON / NTA examination portals with authentic Previous Year Questions,
            exact negative marking, KaTeX mathematical expressions, instant diagnostics, and document OCR.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              variant="mint"
              size="md"
              onClick={() => onStartPreloadedExam('rrb_ntpc')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Take Live RRB NTPC Mock
            </Button>

            <Button
              variant="outline"
              size="md"
              onClick={onOpenGenerator}
              leftIcon={<Upload className="w-4 h-4 text-brand-300" />}
              className="text-white border-white/20 hover:bg-white/10 hover:border-white/30"
            >
              Upload Question Paper / Notes
            </Button>
          </div>
        </div>

        {/* Ambient background glow */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-brand-600/20 via-brand-500/10 to-transparent pointer-events-none hidden md:block" />
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
      </section>

      {/* 2. Key Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverable className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 border border-brand-100 dark:border-brand-900/50">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-navy-500 dark:text-navy-400 font-medium">
              Tests Attempted
            </div>
            <div className="text-xl sm:text-2xl font-black text-navy-900 dark:text-white mt-0.5">
              {stats.totalTests}
            </div>
          </div>
        </Card>

        <Card hoverable className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-mint-50 dark:bg-mint-950/60 text-mint-600 dark:text-mint-400 flex items-center justify-center shrink-0 border border-mint-100 dark:border-mint-900/50">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-navy-500 dark:text-navy-400 font-medium">
              Overall Accuracy
            </div>
            <div className="text-xl sm:text-2xl font-black text-navy-900 dark:text-white mt-0.5">
              {stats.avgAccuracy}%
            </div>
          </div>
        </Card>

        <Card hoverable className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-100 dark:border-amber-900/50">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-navy-500 dark:text-navy-400 font-medium">
              Average Speed
            </div>
            <div className="text-xl sm:text-2xl font-black text-navy-900 dark:text-white mt-0.5">
              {stats.avgTimePerQuestion}s <span className="text-xs font-normal text-navy-400">/Q</span>
            </div>
          </div>
        </Card>

        <Card hoverable className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-100 dark:border-blue-900/50">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-navy-500 dark:text-navy-400 font-medium">
              Practice Time
            </div>
            <div className="text-xl sm:text-2xl font-black text-navy-900 dark:text-white mt-0.5">
              {stats.totalTimeMinutes} <span className="text-xs font-normal text-navy-400">min</span>
            </div>
          </div>
        </Card>
      </section>

      {/* 3. Target Exam Portals */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2.5">
              <span>Target Exam Portals</span>
              <Badge variant="brand" size="xs">
                {EXAM_PRESETS.length} Official Presets
              </Badge>
            </h2>
            <p className="text-xs text-navy-500 dark:text-navy-400 mt-0.5">
              Select an exam to launch full authentic mocks, view official syllabi, or generate custom papers.
            </p>
          </div>

          {onNavigate && (
            <div className="flex items-center gap-3 self-start sm:self-auto flex-wrap text-xs">
              <button
                onClick={() => onNavigate('pyq')}
                className="font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Practice PYQs</span>
                <ChevronRight className="w-3 h-3" />
              </button>
              <span className="text-navy-300 dark:text-navy-700 hidden sm:inline">&bull;</span>
              <button
                onClick={() => onNavigate('syllabus')}
                className="font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
              >
                <span>View Full Syllabi &amp; Rules</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-1 pb-1">
          {categories.map((cat) => {
            const count = getCategoryCount(cat);
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  isSelected
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/25'
                    : 'bg-white dark:bg-navy-900 text-navy-600 dark:text-navy-400 border border-navy-200/80 dark:border-navy-800 hover:bg-navy-50 dark:hover:bg-navy-800'
                }`}
              >
                <span>{cat.replace('_', ' ')}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Exam Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredExams.map((exam) => {
            const firstStage = exam.stages[0];
            const examIcon = getExamIcon(exam.category, exam.slug);
            const pyqCount = getPYQCountForExam(exam.slug);

            return (
              <Card
                key={exam.id}
                hoverable
                className="p-5 flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-navy-50 dark:bg-navy-800 border border-navy-200/80 dark:border-navy-700/60">
                      {examIcon}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="brand" size="xs">
                        {exam.category.replace('_', ' ')}
                      </Badge>
                      {firstStage && (
                        <Badge variant="neutral" size="xs">
                          {firstStage.stageSlug.replace(/_/g, ' ')}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-base text-navy-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition">
                      {exam.name}
                    </h3>
                    <p className="text-xs text-navy-500 dark:text-navy-400 line-clamp-2 mt-1 leading-relaxed">
                      {exam.description}
                    </p>
                  </div>

                  {firstStage && (
                    <div className="text-[11px] text-navy-600 dark:text-navy-400 space-y-1.5 pt-2 border-t border-navy-100 dark:border-navy-800/80">
                      <div className="flex justify-between">
                        <span className="text-navy-500">Marking:</span>
                        <span className="font-semibold text-navy-900 dark:text-white">
                          +{firstStage.marksPerCorrect} &bull; -{firstStage.negativeMarkPerWrong.toFixed(2)} Neg
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-navy-500">Format:</span>
                        <span className="font-semibold text-navy-800 dark:text-navy-200">
                          {firstStage.totalQuestions} Qs &bull; {firstStage.durationMinutes}m
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onStartPreloadedExam(exam.slug as ExamCategory)}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    className="w-full"
                  >
                    Start Live Mock
                  </Button>

                  <div className="grid grid-cols-3 gap-1.5">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => onOpenGeneratorWithExam(exam.slug as ExamCategory)}
                      title="Generate custom AI Mock Paper"
                      leftIcon={<Sparkles className="w-3 h-3 text-brand-500" />}
                      className="px-2"
                    >
                      AI Paper
                    </Button>

                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setPyqModalExam(exam)}
                      title="Practice Authentic Previous Year Question Papers"
                      leftIcon={<FileText className="w-3 h-3 text-amber-500" />}
                      className="px-2 border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                    >
                      PYQ{pyqCount > 0 ? ` (${pyqCount})` : ''}
                    </Button>

                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setInspectExam(exam)}
                      title="Inspect official syllabus & pattern rules"
                      leftIcon={<BookOpen className="w-3 h-3 text-purple-500" />}
                      className="px-2"
                    >
                      Syllabus
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4. Performance Progression & Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score Progression Line Chart */}
        <Card className="lg:col-span-2 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-600" />
              <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
                Score &amp; Accuracy Progression
              </h3>
            </div>
            <span className="text-xs text-navy-400 font-medium">Recent Attempts</span>
          </div>

          <div className="h-64 w-full">
            {progressionData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-navy-200 dark:border-navy-800 rounded-2xl space-y-2">
                <TrendingUp className="w-8 h-8 text-navy-300 dark:text-navy-600" />
                <p className="text-xs text-navy-500 dark:text-navy-400">
                  No mock attempts recorded yet. Take your first mock to view performance graphs!
                </p>
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => onStartPreloadedExam('rrb_ntpc')}
                >
                  Start First Test
                </Button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111827',
                      borderRadius: '12px',
                      border: '1px solid #1E293B',
                      color: '#F8FAFC',
                      fontSize: '11px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#4F46E5"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#4F46E5' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    name="Accuracy %"
                    stroke="#10B981"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* Subject-Wise Accuracy Bar Chart */}
        <Card className="p-6 space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-mint-600" />
              <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
                Subject Accuracy
              </h3>
            </div>
            <span className="text-xs text-navy-400 font-medium">Domain Breakdown</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  stats.subjectBreakdown.length > 0
                    ? stats.subjectBreakdown
                    : [
                        { name: 'Quant', accuracy: 75 },
                        { name: 'Reasoning', accuracy: 90 },
                        { name: 'Awareness', accuracy: 80 },
                        { name: 'English', accuracy: 70 },
                      ]
                }
                layout="vertical"
                margin={{ top: 5, right: 20, left: 25, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={75} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderRadius: '12px',
                    border: '1px solid #1E293B',
                    color: '#F8FAFC',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#10B981" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      {/* 5. Recent Test History Table */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
            Recent Mock Test Records
          </h3>
          {onNavigate && results.length > 0 && (
            <button
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
              View Full History ({results.length})
            </button>
          )}
        </div>

        {results.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-navy-200 dark:border-navy-800 rounded-2xl space-y-2">
            <Trophy className="w-8 h-8 text-navy-300 dark:text-navy-600 mx-auto" />
            <p className="text-xs text-navy-500 dark:text-navy-400">
              No completed mock tests yet. Launch an exam from the presets above to start building your record!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-navy-200/80 dark:border-navy-800 text-navy-400 font-semibold">
                  <th className="pb-3">Test Title</th>
                  <th className="pb-3 text-center">Score</th>
                  <th className="pb-3 text-center">Accuracy</th>
                  <th className="pb-3 text-center">Cut-off Benchmark</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {results.slice(0, 5).map((r) => (
                  <tr key={r.id} className="hover:bg-navy-50/70 dark:hover:bg-navy-850/50 transition">
                    <td className="py-3.5">
                      <div className="font-bold text-navy-900 dark:text-white">{r.testTitle}</div>
                      <div className="text-[10px] text-navy-400">
                        {new Date(r.completedAt).toLocaleDateString()} &bull; {Math.round(r.timeTakenSeconds / 60)} mins
                      </div>
                    </td>
                    <td className="py-3.5 text-center font-black text-navy-900 dark:text-white">
                      {r.totalScore} / {r.maxScore}
                    </td>
                    <td className="py-3.5 text-center font-bold text-brand-600 dark:text-brand-400">
                      {r.accuracy}%
                    </td>
                    <td className="py-3.5 text-center">
                      <Badge variant={r.clearedCutoff ? 'mint' : 'warning'} size="xs" dot>
                        {r.clearedCutoff ? 'Cleared Cutoff' : 'Target Gap'}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => onViewResult(r)}
                      >
                        Review Paper
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Syllabus Modal on Dashboard */}
      {inspectExam && (
        <Modal
          isOpen={!!inspectExam}
          onClose={() => setInspectExam(null)}
          maxWidth="2xl"
          title={`${inspectExam.name} Official Syllabus & Rules`}
          description={inspectExam.description}
        >
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {inspectExam.stages.map((stage) => (
              <div key={stage.id} className="space-y-4">
                <div className="p-3.5 bg-brand-50 dark:bg-brand-950/40 rounded-2xl border border-brand-100 dark:border-brand-900/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-extrabold text-brand-900 dark:text-brand-200 text-sm">
                      {stage.stageName}
                    </span>
                    <p className="text-navy-500 dark:text-navy-400 mt-0.5">{stage.sourceTitle}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="mint" size="xs">
                      Verified: {stage.verificationDate}
                    </Badge>
                    <span className="text-navy-400 text-[10px] block mt-0.5">{stage.notificationVersion}</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                    Subject Distribution &amp; Topics
                  </h4>
                  {stage.subjects.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-3.5 rounded-2xl border border-navy-200 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-850/50 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-navy-900 dark:text-white">
                        <span>{sub.name}</span>
                        <span className="text-brand-600 dark:text-brand-400 font-semibold">
                          {sub.questionCount} Qs ({sub.questionCount * sub.marksPerQuestion} Marks)
                          {sub.durationMinutes ? ` &bull; ${sub.durationMinutes} min limit` : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {sub.topics.map((top, idx) => (
                          <span
                            key={idx}
                            className="bg-white dark:bg-navy-800 text-navy-700 dark:text-navy-300 text-[11px] px-2.5 py-1 rounded-lg border border-navy-200 dark:border-navy-700 font-medium"
                          >
                            {top}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const ex = inspectExam;
                      setInspectExam(null);
                      if (onSelectStageForTest) {
                        onSelectStageForTest(ex, stage);
                      } else {
                        onStartPreloadedExam(ex.slug as ExamCategory);
                      }
                    }}
                    leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                  >
                    Start Mock Test for {stage.stageName}
                  </Button>
                </div>
              </div>
            ))}

            <div className="pt-4 flex justify-end border-t border-navy-100 dark:border-navy-800">
              <Button variant="outline" size="sm" onClick={() => setInspectExam(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Quick PYQ Selection Modal */}
      {pyqModalExam && (
        <Modal
          isOpen={!!pyqModalExam}
          onClose={() => setPyqModalExam(null)}
          maxWidth="xl"
          title={`${pyqModalExam.name} Previous Year Papers`}
          description="Official authentic shift papers & memory-based question sets"
        >
          <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
            {getPYQPapersForExam(pyqModalExam.slug).length === 0 ? (
              <div className="text-center p-8 border border-dashed border-navy-200 dark:border-navy-800 rounded-2xl space-y-3">
                <FileText className="w-8 h-8 text-navy-400 mx-auto" />
                <p className="text-xs text-navy-600 dark:text-navy-400">
                  No preloaded PYQ papers found specifically for {pyqModalExam.name}.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setPyqModalExam(null);
                    if (onNavigate) onNavigate('pyq');
                  }}
                >
                  Browse Full PYQ Library
                </Button>
              </div>
            ) : (
              getPYQPapersForExam(pyqModalExam.slug).map((paper) => (
                <div
                  key={paper.id}
                  className="p-4 rounded-2xl border border-navy-200 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-850/50 hover:border-amber-400 dark:hover:border-amber-500/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="warning" size="xs">
                        {paper.year} &bull; {paper.shift}
                      </Badge>
                      <span className="text-[11px] text-navy-400 font-medium">
                        {paper.durationMinutes}m &bull; {paper.questions.length} Qs
                      </span>
                    </div>
                    <h4 className="font-bold text-xs text-navy-900 dark:text-white">
                      {paper.title}
                    </h4>
                    <p className="text-[11px] text-navy-500 line-clamp-1">{paper.sourceReference}</p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const p = paper;
                      setPyqModalExam(null);
                      if (onStartPYQTest) {
                        onStartPYQTest(convertPYQToMockTest(p));
                      } else {
                        onStartPreloadedExam(p.examSlug as ExamCategory);
                      }
                    }}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    className="whitespace-nowrap"
                  >
                    Take Live Mock
                  </Button>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-navy-100 dark:border-navy-800 flex items-center justify-between text-xs">
            <span className="text-navy-400">
              Official negative marking &amp; solution keys included.
            </span>
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                setPyqModalExam(null);
                if (onNavigate) onNavigate('pyq');
              }}
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              All Exams PYQ Portal
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
};
