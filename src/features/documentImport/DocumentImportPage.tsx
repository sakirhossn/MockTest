import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Key,
  Database,
  Trash2,
  Edit3,
  Layers,
  Check,
  X,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import {
  DocumentPage,
  QuestionDraftItem,
  QuestionIssueFlag,
} from './types';
import { extractAllPagesFromPdf } from './extractPdf';
import { segmentQuestionsFromDocument } from './segmentQuestions';
import { parseAnswerKeyText, reconcileAnswerKeys } from './extractAnswerKey';
import { publishDraftSetToQuestionBank } from './adapters';
import { SourceInspector } from './SourceInspector';
import { EXAM_PRESETS } from '../../data/examPresets';

interface DocumentImportPageProps {
  onNavigateToQuestionBank?: () => void;
}

export const DocumentImportPage: React.FC<DocumentImportPageProps> = ({
  onNavigateToQuestionBank,
}) => {
  // Extraction State
  const [file, setFile] = useState<File | null>(null);
  const [selectedExamSlug, setSelectedExamSlug] = useState<string>('wbpsc_clerkship');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL_SUBJECTS');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Extracted Data State
  const [pages, setPages] = useState<DocumentPage[]>([]);
  const [questions, setQuestions] = useState<QuestionDraftItem[]>([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);

  // Filter & View Mode
  const [filterMode, setFilterMode] = useState<'ALL' | 'ISSUES' | 'MISSING_ANS' | 'DUPLICATES'>('ALL');
  const [showSourceInspector, setShowSourceInspector] = useState<boolean>(true);

  // Answer Key Modal State
  const [isAnswerKeyModalOpen, setIsAnswerKeyModalOpen] = useState<boolean>(false);
  const [answerKeyInputText, setAnswerKeyInputText] = useState<string>('');
  const [keyMatchFeedback, setKeyMatchFeedback] = useState<string | null>(null);

  // Publish Status State
  const [publishSuccess, setPublishSuccess] = useState<{ count: number; setName: string } | null>(null);

  const selectedExam = EXAM_PRESETS.find((e) => e.slug === selectedExamSlug) || EXAM_PRESETS[0];

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (f: File) => {
    setErrorMessage(null);
    setPublishSuccess(null);
    if (!f.type.includes('pdf') && !f.type.includes('image')) {
      setErrorMessage('Please select a PDF document or image file.');
      return;
    }
    if (f.size > 50 * 1024 * 1024) {
      setErrorMessage('File size exceeds 50MB limit.');
      return;
    }
    setFile(f);
  };

  // Start Extraction Pipeline
  const handleStartExtraction = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgressPercent(10);
    setProgressText('Initializing PDF parser...');
    setErrorMessage(null);

    try {
      const pdfResult = await extractAllPagesFromPdf(file, {
        renderImages: true,
        scale: 1.5,
        onProgress: (current, total, msg) => {
          setProgressText(msg);
          setProgressPercent(Math.round((current / total) * 70));
        },
      });

      setProgressText('Segmenting questions and layout analysis...');
      setProgressPercent(85);

      const draftItems = segmentQuestionsFromDocument(pdfResult.fullText, pdfResult.pages, {
        defaultTopic: 'General',
        defaultSubject: selectedSubject,
        examSubjects: selectedExam.stages[0]?.subjects?.map((s) => ({ name: s.name, slug: s.slug })),
        setId: `set_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      });

      setPages(pdfResult.pages);
      setQuestions(draftItems);
      if (draftItems.length > 0) {
        setSelectedQuestionId(draftItems[0].id);
      }
      setProgressPercent(100);
      setProgressText('Extraction completed.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to extract questions from document.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Apply Answer Key Text
  const handleApplyAnswerKey = () => {
    if (!answerKeyInputText.trim()) return;
    const parsedMap = parseAnswerKeyText(answerKeyInputText);

    if (parsedMap.size === 0) {
      setKeyMatchFeedback('No valid question-answer pairs detected. Use format: "1-A, 2-B, 3-C".');
      return;
    }

    const { updatedQuestions, matchedCount, conflictCount } = reconcileAnswerKeys(questions, parsedMap);
    setQuestions(updatedQuestions);
    setKeyMatchFeedback(
      `Successfully matched ${matchedCount} answers.${conflictCount > 0 ? ` Flagged ${conflictCount} conflicts for review.` : ''}`
    );
    setTimeout(() => {
      setIsAnswerKeyModalOpen(false);
      setKeyMatchFeedback(null);
      setAnswerKeyInputText('');
    }, 1500);
  };

  // Toggle correct answer manually
  const handleSetCorrectAnswer = (questionId: string, optIdx: number) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const nextFlags = q.issueFlags.filter((f) => f !== 'MISSING_ANSWER');
        return {
          ...q,
          correctAnswer: optIdx,
          answerSource: 'MANUAL_HUMAN_ENTRY',
          issueFlags: nextFlags,
          status: 'HUMAN_APPROVED',
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  // Delete question from set
  const handleDeleteQuestion = (questionId: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== questionId));
    if (selectedQuestionId === questionId) {
      setSelectedQuestionId(null);
    }
  };

  // Update question subject individually
  const handleUpdateQuestionSubject = (questionId: string, newSubject: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, subject: newSubject } : q))
    );
  };

  const examSubjects = selectedExam?.stages?.[0]?.subjects?.map((s) => s.name) || [];
  const allPossibleSubjectNames = Array.from(
    new Set([
      ...examSubjects,
      'Quantitative Aptitude',
      'Reasoning Ability',
      'General Awareness',
      'General Studies',
      'English Language',
      'English',
      'Arithmetic',
      ...questions.map((q) => q.subject),
    ])
  ).filter(Boolean);

  const distinctSubjectsInSet = Array.from(new Set(questions.map((q) => q.subject))).filter(Boolean);

  // Publish valid questions to Question Bank
  const handlePublishToBank = () => {
    if (!file || questions.length === 0) return;
    const defaultSetName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');

    try {
      const result = publishDraftSetToQuestionBank(
        defaultSetName,
        file.name,
        selectedExamSlug,
        questions
      );

      setPublishSuccess({
        count: result.publishedCount,
        setName: result.questionSet.name,
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to publish questions.');
    }
  };

  // Filter items
  const filteredQuestions = questions.filter((q) => {
    if (subjectFilter !== 'ALL' && q.subject !== subjectFilter) return false;
    if (filterMode === 'ISSUES') return q.issueFlags.length > 0;
    if (filterMode === 'MISSING_ANS') return q.correctAnswer === null;
    if (filterMode === 'DUPLICATES') return q.issueFlags.includes('DUPLICATE_IN_DOCUMENT');
    return true;
  });

  const readyCount = questions.filter((q) => q.correctAnswer !== null && q.issueFlags.length === 0).length;
  const issuesCount = questions.length - readyCount;
  const missingAnsCount = questions.filter((q) => q.correctAnswer === null).length;

  return (
    <div className="space-y-6 animate-fade-in text-[#16203b] dark:text-[#eff2ff]">
      {/* Header */}
      <div>
        <div className="text-[10px] tracking-[0.8px] font-bold text-[#8490a9] dark:text-[#99a9c2] uppercase">
          DOCUMENT IMPORT &amp; OCR ENGINE
        </div>
        <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#16203b] dark:text-[#eff2ff] mt-1 mb-1">
          Exam Question Paper Ingestion
        </h1>
        <p className="text-xs sm:text-[13px] text-[#8490a9] dark:text-[#99a9c2]">
          Positioned multi-page extraction, two-column reconstruction, conflict-safe answer keys, and visual bounding box review.
        </p>
      </div>

      {/* Step 1: File Upload & Configuration (Shown if no questions loaded yet) */}
      {questions.length === 0 && (
        <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-6 sm:p-8 shadow-xs space-y-6">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileDrop}
            className="border-2 border-dashed border-[#5147da]/40 hover:border-[#5147da] dark:border-[#5147da]/30 rounded-2xl p-8 sm:p-12 text-center bg-[#f0edff]/30 dark:bg-[#302e54]/20 transition cursor-pointer"
            onClick={() => document.getElementById('doc-file-input')?.click()}
          >
            <input
              id="doc-file-input"
              type="file"
              accept=".pdf,image/*"
              className="hidden"
              onChange={handleFileInput}
            />
            <UploadCloud className="w-12 h-12 text-[#5147da] dark:text-[#938afa] mx-auto mb-3" />
            <h3 className="text-base font-extrabold text-[#16203b] dark:text-[#eff2ff]">
              {file ? file.name : 'Choose or drop question paper PDF'}
            </h3>
            <p className="text-xs text-[#8490a9] dark:text-[#99a9c2] mt-1">
              Supports single &amp; two-column question papers, PYQ booklets, and answer keys (up to 50MB)
            </p>
          </div>

          {/* Config Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-[#8490a9] dark:text-[#99a9c2] mb-1.5">
                Target Examination
              </label>
              <select
                value={selectedExamSlug}
                onChange={(e) => setSelectedExamSlug(e.target.value)}
                className="w-full p-2.5 rounded-[9px] bg-[#f2f4fa] dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-semibold text-[#16203b] dark:text-[#eff2ff]"
              >
                {EXAM_PRESETS.map((ep) => (
                  <option key={ep.id} value={ep.slug}>
                    {ep.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#8490a9] dark:text-[#99a9c2] mb-1.5 flex items-center justify-between">
                <span>Default Subject / Syllabus Scope</span>
                <span className="text-[10px] font-semibold text-[#5147da] dark:text-[#938afa]">All subjects or single</span>
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full p-2.5 rounded-[9px] bg-[#f2f4fa] dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-semibold text-[#16203b] dark:text-[#eff2ff] focus:ring-1 focus:ring-[#5147da] focus:border-[#5147da]"
              >
                <option value="ALL_SUBJECTS">✨ All Subjects / Full Syllabus (Complete Mock Paper)</option>
                {examSubjects.length > 0 && (
                  <optgroup label={`${selectedExam.name} Subjects`}>
                    {selectedExam.stages[0].subjects.map((sub) => (
                      <option key={sub.id} value={sub.name}>
                        {sub.name} ({sub.questionCount} Questions)
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Standard Subjects">
                  <option value="Quantitative Aptitude">Quantitative Aptitude / Mathematics</option>
                  <option value="Reasoning Ability">Reasoning Ability / Mental Ability</option>
                  <option value="General Awareness">General Awareness / General Studies</option>
                  <option value="English Language">English Language</option>
                </optgroup>
              </select>
            </div>
          </div>

          {/* Action Button & Progress */}
          {file && (
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={handleStartExtraction}
                disabled={isProcessing}
                className="w-full py-3 rounded-[9px] bg-[#5147da] text-white font-extrabold text-xs shadow-xs hover:bg-[#4338ca] transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{progressText}</span>
                  </>
                ) : (
                  <>
                    <span>Start Two-Column Document Ingestion</span>
                    <span>→</span>
                  </>
                )}
              </button>

              {isProcessing && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full bg-[#f2f4fa] dark:bg-[#26344a] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5147da] rounded-full transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-right text-[#8490a9]">
                    {progressPercent}%
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-400">
              {errorMessage}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Quality Review & Visual Inspection Workspace */}
      {questions.length > 0 && (
        <div className="space-y-6">
          {/* Metrics Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 shadow-xs">
              <div className="text-[#8490a9] text-[11px] font-medium">Total Questions</div>
              <div className="text-2xl font-black text-[#16203b] dark:text-[#eff2ff] mt-1">
                {questions.length}
              </div>
            </div>

            <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 shadow-xs">
              <div className="text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">Ready to Publish</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {readyCount}
              </div>
            </div>

            <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 shadow-xs">
              <div className="text-amber-600 dark:text-amber-400 text-[11px] font-bold">Needs Review</div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                {issuesCount}
              </div>
            </div>

            <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-4 shadow-xs">
              <div className="text-rose-600 dark:text-rose-400 text-[11px] font-bold">Missing Answers</div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
                {missingAnsCount}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[13px] p-3 shadow-xs">
            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold transition ${
                  filterMode === 'ALL'
                    ? 'bg-[#5147da] text-white'
                    : 'bg-[#f2f4fa] dark:bg-[#26344a] text-[#8490a9] hover:text-[#16203b]'
                }`}
              >
                All ({questions.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('ISSUES')}
                className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold transition ${
                  filterMode === 'ISSUES'
                    ? 'bg-amber-600 text-white'
                    : 'bg-[#f2f4fa] dark:bg-[#26344a] text-[#8490a9] hover:text-[#16203b]'
                }`}
              >
                Issues ({issuesCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('MISSING_ANS')}
                className={`px-2.5 py-1 rounded-[7px] text-[11px] font-bold transition ${
                  filterMode === 'MISSING_ANS'
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#f2f4fa] dark:bg-[#26344a] text-[#8490a9] hover:text-[#16203b]'
                }`}
              >
                Missing Answer ({missingAnsCount})
              </button>

              {distinctSubjectsInSet.length > 1 && (
                <div className="flex items-center gap-1 pl-2 border-l border-[#e8ecf4] dark:border-[#2e3c52] flex-wrap">
                  <span className="text-[10px] font-bold text-[#8490a9]">Subject:</span>
                  <button
                    type="button"
                    onClick={() => setSubjectFilter('ALL')}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                      subjectFilter === 'ALL'
                        ? 'bg-[#16203b] text-white dark:bg-white dark:text-[#16203b]'
                        : 'bg-[#f2f4fa] dark:bg-[#26344a] text-[#8490a9]'
                    }`}
                  >
                    Any
                  </button>
                  {distinctSubjectsInSet.map((sName) => (
                    <button
                      key={sName}
                      type="button"
                      onClick={() => setSubjectFilter(sName)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                        subjectFilter === sName
                          ? 'bg-[#5147da] text-white'
                          : 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                      }`}
                    >
                      {sName} ({questions.filter((q) => q.subject === sName).length})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tool Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAnswerKeyModalOpen(true)}
                className="px-3 py-1.5 rounded-[8px] bg-[#f0edff] dark:bg-[#302e54] text-[#5147da] dark:text-[#938afa] text-xs font-bold hover:bg-[#e0dbff] transition flex items-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Reconcile Answer Key</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSourceInspector(!showSourceInspector)}
                className="px-3 py-1.5 rounded-[8px] bg-[#f2f4fa] dark:bg-[#26344a] text-[#16203b] dark:text-[#eff2ff] text-xs font-bold hover:bg-[#e8ecf4] transition flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{showSourceInspector ? 'Hide Canvas' : 'Show Canvas'}</span>
              </button>

              <button
                type="button"
                onClick={handlePublishToBank}
                disabled={readyCount === 0}
                className="px-4 py-1.5 rounded-[8px] bg-[#079b73] text-white text-xs font-extrabold hover:bg-[#05805e] transition shadow-xs disabled:opacity-50 flex items-center gap-1.5"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Publish {readyCount} Questions</span>
              </button>
            </div>
          </div>

          {publishSuccess && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
              <div>
                <strong className="font-bold">Published to Question Bank:</strong> Successfully created question set "{publishSuccess.setName}" with {publishSuccess.count} verified questions.
              </div>
              {onNavigateToQuestionBank && (
                <button
                  type="button"
                  onClick={onNavigateToQuestionBank}
                  className="font-bold text-[#5147da] dark:text-[#938afa] underline ml-4 flex items-center gap-1"
                >
                  <span>Go to Bank</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Main Grid: Question Review Queue + Visual Source Inspector */}
          <div className={`grid gap-5 ${showSourceInspector ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
            {/* Left: Questions List */}
            <div className="space-y-3.5 max-h-[650px] overflow-y-auto pr-1">
              {filteredQuestions.map((q) => {
                const isSelected = q.id === selectedQuestionId;
                const isEditing = q.id === editingQuestionId;
                const hasMissingAns = q.correctAnswer === null;

                return (
                  <div
                    key={q.id}
                    onClick={() => setSelectedQuestionId(q.id)}
                    className={`bg-white dark:bg-[#1b2536] border rounded-[13px] p-4 transition shadow-xs cursor-pointer ${
                      isSelected
                        ? 'border-[#5147da] ring-1 ring-[#5147da]'
                        : 'border-[#e8ecf4] dark:border-[#2e3c52] hover:border-[#5147da]/40'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between text-xs mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-[#5147da] dark:text-[#938afa]">
                          Q.{q.sourceQuestionNumber}
                        </span>
                        <span className="text-[10px] font-bold text-[#8490a9] dark:text-[#99a9c2]">
                          Page {q.sourcePage}
                        </span>
                        <select
                          value={q.subject}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleUpdateQuestionSubject(q.id, e.target.value);
                          }}
                          className="text-[10px] font-bold py-0.5 px-2 rounded-md bg-[#f0edff] dark:bg-[#302e54] text-[#5147da] dark:text-[#b4abff] border border-[#5147da]/20 cursor-pointer hover:border-[#5147da]"
                          title="Click to change subject for this question"
                        >
                          {allPossibleSubjectNames.map((sName) => (
                            <option key={sName} value={sName}>
                              {sName}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {q.issueFlags.map((flag) => (
                          <span
                            key={flag}
                            className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400"
                          >
                            {flag.replace(/_/g, ' ')}
                          </span>
                        ))}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteQuestion(q.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 transition"
                          title="Delete question"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Question Stem */}
                    <div className="text-xs font-medium text-[#16203b] dark:text-[#eff2ff] leading-relaxed mb-3">
                      {q.normalizedText}
                    </div>

                    {/* Options (4 options) */}
                    <div className="space-y-1.5 mb-3">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = q.correctAnswer === optIdx;
                        return (
                          <div
                            key={opt.key}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetCorrectAnswer(q.id, optIdx);
                            }}
                            className={`flex items-center justify-between p-2 rounded-[8px] border text-xs cursor-pointer transition ${
                              isCorrect
                                ? 'bg-[#e5f8f0] border-emerald-500 text-emerald-800 dark:bg-[#214740] dark:text-[#46deb1]'
                                : 'bg-[#f8fafc] dark:bg-[#111827] border-[#e8ecf4] dark:border-[#2e3c52] hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded font-extrabold text-[10px] flex items-center justify-center bg-white dark:bg-[#1b2536] shadow-xs">
                                {opt.key}
                              </span>
                              <span>{opt.text}</span>
                            </div>
                            {isCorrect && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-[#46deb1]" />}
                          </div>
                        );
                      })}
                    </div>

                    {/* Question Footer */}
                    <div className="flex items-center justify-between pt-2 border-t border-[#e8ecf4] dark:border-[#2e3c52] text-[10px] text-[#8490a9]">
                      <span>Source: {q.sourceExamName || selectedExam.name}</span>
                      <span className="font-bold">
                        {hasMissingAns ? (
                          <span className="text-amber-600">Select correct option</span>
                        ) : (
                          <span className="text-emerald-600">Answer: Option {String.fromCharCode(65 + (q.correctAnswer || 0))}</span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Visual Source Inspector */}
            {showSourceInspector && (
              <SourceInspector
                pages={pages}
                questions={questions}
                selectedQuestionId={selectedQuestionId}
                onSelectQuestion={(id) => setSelectedQuestionId(id)}
              />
            )}
          </div>
        </div>
      )}

      {/* Answer Key Modal */}
      {isAnswerKeyModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[16px] max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-[#5147da]" />
                <h3 className="font-extrabold text-sm text-[#16203b] dark:text-[#eff2ff]">
                  Reconcile Answer Key
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAnswerKeyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#8490a9] dark:text-[#99a9c2]">
              Paste the answer key sheet text below. Accepts formats like:
              <br />
              <code className="text-[11px] bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">
                1-A, 2-B, 3-C, 4-D
              </code> or <code className="text-[11px] bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">
                1.(b) 2.(c) 3.(a)
              </code>
            </p>

            <textarea
              rows={5}
              value={answerKeyInputText}
              onChange={(e) => setAnswerKeyInputText(e.target.value)}
              placeholder="Paste answer key text here e.g. 1-A 2-B 3-C..."
              className="w-full p-3 rounded-lg bg-[#f2f4fa] dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-mono text-[#16203b] dark:text-[#eff2ff] focus:outline-none focus:ring-2 focus:ring-[#5147da]"
            />

            {keyMatchFeedback && (
              <div className="p-2.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-xs text-[#5147da] dark:text-[#938afa] font-semibold">
                {keyMatchFeedback}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAnswerKeyModalOpen(false)}
                className="px-4 py-2 rounded-[8px] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-bold text-[#8490a9] hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyAnswerKey}
                className="px-4 py-2 rounded-[8px] bg-[#5147da] text-white text-xs font-bold hover:bg-[#4338ca] shadow-xs"
              >
                Apply &amp; Reconcile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
