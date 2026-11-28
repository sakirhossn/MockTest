import React, { useState, useEffect } from 'react';
import {
  Search,
  Database,
  ChevronDown,
  ChevronUp,
  Layers,
  Play,
  Trash2,
  Eye,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Plus,
  X,
  Filter,
  RefreshCw,
  Download,
  Upload,
  ExternalLink,
  Key,
  Send,
  HelpCircle,
  Check,
} from 'lucide-react';
import { ApiIntegrationModal } from './ApiIntegrationModal';
import { SendViaApiModal } from './SendViaApiModal';
import { EXAM_PRESETS } from '../../data/examPresets';
import {
  getBankQuestions,
  getQuestionSets,
  deleteBankQuestion,
  deleteQuestionSet,
  saveBankQuestion,
  createMockTestFromBankQuestions,
  syncCloudQuestionBank,
  downloadQuestionSetJSON,
  importQuestionSetFromJSON,
  SyncResult,
} from '../../services/storage/questionBankStore';
import { BankQuestion, QuestionSet, MockTest, ExamCategory } from '../../types/exam';
import { MathRenderer } from '../common/MathRenderer';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface QuestionBankViewProps {
  onStartTest: (test: MockTest) => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({ onStartTest }) => {
  const [activeTab, setActiveTab] = useState<'EXPLORER' | 'QUESTION_SETS'>('EXPLORER');

  // Question Explorer State
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExam, setSelectedExam] = useState<string>('ALL');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');
  const [selectedSetFilter, setSelectedSetFilter] = useState<string>('ALL');
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // Question Sets State
  const [questionSets, setQuestionSets] = useState<QuestionSet[]>([]);
  const [loadingSets, setLoadingSets] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<SyncResult | null>(null);

  // Modals State
  const [mockModalSet, setMockModalSet] = useState<QuestionSet | null>(null);
  const [mockQuestionCount, setMockQuestionCount] = useState(10);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [apiSendModalSet, setApiSendModalSet] = useState<QuestionSet | null>(null);

  // New Question Form State
  const [newQExam, setNewQExam] = useState('rrb_ntpc');
  const [newQSubject, setNewQSubject] = useState('General Awareness');
  const [newQTopic, setNewQTopic] = useState('Current Affairs');
  const [newQText, setNewQText] = useState('');
  const [newQOptions, setNewQOptions] = useState<[string, string, string, string]>([
    'Option A',
    'Option B',
    'Option C',
    'Option D',
  ]);
  const [newQCorrect, setNewQCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [newQExplanation, setNewQExplanation] = useState('');
  const [newQDifficulty, setNewQDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  const loadData = () => {
    setLoadingQuestions(true);
    setLoadingSets(true);
    const qData = getBankQuestions();
    const sData = getQuestionSets();
    setQuestions(qData);
    setQuestionSets(sData);
    setLoadingQuestions(false);
    setLoadingSets(false);
  };

  const handleSyncCloud = async () => {
    setIsSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await syncCloudQuestionBank();
      setSyncFeedback(res);
      setQuestions(getBankQuestions());
      setQuestionSets(getQuestionSets());
    } catch (err: any) {
      setSyncFeedback({
        success: false,
        status: 'ERROR',
        message: err.message || 'Sync failed',
        uploadedSets: 0,
        downloadedSets: 0,
        totalSets: questionSets.length,
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleImportJSONFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const { set, questionCount } = importQuestionSetFromJSON(content);
        alert(`Successfully imported "${set.name}" with ${questionCount} questions into your Question Bank!`);
        setQuestions(getBankQuestions());
        setQuestionSets(getQuestionSets());
      } catch (err: any) {
        alert(`Failed to import Question Set: ${err.message || 'Invalid JSON file format'}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteQuestion = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this question from your Question Bank?')) {
      deleteBankQuestion(id);
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    }
  };

  const handleDeleteSet = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this Question Set and its questions?')) {
      deleteQuestionSet(id);
      setQuestionSets((prev) => prev.filter((s) => s.id !== id));
      setQuestions((prev) => prev.filter((q) => q.questionSetId !== id));
    }
  };

  const handleCreateCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQText.trim()) return;

    const newQuestion: BankQuestion = {
      id: `custom-bank-q-${Date.now()}`,
      examSlug: newQExam,
      subjectSlug: newQSubject,
      topicSlug: newQTopic,
      questionText: newQText.trim(),
      options: newQOptions,
      correctAnswer: newQCorrect,
      explanation: newQExplanation.trim() || 'No explanation provided.',
      difficulty: newQDifficulty,
      sourceType: 'USER_UPLOADED',
      createdAt: new Date().toISOString(),
    };

    saveBankQuestion(newQuestion);
    setQuestions((prev) => [newQuestion, ...prev]);
    setIsAddModalOpen(false);
    // Reset fields
    setNewQText('');
    setNewQExplanation('');
  };

  // Start test from a question set
  const handleStartSetTest = (set: QuestionSet, count?: number) => {
    const setQuestions = questions.filter((q) => q.questionSetId === set.id);
    const pool = setQuestions.length > 0 ? setQuestions : questions;
    const selected = count && count < pool.length ? pool.slice(0, count) : pool;

    if (selected.length === 0) {
      alert('No questions available to start test.');
      return;
    }

    const test = createMockTestFromBankQuestions(
      `${set.name} (${selected.length} Qs)`,
      selected,
      set.examSlug as ExamCategory
    );
    onStartTest(test);
  };

  // Start test from current filtered pool
  const handleStartFilteredMock = () => {
    if (filteredQuestions.length === 0) return;
    const count = Math.min(mockQuestionCount, filteredQuestions.length);
    const selected = filteredQuestions.slice(0, count);

    const test = createMockTestFromBankQuestions(
      `Question Bank Mock (${count} Qs)`,
      selected,
      (selectedExam !== 'ALL' ? selectedExam : 'rrb_ntpc') as ExamCategory
    );
    onStartTest(test);
  };

  // Filter questions
  const filteredQuestions = questions.filter((q) => {
    if (selectedExam !== 'ALL' && q.examSlug !== selectedExam) return false;
    if (selectedSource !== 'ALL' && q.sourceType !== selectedSource) return false;
    if (selectedDifficulty !== 'ALL') {
      const qd = q.difficulty?.toLowerCase();
      if (qd !== selectedDifficulty.toLowerCase()) return false;
    }
    if (selectedSetFilter !== 'ALL' && q.questionSetId !== selectedSetFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchText = q.questionText.toLowerCase().includes(term);
      const matchTopic = (q.topicSlug || '').toLowerCase().includes(term);
      const matchSubject = (q.subjectSlug || '').toLowerCase().includes(term);
      if (!matchText && !matchTopic && !matchSubject) return false;
    }
    return true;
  });

  const getSourceBadge = (source: string) => {
    switch (source) {
      case 'VERIFIED_PREVIOUS_YEAR':
        return <Badge variant="mint" size="xs">Verified PYQ</Badge>;
      case 'AI_GENERATED':
        return <Badge variant="brand" size="xs">AI Generated</Badge>;
      case 'USER_UPLOADED':
        return <Badge variant="warning" size="xs">Uploaded</Badge>;
      default:
        return <Badge variant="neutral" size="xs">Standard</Badge>;
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-fade-in">
      {/* Page Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy-200/80 dark:border-navy-800 pb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="p-2.5 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
              <Database className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white tracking-tight">
              Question Bank
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-navy-500 dark:text-navy-400">
            Repository of verified questions, past year shift papers, and uploaded question sets.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsApiModalOpen(true)}
            leftIcon={<Key className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />}
          >
            API Access &amp; Docs
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSyncCloud}
            disabled={isSyncing}
            leftIcon={
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-brand-600' : 'text-navy-400'}`}
              />
            }
          >
            {isSyncing ? 'Syncing...' : 'Sync Cloud'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Question
          </Button>

          {/* Tab Selector Pill */}
          <div className="flex items-center p-1 rounded-2xl bg-navy-100/70 dark:bg-navy-800/80 border border-navy-200/60 dark:border-navy-700/60">
            <button
              onClick={() => setActiveTab('EXPLORER')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'EXPLORER'
                  ? 'bg-white dark:bg-navy-900 text-brand-600 dark:text-brand-400 shadow-xs'
                  : 'text-navy-600 dark:text-navy-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Questions ({questions.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('QUESTION_SETS')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'QUESTION_SETS'
                  ? 'bg-white dark:bg-navy-900 text-brand-600 dark:text-brand-400 shadow-xs'
                  : 'text-navy-600 dark:text-navy-400 hover:text-navy-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Sets ({questionSets.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cloud Sync Status Feedback Banner */}
      {syncFeedback && (
        <div
          className={`p-4 rounded-2xl border flex items-start justify-between gap-3 text-xs transition animate-slide-up ${
            syncFeedback.success
              ? 'bg-mint-50/90 border-mint-200 text-mint-900 dark:bg-mint-950/40 dark:border-mint-800 dark:text-mint-200'
              : 'bg-amber-50/90 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {syncFeedback.success ? (
              <CheckCircle2 className="w-4 h-4 text-mint-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold">{syncFeedback.message}</div>
              <div className="text-[11px] opacity-80 mt-0.5">
                Uploaded: {syncFeedback.uploadedSets} sets &bull; Downloaded: {syncFeedback.downloadedSets} sets
              </div>
            </div>
          </div>
          <button
            onClick={() => setSyncFeedback(null)}
            className="text-navy-400 hover:text-navy-600 dark:hover:text-navy-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tab 1: Questions Explorer */}
      {activeTab === 'EXPLORER' && (
        <div className="space-y-6">
          {/* Search & Filters Card */}
          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row items-center gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-navy-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search questions by topic, formula, or keyword..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
                <select
                  value={selectedExam}
                  onChange={(e) => setSelectedExam(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-semibold text-navy-800 dark:text-navy-200 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  aria-label="Filter by Exam"
                >
                  <option value="ALL">All Exams</option>
                  {EXAM_PRESETS.map((e) => (
                    <option key={e.slug} value={e.slug}>
                      {e.name}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedSource}
                  onChange={(e) => setSelectedSource(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-semibold text-navy-800 dark:text-navy-200 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  aria-label="Filter by Source"
                >
                  <option value="ALL">All Sources</option>
                  <option value="VERIFIED_PREVIOUS_YEAR">Verified PYQs</option>
                  <option value="AI_GENERATED">AI Generated</option>
                  <option value="USER_UPLOADED">User Uploaded</option>
                </select>

                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-semibold text-navy-800 dark:text-navy-200 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  aria-label="Filter by Difficulty"
                >
                  <option value="ALL">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            {/* Quick Practice Bar */}
            <div className="flex items-center justify-between pt-2 border-t border-navy-100 dark:border-navy-800 flex-wrap gap-2 text-xs">
              <span className="text-navy-500 dark:text-navy-400">
                Found <strong>{filteredQuestions.length}</strong> matching questions in pool
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="mint"
                  size="xs"
                  onClick={handleStartFilteredMock}
                  disabled={filteredQuestions.length === 0}
                  leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                >
                  Start Practice ({Math.min(mockQuestionCount, filteredQuestions.length)} Qs)
                </Button>
              </div>
            </div>
          </Card>

          {/* Question Cards List */}
          {filteredQuestions.length === 0 ? (
            <Card className="p-12 text-center space-y-3">
              <Database className="w-10 h-10 text-navy-300 dark:text-navy-600 mx-auto" />
              <h3 className="font-bold text-base text-navy-900 dark:text-white">
                No Questions Found
              </h3>
              <p className="text-xs text-navy-500 max-w-sm mx-auto">
                No questions match your filter query. Reset your search or generate a new mock test.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedExam('ALL');
                  setSelectedSource('ALL');
                  setSelectedDifficulty('ALL');
                }}
              >
                Reset Filters
              </Button>
            </Card>
          ) : (
            <div className="space-y-3.5">
              {filteredQuestions.map((q, idx) => {
                const isExpanded = expandedQuestionId === q.id;

                return (
                  <Card key={q.id} className="p-5 space-y-3 transition hover:shadow-subtle">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-xs text-brand-600 dark:text-brand-400">
                            #{idx + 1}
                          </span>
                          <Badge variant="brand" size="xs">
                            {q.examSlug.toUpperCase()}
                          </Badge>
                          {q.subjectSlug && (
                            <Badge variant="neutral" size="xs">
                              {q.subjectSlug}
                            </Badge>
                          )}
                          {getSourceBadge(q.sourceType || '')}
                        </div>

                        <div className="text-sm font-semibold text-navy-900 dark:text-white leading-relaxed pt-1">
                          <MathRenderer text={q.questionText} />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                          leftIcon={isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        >
                          {isExpanded ? 'Hide' : 'Options'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={(e) => handleDeleteQuestion(q.id, e)}
                          title="Delete from bank"
                          className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Expanded Options & Explanation */}
                    {isExpanded && (
                      <div className="pt-3 border-t border-navy-100 dark:border-navy-800 space-y-3 animate-slide-up">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {q.options.map((opt, optIdx) => {
                            const isCorrect = q.correctAnswer === optIdx;
                            const letter = String.fromCharCode(65 + optIdx);

                            return (
                              <div
                                key={optIdx}
                                className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                                  isCorrect
                                    ? 'border-mint-500 bg-mint-50/70 dark:bg-mint-950/40 text-mint-900 dark:text-mint-200'
                                    : 'border-navy-200 dark:border-navy-750 bg-navy-50/50 dark:bg-navy-850/50 text-navy-800 dark:text-navy-300'
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] shrink-0 ${
                                    isCorrect ? 'bg-mint-500 text-white' : 'bg-navy-200 dark:bg-navy-700 text-navy-600'
                                  }`}
                                >
                                  {letter}
                                </span>
                                <div className="pt-0.5 flex-1">
                                  <MathRenderer text={opt} />
                                </div>
                                {isCorrect && <Check className="w-3.5 h-3.5 text-mint-600 shrink-0 mt-0.5" />}
                              </div>
                            );
                          })}
                        </div>

                        {q.explanation && (
                          <div className="p-3 rounded-xl bg-navy-50 dark:bg-navy-850 border border-navy-200 dark:border-navy-800 text-xs text-navy-600 dark:text-navy-300">
                            <strong>Explanation:</strong> <MathRenderer text={q.explanation} />
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Question Sets */}
      {activeTab === 'QUESTION_SETS' && (
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-navy-100 dark:border-navy-800">
              <div>
                <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
                  Managed Question Sets ({questionSets.length})
                </h3>
                <p className="text-xs text-navy-500 dark:text-navy-400">
                  Custom collections and batch-uploaded question papers.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center justify-center font-semibold rounded-xl transition-all px-3 py-2 text-xs gap-1.5 border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 hover:bg-navy-50 text-navy-700 dark:text-navy-300">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON Set</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportJSONFile}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {questionSets.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Layers className="w-8 h-8 text-navy-300 dark:text-navy-600 mx-auto" />
                <p className="text-xs text-navy-500">
                  No custom question sets found. Upload a document or export from the generator to create sets.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto pt-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-navy-200/80 dark:border-navy-800 text-navy-400 font-semibold">
                      <th className="pb-3">Set Name</th>
                      <th className="pb-3 text-center">Exam Pattern</th>
                      <th className="pb-3 text-center">Questions</th>
                      <th className="pb-3 text-center">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                    {questionSets.map((set) => (
                      <tr key={set.id} className="hover:bg-navy-50/50 dark:hover:bg-navy-850/50 transition">
                        <td className="py-3.5">
                          <div className="font-bold text-navy-900 dark:text-white">{set.name}</div>
                          <div className="text-[10px] text-navy-400">
                            Created {new Date(set.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="py-3.5 text-center">
                          <Badge variant="brand" size="xs">
                            {set.examSlug.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="py-3.5 text-center font-bold text-navy-900 dark:text-white">
                          {set.questionCount} Qs
                        </td>
                        <td className="py-3.5 text-center">
                          <Badge variant="mint" size="xs" dot>
                            {set.status || 'Verified'}
                          </Badge>
                        </td>
                        <td className="py-3.5 text-right space-x-1.5 whitespace-nowrap">
                          <Button
                            variant="primary"
                            size="xs"
                            onClick={() => handleStartSetTest(set)}
                            leftIcon={<Play className="w-3 h-3 fill-current" />}
                          >
                            Take Mock
                          </Button>
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => downloadQuestionSetJSON(set.id)}
                            title="Export as JSON"
                          >
                            <Download className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => setApiSendModalSet(set)}
                            title="Export via Webhook"
                          >
                            <Send className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={(e) => handleDeleteSet(set.id, e)}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Add Custom Question Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        maxWidth="lg"
        title="Add Custom MCQ to Question Bank"
        description="Enter question text, 4 choices, and mark the correct choice."
      >
        <form onSubmit={handleCreateCustomQuestion} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
                Exam Category
              </label>
              <select
                value={newQExam}
                onChange={(e) => setNewQExam(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white"
              >
                {EXAM_PRESETS.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
                Subject
              </label>
              <input
                type="text"
                value={newQSubject}
                onChange={(e) => setNewQSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
              Question Text (Supports LaTeX)
            </label>
            <textarea
              rows={3}
              required
              value={newQText}
              onChange={(e) => setNewQText(e.target.value)}
              placeholder="e.g. Find the roots of the equation x^2 - 5x + 6 = 0"
              className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-navy-700 dark:text-navy-300">
              Options (Select radio for correct answer)
            </label>
            {['A', 'B', 'C', 'D'].map((letter, optIdx) => (
              <div key={letter} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="custom-correct-ans"
                  checked={newQCorrect === optIdx}
                  onChange={() => setNewQCorrect(optIdx as any)}
                  className="w-4 h-4 text-mint-600 accent-mint-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-navy-500 w-4">({letter})</span>
                <input
                  type="text"
                  required
                  value={newQOptions[optIdx]}
                  onChange={(e) => {
                    const updated = [...newQOptions] as [string, string, string, string];
                    updated[optIdx] = e.target.value;
                    setNewQOptions(updated);
                  }}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
              Step-by-Step Explanation
            </label>
            <textarea
              rows={2}
              value={newQExplanation}
              onChange={(e) => setNewQExplanation(e.target.value)}
              placeholder="Explain the solution steps..."
              className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-navy-100 dark:border-navy-800">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save to Bank
            </Button>
          </div>
        </form>
      </Modal>

      {/* Sub-Modals */}
      <ApiIntegrationModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
        questionSets={questionSets}
      />

      {apiSendModalSet && (
        <SendViaApiModal
          isOpen={!!apiSendModalSet}
          onClose={() => setApiSendModalSet(null)}
          questionSet={apiSendModalSet}
          questions={questions}
        />
      )}
    </div>
  );
};
