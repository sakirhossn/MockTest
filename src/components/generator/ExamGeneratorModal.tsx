import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Upload,
  FileText,
  Clock,
  Layers,
  BarChart2,
  CheckCircle2,
  AlertCircle,
  FileUp,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Plus,
  FileDown,
  Play,
  ArrowLeft,
  Database,
  Check,
  Target,
  Sliders,
} from 'lucide-react';
import { EXAM_CONFIGS } from '../../data/mockExams';
import { ExamCategory, MockTest, Question, BankQuestion } from '../../types/exam';
import { generateAITest, generateTestFromDocument } from '../../services/ai/aiService';
import { extractTextFromPDF, readImageAsDataUrl } from '../../services/ocr/documentParser';
import { downloadMockPaperPDF } from '../../utils/pdfExport';
import { saveQuestionSet } from '../../services/storage/questionBankStore';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

const MAIN_CATEGORIES = [
  { id: 'ALL', name: 'All Exams' },
  { id: 'RRB', name: 'RRB' },
  { id: 'SSC', name: 'SSC' },
  { id: 'IBPS', name: 'IBPS' },
  { id: 'WBPSC', name: 'WBPSC' },
] as const;

const EXAM_GROUPS = [
  { id: 'RRB', title: 'RRB (Railways)', exams: EXAM_CONFIGS.filter((e) => e.id.startsWith('rrb_')) },
  { id: 'SSC', title: 'SSC (Staff Selection Commission)', exams: EXAM_CONFIGS.filter((e) => e.id.startsWith('ssc_')) },
  { id: 'IBPS', title: 'IBPS (Banking)', exams: EXAM_CONFIGS.filter((e) => e.id.startsWith('ibps_')) },
  { id: 'WBPSC', title: 'WBPSC (State PSC)', exams: EXAM_CONFIGS.filter((e) => e.id.startsWith('wbpsc_')) },
];

interface ExamGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTestGenerated: (test: MockTest) => void;
  initialExam?: ExamCategory;
}

