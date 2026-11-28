import React, { useState, useEffect } from 'react';
import {
  FileText,
  Search,
  Sparkles,
  Train,
  Award,
  Landmark,
  BookOpen,
  Clock,
  CheckCircle2,
  ChevronRight,
  Eye,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  RefreshCw,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { PYQPaper, getAllPYQPapers, convertPYQToMockTest } from '../../data/pyqData';
import { EXAM_CONFIGS } from '../../data/mockExams';
import { EXAM_PRESETS } from '../../data/examPresets';
import { MockTest, ExamCategory } from '../../types/exam';
import { fetchPYQWithAI } from '../../services/ai/aiService';
import { MathRenderer } from '../common/MathRenderer';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface PYQViewProps {
  onStartTest: (test: MockTest) => void;
  onSelectExam?: (exam: ExamCategory) => void;
  initialExamFilter?: string;
}

export const PYQView: React.FC<PYQViewProps> = ({
  onStartTest,
  onSelectExam,
  initialExamFilter,
}) => {
  const [papers, setPapers] = useState<PYQPaper[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedExamSlug, setSelectedExamSlug] = useState<string>(initialExamFilter || 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [previewPaper, setPreviewPaper] = useState<PYQPaper | null>(null);
  const [isFetchModalOpen, setIsFetchModalOpen] = useState<boolean>(false);

  // AI Fetch form state
  const [fetchExamSlug, setFetchExamSlug] = useState<string>('rrb_ntpc');
  const [fetchYear, setFetchYear] = useState<number>(2023);
  const [fetchShift, setFetchShift] = useState<string>('Shift 1 (Morning)');
  const [fetchCount, setFetchCount] = useState<number>(10);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [fetchProgress, setFetchProgress] = useState<string>('');
  const [fetchError, setFetchError] = useState<string>('');

  useEffect(() => {
    setPapers(getAllPYQPapers());
  }, []);

  useEffect(() => {
    if (initialExamFilter) {
      setSelectedExamSlug(initialExamFilter);
    }
  }, [initialExamFilter]);

  // Filter papers
  const filteredPapers = papers.filter((paper) => {
    if (selectedCategory !== 'ALL' && paper.category !== selectedCategory) return false;
    if (selectedYear !== 'ALL' && paper.year.toString() !== selectedYear) return false;
    if (selectedExamSlug !== 'ALL' && paper.examSlug !== selectedExamSlug) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = paper.title.toLowerCase().includes(q);
      const matchExam = paper.examName.toLowerCase().includes(q);
      const matchYear = paper.year.toString().includes(q);
      const matchRef = paper.sourceReference.toLowerCase().includes(q);
      if (!matchTitle && !matchExam && !matchYear && !matchRef) return false;
    }
    return true;
  });

  const getCategoryCount = (cat: string) => {
    if (cat === 'ALL') return papers.length;
    return papers.filter((p) => p.category === cat).length;
  };

  const getCategoryBadgeVariant = (cat: string): 'mint' | 'brand' | 'warning' | 'neutral' => {
    switch (cat) {
      case 'RAILWAY':
        return 'mint';
      case 'SSC':
        return 'brand';
      case 'BANKING':
        return 'warning';
      default:
        return 'neutral';
    }
  };

  const getExamIcon = (cat: string) => {
    switch (cat) {
      case 'RAILWAY':
        return <Train className="w-3.5 h-3.5 text-mint-500" />;
      case 'SSC':
        return <Award className="w-3.5 h-3.5 text-brand-500" />;
      case 'BANKING':
        return <Landmark className="w-3.5 h-3.5 text-amber-500" />;
      case 'STATE_PSC':
        return <BookOpen className="w-3.5 h-3.5 text-purple-500" />;
      default:
        return <FileText className="w-3.5 h-3.5 text-brand-500" />;
    }
  };

  const handleStartExam = (paper: PYQPaper) => {
    const test = convertPYQToMockTest(paper);
    if (onSelectExam) {
      onSelectExam(paper.examSlug as ExamCategory);
    }
    onStartTest(test);
  };

  const handleFetchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsFetching(true);
    setFetchError('');
    setFetchProgress('Initiating PYQ Archival Agent...');

    try {
      const matchedPreset = EXAM_PRESETS.find((p) => p.slug === fetchExamSlug || p.id === fetchExamSlug);
      const matchedConfig = EXAM_CONFIGS.find((c) => c.id === fetchExamSlug);
      const examName = matchedPreset?.name || matchedConfig?.name || fetchExamSlug;
      const cat = (matchedPreset?.category as any) || 'RAILWAY';

      const newPaper = await fetchPYQWithAI(
        {
          examName,
          examSlug: fetchExamSlug,
          category: cat,
          year: fetchYear,
          shift: fetchShift,
          questionCount: fetchCount,
        },
        (msg) => setFetchProgress(msg)
      );

      setPapers(getAllPYQPapers());
      setIsFetchModalOpen(false);
      setPreviewPaper(newPaper);
    } catch (err: any) {
      setFetchError(err.message || 'Failed to fetch PYQ paper. Please check API Key in Settings.');
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-fadeIn">
      {/* 1. Header Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-navy-950 via-brand-950 to-navy-900 text-white p-6 sm:p-10 shadow-premium border border-brand-900/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 backdrop-blur border border-amber-500/30 text-xs font-semibold text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            100% Authentic Previous Year Papers (PYQs)
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Practice Official Past Papers in Real CBT Exam Simulation
          </h1>

          <p className="text-xs sm:text-sm text-navy-200/90 leading-relaxed max-w-2xl">
            Experience authentic exam conditions with official past shift papers from RRB NTPC, RRB Group D,
            SSC CGL, CHSL, MTS, IBPS/SBI PO &amp; Clerk, and State PSCs. Complete with original marking rules and KaTeX-verified explanations.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsFetchModalOpen(true)}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Fetch More PYQs with AI
            </Button>

            <div className="text-xs text-navy-300 flex items-center gap-1.5 pl-2">
              <CheckCircle2 className="w-4 h-4 text-mint-400" />
              <span className="font-medium">{papers.length} Authentic Shift Papers Available</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Filters & Search Bar */}
      <div className="space-y-4">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {[
            { id: 'ALL', label: 'All Exams' },
            { id: 'RAILWAY', label: 'Railway' },
            { id: 'SSC', label: 'SSC' },
            { id: 'BANKING', label: 'Banking' },
            { id: 'STATE_PSC', label: 'State PSC' },
          ].map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSelectedExamSlug('ALL');
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 shadow-sm ${
                  isSelected
                    ? 'bg-brand-600 text-white shadow-brand-500/20'
                    : 'bg-white dark:bg-navy-900 text-navy-600 dark:text-navy-300 border border-navy-200/80 dark:border-navy-800 hover:bg-navy-50 dark:hover:bg-navy-800/60'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400'
                  }`}
                >
                  {getCategoryCount(cat.id)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 bg-white dark:bg-navy-900 p-4 rounded-2xl border border-navy-200/80 dark:border-navy-800 shadow-subtle">
          {/* Search */}
          <div className="relative sm:col-span-1 lg:col-span-2">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-navy-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by exam name, paper title, or year (e.g. 2023, NTPC, CGL)..."
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-navy-50/70 dark:bg-navy-950/70 border border-navy-200/80 dark:border-navy-800 focus:outline-none focus:ring-2 focus:ring-brand-500 text-navy-900 dark:text-navy-100 placeholder-navy-400"
            />
          </div>

          {/* Exam Filter Dropdown */}
          <div>
            <select
              value={selectedExamSlug}
              onChange={(e) => setSelectedExamSlug(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-navy-50/70 dark:bg-navy-950/70 border border-navy-200/80 dark:border-navy-800 text-navy-800 dark:text-navy-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="ALL">All Examinations</option>
              {EXAM_PRESETS.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name} ({p.category})
                </option>
              ))}
            </select>
          </div>

          {/* Year Filter Dropdown */}
          <div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-navy-50/70 dark:bg-navy-950/70 border border-navy-200/80 dark:border-navy-800 text-navy-800 dark:text-navy-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="ALL">All Years</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2021">2021</option>
              <option value="2020">2020</option>
              <option value="2019">2019</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. PYQ Papers Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-500" />
            <span>Available Authentic Shift Papers</span>
            <Badge variant="neutral" size="sm">
              {filteredPapers.length} Papers
            </Badge>
          </h2>
        </div>

        {filteredPapers.length === 0 ? (
          <Card className="p-12 text-center border-dashed">
            <HelpCircle className="w-10 h-10 text-navy-400 mx-auto mb-3" />
            <h3 className="font-bold text-navy-800 dark:text-navy-200 text-sm">
              No previous year papers found matching your criteria.
            </h3>
            <p className="text-xs text-navy-500 dark:text-navy-400 max-w-sm mx-auto mt-1 mb-4">
              Try resetting your search query or use the AI PYQ Archivist to retrieve official papers for any year.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedYear('ALL');
                setSelectedExamSlug('ALL');
                setSearchQuery('');
              }}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Reset All Filters
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPapers.map((paper) => (
              <Card
                key={paper.id}
                hoverable
                className="flex flex-col justify-between group transition-all"
              >
                <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={getCategoryBadgeVariant(paper.category)}
                          size="sm"
                          className="flex items-center gap-1"
                        >
                          {getExamIcon(paper.category)}
                          <span>{paper.category.replace('_', ' ')}</span>
                        </Badge>
                        <Badge variant="neutral" size="sm">
                          {paper.year}
                        </Badge>
                      </div>
                      <span className="text-[11px] font-semibold text-navy-500 dark:text-navy-400">
                        {paper.shift}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h3 className="font-bold text-base text-navy-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-1">
                        {paper.title}
                      </h3>
                      <p className="text-xs text-navy-500 dark:text-navy-400 line-clamp-2 mt-1">
                        {paper.description}
                      </p>
                    </div>

                    {/* Exam Specs */}
                    <div className="text-[11px] text-navy-600 dark:text-navy-400 space-y-1.5 pt-2 border-t border-navy-100 dark:border-navy-800">
                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-1 text-navy-500 dark:text-navy-400">
                          <Clock className="w-3 h-3" />
                          <span>Duration &amp; Qs:</span>
                        </span>
                        <span className="font-semibold text-navy-800 dark:text-navy-200">
                          {paper.durationMinutes} Mins • {paper.questions.length} Questions
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="flex items-center gap-1 text-navy-500 dark:text-navy-400">
                          <CheckCircle2 className="w-3 h-3 text-mint-500" />
                          <span>Marking Scheme:</span>
                        </span>
                        <span className="font-semibold text-navy-800 dark:text-navy-200">
                          +{paper.marksPerQuestion} | -{paper.negativeMark} Neg
                        </span>
                      </div>
                    </div>

                    {/* Section Tags */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {paper.sections.map((sec, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400 font-medium"
                        >
                          {sec}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-3 border-t border-navy-100 dark:border-navy-800">
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={() => handleStartExam(paper)}
                      rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    >
                      Take Live PYQ Mock
                    </Button>

                    <Button
                      variant="outline"
                      size="xs"
                      className="w-full"
                      onClick={() => setPreviewPaper(paper)}
                      leftIcon={<Eye className="w-3.5 h-3.5 text-navy-400" />}
                    >
                      Inspect Questions &amp; Key
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* 4. Inspection / Solutions Modal */}
      {previewPaper && (
        <Modal
          isOpen={!!previewPaper}
          onClose={() => setPreviewPaper(null)}
          maxWidth="2xl"
          title={previewPaper.title}
          description={`${previewPaper.year} • ${previewPaper.shift} • Source: ${previewPaper.sourceReference}`}
        >
          <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
            {previewPaper.questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border border-navy-200/80 dark:border-navy-800 bg-navy-50/40 dark:bg-navy-950/40 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-navy-500">
                  <span className="font-bold text-brand-600 dark:text-brand-400">
                    Q{idx + 1} • {q.section}
                  </span>
                  <Badge variant="neutral" size="sm">
                    {q.topic || 'General'}
                  </Badge>
                </div>

                <div className="text-sm font-semibold text-navy-900 dark:text-white leading-relaxed">
                  <MathRenderer content={q.questionText} />
                </div>

                {/* Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === q.correctAnswer;
                    return (
                      <div
                        key={optIdx}
                        className={`p-2.5 rounded-lg text-xs flex items-center gap-2 border transition ${
                          isCorrect
                            ? 'bg-mint-50 dark:bg-mint-950/40 border-mint-300 dark:border-mint-800 text-mint-900 dark:text-mint-200 font-semibold'
                            : 'bg-white dark:bg-navy-900 border-navy-200/80 dark:border-navy-800 text-navy-700 dark:text-navy-300'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                            isCorrect
                              ? 'bg-mint-600 text-white'
                              : 'bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-300'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span className="flex-1">
                          <MathRenderer content={opt} />
                        </span>
                        {isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-mint-600 dark:text-mint-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation */}
                <div className="p-3 bg-white dark:bg-navy-900 rounded-lg border border-navy-200/80 dark:border-navy-800 text-xs space-y-1">
                  <span className="font-bold text-navy-800 dark:text-navy-200 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-brand-500" />
                    Official Solution &amp; Step-by-Step Logic:
                  </span>
                  <div className="text-navy-600 dark:text-navy-400 leading-relaxed pl-5">
                    <MathRenderer content={q.explanation} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-navy-100 dark:border-navy-800 mt-4">
            <span className="text-xs text-navy-500 dark:text-navy-400">
              Pattern: +{previewPaper.marksPerQuestion} | -{previewPaper.negativeMark} Neg • {previewPaper.durationMinutes} Mins
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPreviewPaper(null)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const p = previewPaper;
                  setPreviewPaper(null);
                  handleStartExam(p);
                }}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                Start Live Mock Test Now
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* 5. Fetch PYQ with AI Modal */}
      {isFetchModalOpen && (
        <Modal
          isOpen={isFetchModalOpen}
          onClose={() => {
            if (!isFetching) setIsFetchModalOpen(false);
          }}
          maxWidth="md"
          title="Fetch Official PYQ Paper with AI"
          description="Retrieve authentic past exam questions using Gemini AI"
        >
          <div className="space-y-4">
            {fetchError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{fetchError}</span>
              </div>
            )}

            <form onSubmit={handleFetchSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-navy-700 dark:text-navy-300 mb-1.5">
                  Target Examination
                </label>
                <select
                  value={fetchExamSlug}
                  onChange={(e) => setFetchExamSlug(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-navy-50/70 dark:bg-navy-950/70 border border-navy-200/80 dark:border-navy-800 text-navy-800 dark:text-navy-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  {EXAM_PRESETS.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name} ({p.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-navy-700 dark:text-navy-300 mb-1.5">
                    Exam Year
                  </label>
                  <select
                    value={fetchYear}
                    onChange={(e) => setFetchYear(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-navy-50/70 dark:bg-navy-950/70 border border-navy-200/80 dark:border-navy-800 text-navy-800 dark:text-navy-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {[2024, 2023, 2022, 2021, 2020, 2019, 2018].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy-700 dark:text-navy-300 mb-1.5">
                    Shift / Tier
                  </label>
                  <select
                    value={fetchShift}
                    onChange={(e) => setFetchShift(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-navy-50/70 dark:bg-navy-950/70 border border-navy-200/80 dark:border-navy-800 text-navy-800 dark:text-navy-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="Shift 1 (Morning)">Shift 1 (Morning)</option>
                    <option value="Shift 2 (Afternoon)">Shift 2 (Afternoon)</option>
                    <option value="Shift 3 (Evening)">Shift 3 (Evening)</option>
                    <option value="Prelims Paper">Prelims Paper</option>
                    <option value="CBT 1 Paper">CBT 1 Paper</option>
                    <option value="Tier 1 Paper">Tier 1 Paper</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy-700 dark:text-navy-300 mb-1.5">
                  Question Count
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[10, 20, 30].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFetchCount(c)}
                      className={`py-2 rounded-xl border text-xs font-bold transition ${
                        fetchCount === c
                          ? 'border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                          : 'border-navy-200/80 dark:border-navy-800 text-navy-600 dark:text-navy-300 hover:bg-navy-50 dark:hover:bg-navy-800/60'
                      }`}
                    >
                      {c} Questions
                    </button>
                  ))}
                </div>
              </div>

              {isFetching && (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5 animate-pulse">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-600" />
                  <span>{fetchProgress || 'Retrieving official paper from knowledge base...'}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-navy-100 dark:border-navy-800">
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => setIsFetchModalOpen(false)}
                  disabled={isFetching}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  disabled={isFetching}
                  isLoading={isFetching}
                  leftIcon={<Sparkles className="w-4 h-4" />}
                >
                  {isFetching ? 'Fetching Questions...' : 'Fetch Authentic PYQ'}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
};