export const ExamGeneratorModal: React.FC<ExamGeneratorModalProps> = ({
  isOpen,
  onClose,
  onTestGenerated,
  initialExam = 'rrb_ntpc',
}) => {
  const [activeTab, setActiveTab] = useState<'auto' | 'document'>('auto');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [reviewTest, setReviewTest] = useState<MockTest | null>(null);
  const [isSavedToBank, setIsSavedToBank] = useState(false);
  const [activeBankSetId, setActiveBankSetId] = useState<string>('');

  const visibleGroups =
    selectedCategory === 'ALL'
      ? EXAM_GROUPS
      : EXAM_GROUPS.filter((g) => g.id === selectedCategory);

  // Mode 1 Form State
  const [selectedExam, setSelectedExam] = useState<ExamCategory>(initialExam);
  const [selectedSubject, setSelectedSubject] = useState<string>('Full Pattern (All Sections)');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'mixed'>('medium');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [durationMinutes, setDurationMinutes] = useState<number>(20);
  const [customTopic, setCustomTopic] = useState<string>('');

  // Mode 2 Document Upload State
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [extractedPdfText, setExtractedPdfText] = useState<string>('');
  const [isProcessingDoc, setIsProcessingDoc] = useState(false);

  // Status State
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const currentConfig = EXAM_CONFIGS.find((c) => c.id === selectedExam) || EXAM_CONFIGS[0];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFile(file);
    setErrorMsg('');

    if (file.type.startsWith('image/')) {
      try {
        const previewUrl = await readImageAsDataUrl(file);
        setFilePreview(previewUrl);
        setExtractedPdfText('');
      } catch (err: any) {
        setErrorMsg('Failed to read image file.');
      }
    } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      setIsProcessingDoc(true);
      setFilePreview(null);
      try {
        const text = await extractTextFromPDF(file);
        setExtractedPdfText(text);
      } catch (err: any) {
        setErrorMsg(err.message || 'Could not parse PDF text.');
      } finally {
        setIsProcessingDoc(false);
      }
    } else {
      setErrorMsg('Please upload a valid PDF or Image (JPG/PNG).');
    }
  };

  const handleGenerateMode1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsGenerating(true);
    setLoadingMessage('Consulting Indian Exam Pattern Specialist...');

    try {
      const test = await generateAITest(
        {
          examCategory: selectedExam,
          examName: currentConfig.name,
          subject: selectedSubject === 'Full Pattern (All Sections)' ? undefined : selectedSubject,
          difficulty,
          questionCount,
          durationMinutes,
          customTopic: customTopic.trim() || undefined,
        },
        (msg) => setLoadingMessage(msg)
      );

      setReviewTest(test);
    } catch (err: any) {
      setErrorMsg(err.message || 'Test generation failed. Please check your API key in Settings.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateMode2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedFile) {
      setErrorMsg('Please select a PDF or question paper image first.');
      return;
    }

    setErrorMsg('');
    setIsGenerating(true);
    setLoadingMessage('Extracting all questions from document and structuring interactive MCQs...');

    try {
      const test = await generateTestFromDocument(
        {
          documentText: extractedPdfText || undefined,
          targetExam: currentConfig.name,
          questionCount: undefined, // Extract ALL questions found in PDF/document
        },
        uploadedFile.type.startsWith('image/') ? uploadedFile : undefined,
        (msg) => setLoadingMessage(msg)
      );

      test.examType = selectedExam;
      setReviewTest(test);

      // Automatically store extracted questions into Question Bank
      try {
        const setId = activeBankSetId || `set-${Date.now()}`;
        setActiveBankSetId(setId);
        const bankQuestions: BankQuestion[] = test.questions.map((q, idx) => ({
          id: `bank-q-${Date.now()}-${idx + 1}`,
          examSlug: test.examType,
          subjectSlug: q.section || 'General',
          topicSlug: q.topic || 'General',
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          difficulty: (q.difficulty as any) || 'medium',
          sourceType: 'USER_UPLOADED',
          questionSetId: setId,
          createdAt: new Date().toISOString(),
        }));

        saveQuestionSet(
          {
            id: setId,
            name: `${currentConfig.shortName} Document Upload (${test.questions.length} Qs)`,
            fileName: uploadedFile?.name || `${test.title}`,
            examSlug: test.examType,
            pageCount: 1,
            questionCount: bankQuestions.length,
            validQuestionCount: bankQuestions.length,
            status: 'VERIFIED',
            createdAt: new Date().toISOString(),
          },
          bankQuestions
        );
        setIsSavedToBank(true);
      } catch (saveErr) {
        console.warn('Auto-save to question bank failed', saveErr);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to parse document. Please check API Key in Settings.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToQuestionBank = () => {
    if (!reviewTest) return;
    const setId = activeBankSetId || `set-${Date.now()}`;
    setActiveBankSetId(setId);
    const bankQuestions: BankQuestion[] = reviewTest.questions.map((q, idx) => ({
      id: `bank-q-${Date.now()}-${idx + 1}`,
      examSlug: reviewTest.examType,
      subjectSlug: q.section || 'General',
      topicSlug: q.topic || 'General',
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      difficulty: (q.difficulty as any) || 'medium',
      sourceType: uploadedFile ? 'USER_UPLOADED' : 'AI_GENERATED',
      questionSetId: setId,
      createdAt: new Date().toISOString(),
    }));

    saveQuestionSet(
      {
        id: setId,
        name: reviewTest.title,
        fileName: uploadedFile?.name || `${reviewTest.title}`,
        examSlug: reviewTest.examType,
        pageCount: 1,
        questionCount: bankQuestions.length,
        validQuestionCount: bankQuestions.length,
        status: 'VERIFIED',
        createdAt: new Date().toISOString(),
      },
      bankQuestions
    );
    setIsSavedToBank(true);
  };

  const handleUpdateQuestion = (index: number, updated: Partial<Question>) => {
    if (!reviewTest) return;
    const newQuestions = [...reviewTest.questions];
    newQuestions[index] = { ...newQuestions[index], ...updated };
    setIsSavedToBank(false);
    setReviewTest({
      ...reviewTest,
      questions: newQuestions,
      totalMarks: newQuestions.length * (reviewTest.marksPerQuestion || 1),
    });
  };

  const handleUpdateOption = (qIndex: number, optIndex: number, val: string) => {
    if (!reviewTest) return;
    const q = reviewTest.questions[qIndex];
    const newOpts: [string, string, string, string] = [
      optIndex === 0 ? val : q.options[0],
      optIndex === 1 ? val : q.options[1],
      optIndex === 2 ? val : q.options[2],
      optIndex === 3 ? val : q.options[3],
    ];
    handleUpdateQuestion(qIndex, { options: newOpts });
  };

  const handleDeleteQuestion = (index: number) => {
    if (!reviewTest) return;
    const newQuestions = reviewTest.questions.filter((_, idx) => idx !== index);
    setIsSavedToBank(false);
    setReviewTest({
      ...reviewTest,
      questions: newQuestions,
      totalMarks: newQuestions.length * (reviewTest.marksPerQuestion || 1),
    });
  };

  const handleAddQuestion = () => {
    if (!reviewTest) return;
    const newQ: Question = {
      id: `custom-${Date.now()}-${reviewTest.questions.length + 1}`,
      section: reviewTest.sections[0] || 'General',
      questionText: 'New Multiple Choice Question',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: 0,
      explanation: 'Detailed solution for this question.',
      difficulty: 'medium',
      topic: 'General',
    };
    const newQuestions = [...reviewTest.questions, newQ];
    setIsSavedToBank(false);
    setReviewTest({
      ...reviewTest,
      questions: newQuestions,
      totalMarks: newQuestions.length * (reviewTest.marksPerQuestion || 1),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm animate-fade-in">
      <div
        className={`w-full ${
          reviewTest ? 'max-w-5xl' : 'max-w-2xl'
        } bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-navy-200 dark:border-navy-800 overflow-hidden flex flex-col max-h-[92vh] transition-all duration-200 animate-slide-up`}
      >
        {reviewTest ? (
          <>
            {/* Review & Edit Header */}
            <div className="px-6 py-4 border-b border-navy-200/80 dark:border-navy-800 flex items-center justify-between bg-navy-50/50 dark:bg-navy-850/50">
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setReviewTest(null)}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                  title="Back to Generation Parameters"
                >
                  Back
                </Button>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-navy-900 dark:text-white flex items-center gap-2">
                    <span>Review &amp; Edit Questions</span>
                    <Badge variant="brand" size="xs">
                      {reviewTest.questions.length} MCQs
                    </Badge>
                  </h3>
                  <p className="text-xs text-navy-500 dark:text-navy-400">
                    Verify question text, option choices, and step-by-step explanations.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={handleSaveToQuestionBank}
                  disabled={isSavedToBank}
                  leftIcon={<Database className="w-3.5 h-3.5 text-mint-600" />}
                >
                  <span className="hidden sm:inline">{isSavedToBank ? 'Saved in Bank ✓' : 'Save to Bank'}</span>
                </Button>

                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => downloadMockPaperPDF(reviewTest, { includeSolutions: true })}
                  leftIcon={<FileDown className="w-3.5 h-3.5 text-brand-600" />}
                  className="hidden sm:inline-flex"
                >
                  Download Paper
                </Button>

                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => {
                    onTestGenerated(reviewTest);
                    onClose();
                  }}
                  leftIcon={<Play className="w-3.5 h-3.5 fill-current" />}
                >
                  Start Test
                </Button>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl text-navy-400 hover:text-navy-700 dark:hover:text-navy-200 hover:bg-navy-100 dark:hover:bg-navy-800 transition"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Questions List Editor */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {reviewTest.questions.map((q, qIdx) => (
                <Card key={q.id || qIdx} className="p-5 space-y-3.5 border border-navy-200/80 dark:border-navy-800">
                  <div className="flex items-center justify-between gap-2 border-b border-navy-100 dark:border-navy-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-brand-600 text-white font-extrabold text-xs shadow-xs">
                        Q{qIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={q.section || 'General'}
                        onChange={(e) => handleUpdateQuestion(qIdx, { section: e.target.value })}
                        placeholder="Section Name"
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-800 dark:text-navy-200"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => handleDeleteQuestion(qIdx)}
                      leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                      className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      Delete
                    </Button>
                  </div>

                  {/* Question Text */}
                  <div>
                    <label className="block text-[11px] font-bold text-navy-700 dark:text-navy-300 mb-1">
                      Question Text:
                    </label>
                    <textarea
                      rows={2}
                      value={q.questionText}
                      onChange={(e) => handleUpdateQuestion(qIdx, { questionText: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    />
                  </div>

                  {/* Options Grid */}
                  <div>
                    <label className="block text-[11px] font-bold text-navy-700 dark:text-navy-300 mb-1.5">
                      Options (Select radio for Correct Answer):
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {['A', 'B', 'C', 'D'].map((letter, oIdx) => {
                        const isCorrect = q.correctAnswer === oIdx;
                        return (
                          <div
                            key={letter}
                            className={`flex items-center gap-2 p-2.5 rounded-xl border transition ${
                              isCorrect
                                ? 'border-mint-500 bg-mint-50/70 dark:bg-mint-950/40 ring-1 ring-mint-500'
                                : 'border-navy-200 dark:border-navy-750 bg-white dark:bg-navy-900'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`correct-ans-${qIdx}`}
                              checked={isCorrect}
                              onChange={() => handleUpdateQuestion(qIdx, { correctAnswer: oIdx as (0 | 1 | 2 | 3) })}
                              className="w-4 h-4 text-mint-600 accent-mint-600 cursor-pointer"
                            />
                            <span className={`text-xs font-bold ${isCorrect ? 'text-mint-700 dark:text-mint-300' : 'text-navy-500'}`}>
                              ({letter})
                            </span>
                            <input
                              type="text"
                              value={q.options[oIdx] || ''}
                              onChange={(e) => handleUpdateOption(qIdx, oIdx, e.target.value)}
                              className="flex-1 px-2 py-1 text-xs rounded-lg border border-transparent focus:border-navy-300 dark:focus:border-navy-600 bg-transparent text-navy-900 dark:text-white focus:outline-none"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Explanation */}
                  <div>
                    <label className="block text-[11px] font-bold text-navy-700 dark:text-navy-300 mb-1">
                      Step-by-Step Solution:
                    </label>
                    <textarea
                      rows={2}
                      value={q.explanation || ''}
                      onChange={(e) => handleUpdateQuestion(qIdx, { explanation: e.target.value })}
                      placeholder="Detailed explanation with formulas and reasoning steps..."
                      className="w-full px-3 py-1.5 text-xs rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-900 text-navy-800 dark:text-navy-200 focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    />
                  </div>
                </Card>
              ))}

              <Button
                variant="outline"
                size="sm"
                onClick={handleAddQuestion}
                leftIcon={<Plus className="w-4 h-4 text-brand-600" />}
                className="w-full border-dashed"
              >
                Add Another Question
              </Button>
            </div>

            {/* Bottom Actions Bar */}
            <div className="px-6 py-4 border-t border-navy-200/80 dark:border-navy-800 bg-navy-50/50 dark:bg-navy-850/50 flex items-center justify-between">
              <Button variant="outline" size="sm" onClick={() => setReviewTest(null)}>
                Back to Settings
              </Button>

              <div className="flex items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveToQuestionBank}
                  disabled={isSavedToBank}
                  leftIcon={<Database className="w-4 h-4 text-mint-600" />}
                >
                  {isSavedToBank ? 'Saved in Bank ✓' : 'Save to Bank'}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onTestGenerated(reviewTest);
                    onClose();
                  }}
                  leftIcon={<Play className="w-4 h-4 fill-current" />}
                >
                  Start Mock Test
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Main Modal Header */}
            <div className="px-6 py-4 border-b border-navy-200/80 dark:border-navy-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-600 text-white shadow-xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-navy-900 dark:text-white">
                    Exam Generation Studio
                  </h3>
                  <p className="text-xs text-navy-500 dark:text-navy-400">
                    Generate syllabus-aligned mocks or convert documents to interactive tests.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-navy-400 hover:text-navy-700 dark:hover:text-navy-200 hover:bg-navy-100 dark:hover:bg-navy-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switch Tabs */}
            <div className="grid grid-cols-2 border-b border-navy-200/80 dark:border-navy-800 bg-navy-50/70 dark:bg-navy-850/50 p-1.5 gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('auto')}
                className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-bold transition ${
                  activeTab === 'auto'
                    ? 'bg-white dark:bg-navy-800 text-brand-600 dark:text-brand-400 shadow-xs'
                    : 'text-navy-600 dark:text-navy-400 hover:text-navy-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mode 1: AI Prompt</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('document')}
                className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-bold transition ${
                  activeTab === 'document'
                    ? 'bg-white dark:bg-navy-800 text-brand-600 dark:text-brand-400 shadow-xs'
                    : 'text-navy-600 dark:text-navy-400 hover:text-navy-900'
                }`}
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Mode 2: PDF / OCR Vision</span>
              </button>
            </div>

            {/* Body Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {errorMsg && (
                <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <div>{errorMsg}</div>
                </div>
              )}

              {isGenerating ? (
                <div className="py-16 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-4 border-brand-100 dark:border-brand-950 border-t-brand-600 animate-spin" />
                    <Sparkles className="w-6 h-6 text-brand-600 dark:text-brand-400 absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-navy-900 dark:text-white">
                      {loadingMessage}
                    </h4>
                    <p className="text-xs text-navy-500 dark:text-navy-400 mt-1 max-w-sm">
                      Structuring 4-option MCQs, marking rules, and step-by-step LaTeX solutions.
                    </p>
                  </div>
                </div>
              ) : activeTab === 'auto' ? (
                /* Mode 1 Form */
                <form onSubmit={handleGenerateMode1} className="space-y-4">
                  {/* Target Exam Selection */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-bold text-navy-700 dark:text-navy-300">
                        Select Target Examination
                      </label>
                      <Badge variant="brand" size="xs">
                        {currentConfig.shortName} ({currentConfig.tierOrStage})
                      </Badge>
                    </div>

                    {/* Category Filter Tabs */}
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {MAIN_CATEGORIES.map((cat) => {
                        const count =
                          cat.id === 'ALL'
                            ? EXAM_CONFIGS.length
                            : EXAM_CONFIGS.filter((e) => e.id.startsWith(cat.id.toLowerCase() + '_')).length;
                        const isSelected = selectedCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-brand-600 text-white shadow-xs'
                                : 'bg-navy-100 dark:bg-navy-800 text-navy-600 dark:text-navy-400 hover:bg-navy-200 dark:hover:bg-navy-750'
                            }`}
                          >
                            <span>{cat.name}</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                                isSelected ? 'bg-brand-700 text-white' : 'bg-navy-200 dark:bg-navy-700 text-navy-600'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Exam Options Grid */}
                    <div className="space-y-3.5 max-h-56 overflow-y-auto p-2 border border-navy-200 dark:border-navy-800 rounded-2xl bg-navy-50/50 dark:bg-navy-900/50">
                      {visibleGroups.map((group) => (
                        <div key={group.id} className="space-y-1.5">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-navy-400 px-1 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                            <span>{group.title}</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {group.exams.map((exam) => (
                              <button
                                key={exam.id}
                                type="button"
                                onClick={() => {
                                  setSelectedExam(exam.id);
                                  setSelectedSubject('Full Pattern (All Sections)');
                                }}
                                className={`p-2.5 rounded-xl border text-left transition ${
                                  selectedExam === exam.id
                                    ? 'border-brand-600 bg-brand-50/80 dark:border-brand-400 dark:bg-brand-950/60 ring-1 ring-brand-500 shadow-xs'
                                    : 'border-navy-200 dark:border-navy-800 hover:bg-white dark:hover:bg-navy-800 bg-white/80 dark:bg-navy-850/80'
                                }`}
                              >
                                <div className="font-extrabold text-xs text-navy-900 dark:text-white">
                                  {exam.shortName}
                                </div>
                                <div className="text-[10px] text-navy-400 mt-0.5 line-clamp-1">
                                  {exam.tierOrStage}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Subject & Difficulty */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1.5">
                        Subject / Section
                      </label>
                      <select
                        value={selectedSubject}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs font-semibold text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                      >
                        <option value="Full Pattern (All Sections)">Full Pattern (All Sections)</option>
                        {currentConfig.sections.map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1.5">
                        Difficulty Standard
                      </label>
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs font-semibold text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                      >
                        <option value="easy">Easy (Foundational)</option>
                        <option value="medium">Medium (Standard Exam Tier)</option>
                        <option value="hard">Hard (Challenger / High Cut-off)</option>
                        <option value="mixed">Mixed (Real Exam Balance)</option>
                      </select>
                    </div>
                  </div>

                  {/* Question Count & Time Limit */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1.5">
                        Number of Questions
                      </label>
                      <div className="flex items-center gap-2">
                        {[10, 20, 25, 50].map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() => {
                              setQuestionCount(count);
                              setDurationMinutes(Math.round(count * 1.5));
                            }}
                            className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition ${
                              questionCount === count
                                ? 'border-brand-600 bg-brand-600 text-white shadow-xs'
                                : 'border-navy-200 dark:border-navy-700 hover:bg-navy-100 dark:hover:bg-navy-800 text-navy-700 dark:text-navy-300'
                            }`}
                          >
                            {count}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1.5">
                        Time Limit (Minutes)
                      </label>
                      <div className="relative">
                        <Clock className="w-3.5 h-3.5 text-navy-400 absolute left-3 top-2.5" />
                        <input
                          type="number"
                          min={5}
                          max={180}
                          value={durationMinutes}
                          onChange={(e) => setDurationMinutes(Number(e.target.value))}
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs font-semibold text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Topic Focus */}
                  <div>
                    <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1.5">
                      Specific Topic Focus (Optional)
                    </label>
                    <input
                      type="text"
                      value={customTopic}
                      onChange={(e) => setCustomTopic(e.target.value)}
                      placeholder="e.g. Mensuration 3D, Indian Railways History, Syllogisms, Bengal Geography"
                      className="w-full px-3.5 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs font-medium text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    />
                  </div>

                  {/* Marking Info */}
                  <div className="p-3 rounded-2xl bg-navy-50 dark:bg-navy-850 border border-navy-200 dark:border-navy-800 text-[11px] text-navy-600 dark:text-navy-300 flex items-center justify-between">
                    <div>
                      Marking Scheme: <strong className="text-navy-900 dark:text-white">+{currentConfig.marksPerQuestion}</strong> Correct &bull;{' '}
                      <strong className="text-rose-600 dark:text-rose-400">
                        -{(currentConfig.marksPerQuestion * currentConfig.negativeMarkRatio).toFixed(2)}
                      </strong>{' '}
                      Negative
                    </div>
                    <Badge variant="brand" size="xs">
                      Cut-off: ~{currentConfig.expectedCutoffs.general}
                    </Badge>
                  </div>

                  {/* Submit CTA */}
                  <div className="pt-3 border-t border-navy-200/80 dark:border-navy-800 flex justify-end gap-2.5">
                    <Button variant="outline" size="sm" type="button" onClick={onClose}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      leftIcon={<Sparkles className="w-4 h-4" />}
                    >
                      Generate Custom Mock Test
                    </Button>
                  </div>
                </form>
              ) : (
                /* Mode 2 Form: Document Upload */
                <form onSubmit={handleGenerateMode2} className="space-y-4">
                  <div className="border-2 border-dashed border-navy-300 dark:border-navy-700 hover:border-brand-500 rounded-3xl p-6 text-center transition bg-navy-50/50 dark:bg-navy-850/50 relative">
                    <input
                      type="file"
                      accept="application/pdf,image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
                      <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shadow-xs">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-navy-900 dark:text-white">
                          Drag and drop Question Paper or Coaching Notes
                        </p>
                        <p className="text-[11px] text-navy-400 mt-0.5">
                          PDF documents or Images (JPG, PNG) supported
                        </p>
                      </div>
                      <Badge variant="brand" size="xs">
                        Multimodal Vision &amp; PDF Parser
                      </Badge>
                    </div>
                  </div>

                  {/* Uploaded File Feedback */}
                  {uploadedFile && (
                    <div className="p-3.5 rounded-2xl bg-navy-50 dark:bg-navy-800 border border-navy-200 dark:border-navy-700 flex items-center justify-between">
                      <div className="flex items-center gap-2.5 truncate">
                        {uploadedFile.type.startsWith('image/') ? (
                          <ImageIcon className="w-5 h-5 text-brand-600 shrink-0" />
                        ) : (
                          <FileText className="w-5 h-5 text-rose-600 shrink-0" />
                        )}
                        <div className="truncate">
                          <p className="text-xs font-bold text-navy-900 dark:text-white truncate">
                            {uploadedFile.name}
                          </p>
                          <p className="text-[10px] text-navy-400">
                            {(uploadedFile.size / 1024).toFixed(1)} KB &bull; {uploadedFile.type || 'Document'}
                          </p>
                        </div>
                      </div>
                      {isProcessingDoc && (
                        <div className="flex items-center gap-1.5 text-xs text-brand-600 dark:text-brand-400 font-semibold">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Extracting...</span>
                        </div>
                      )}
                      {!isProcessingDoc && (
                        <CheckCircle2 className="w-5 h-5 text-mint-600 dark:text-mint-400" />
                      )}
                    </div>
                  )}

                  {/* Image Preview */}
                  {filePreview && (
                    <div className="rounded-2xl overflow-hidden border border-navy-200 dark:border-navy-800 max-h-48 bg-navy-100 dark:bg-navy-900 flex items-center justify-center p-2">
                      <img
                        src={filePreview}
                        alt="Uploaded preview"
                        className="max-h-44 object-contain rounded-xl shadow-xs"
                      />
                    </div>
                  )}

                  {/* Extracted text snippet */}
                  {extractedPdfText && (
                    <div className="p-3 rounded-2xl bg-navy-100 dark:bg-navy-800 text-[11px] text-navy-700 dark:text-navy-300 max-h-28 overflow-y-auto font-mono">
                      <div className="font-bold mb-1 text-navy-900 dark:text-white">
                        Extracted Text Preview:
                      </div>
                      {extractedPdfText.slice(0, 300)}...
                    </div>
                  )}

                  {/* Target Exam Pattern */}
                  <div>
                    <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1.5">
                      Target Exam Pattern for Schema &amp; Evaluation
                    </label>
                    <select
                      value={selectedExam}
                      onChange={(e) => setSelectedExam(e.target.value as ExamCategory)}
                      className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800 text-xs font-semibold text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    >
                      {EXAM_GROUPS.map((group) => (
                        <optgroup key={group.id} label={group.title}>
                          {group.exams.map((exam) => (
                            <option key={exam.id} value={exam.id}>
                              {exam.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {/* Submit CTA */}
                  <div className="pt-3 border-t border-navy-200/80 dark:border-navy-800 flex justify-end gap-2.5">
                    <Button variant="outline" size="sm" type="button" onClick={onClose}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={!uploadedFile || isProcessingDoc}
                      leftIcon={<Sparkles className="w-4 h-4" />}
                    >
                      Convert Document to Interactive Test
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
