import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Send,
  Maximize2,
  Minimize2,
  Menu,
  X,
  User,
  FileDown,
  ShieldAlert,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { MockTest, UserAnswerState, QuestionStatus, TestResult, SectionBreakdown } from '../../types/exam';
import { MathRenderer } from '../common/MathRenderer';
import { EXAM_CONFIGS } from '../../data/mockExams';
import { downloadMockPaperPDF } from '../../utils/pdfExport';
import {
  getActiveAttempt,
  saveActiveAttempt,
  clearActiveAttempt,
} from '../../services/storage/attemptStore';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface ExamPortalProps {
  test: MockTest;
  candidateName?: string;
  userId?: string;
  onFinishTest: (result: TestResult) => void;
  onExitWithoutSubmit: () => void;
}

export const ExamPortal: React.FC<ExamPortalProps> = ({
  test,
  candidateName = 'Aspirant (General Category)',
  userId,
  onFinishTest,
  onExitWithoutSubmit,
}) => {
  const effectiveUserId = (userId || candidateName || 'guest')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  // Attempt Rehydration / Initialization
  const [attemptState] = useState(() => {
    const existing = getActiveAttempt(test.id, effectiveUserId);
    const now = Date.now();
    if (existing && existing.deadlineAt > now) {
      return {
        isRehydrated: true,
        startTime: existing.startTime,
        deadlineAt: existing.deadlineAt,
        initialIndex: Math.min(existing.currentIndex, test.questions.length - 1),
        initialAnswers: existing.userAnswers,
        initialSelected: existing.selectedOption,
        initialTimes: existing.questionTimes,
        initialSecondsRemaining: Math.max(0, Math.round((existing.deadlineAt - now) / 1000)),
      };
    }
    const startTime = now;
    const deadlineAt = now + test.durationMinutes * 60 * 1000;
    const initialAns: Record<string, UserAnswerState> = {};
    test.questions.forEach((q, idx) => {
      initialAns[q.id] = {
        questionId: q.id,
        selectedOption: null,
        status: idx === 0 ? 'not_answered' : 'not_visited',
        timeSpentSeconds: 0,
      };
    });
    return {
      isRehydrated: false,
      startTime,
      deadlineAt,
      initialIndex: 0,
      initialAnswers: initialAns,
      initialSelected: null,
      initialTimes: {},
      initialSecondsRemaining: test.durationMinutes * 60,
    };
  });

  // Navigation & Question State
  const [currentIndex, setCurrentIndex] = useState<number>(attemptState.initialIndex);
  const [activeSection, setActiveSection] = useState<string>(
    test.questions[attemptState.initialIndex]?.section || test.sections[0] || 'Section 1'
  );
  const [userAnswers, setUserAnswers] = useState<Record<string, UserAnswerState>>(attemptState.initialAnswers);
  const [selectedOption, setSelectedOption] = useState<number | null>(attemptState.initialSelected);

  // Timer State (in seconds)
  const [secondsRemaining, setSecondsRemaining] = useState<number>(attemptState.initialSecondsRemaining);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [rehydratedNotice, setRehydratedNotice] = useState<boolean>(attemptState.isRehydrated);

  // UI preferences
  const [fontSizeLevel, setFontSizeLevel] = useState<'normal' | 'large' | 'xlarge'>('normal');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Authoritative refs to eliminate stale closures and race conditions
  const startTimeRef = useRef<number>(attemptState.startTime);
  const deadlineAtRef = useRef<number>(attemptState.deadlineAt);
  const isSubmittingRef = useRef<boolean>(false);
  const latestAnswersRef = useRef<Record<string, UserAnswerState>>(attemptState.initialAnswers);
  const selectedOptionRef = useRef<number | null>(attemptState.initialSelected);
  const currentIndexRef = useRef<number>(attemptState.initialIndex);
  const questionStartTimeRef = useRef<number>(Date.now());
  const questionTimesRef = useRef<Record<string, number>>(attemptState.initialTimes);

  const currentQuestion = test.questions[currentIndex];
  const examConfig = EXAM_CONFIGS.find((c) => c.id === test.examType) || EXAM_CONFIGS[0];

  // Keep selectedOptionRef and currentIndexRef in sync
  useEffect(() => {
    selectedOptionRef.current = selectedOption;
  }, [selectedOption]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  // Robust Countdown Timer based on authoritative deadlineAt
  useEffect(() => {
    const checkTimer = () => {
      if (isSubmittingRef.current) return;
      const now = Date.now();
      const remaining = Math.max(0, Math.round((deadlineAtRef.current - now) / 1000));
      setSecondsRemaining(remaining);
      if (remaining <= 0) {
        handleFinalSubmit('timeout');
      }
    };

    const timer = setInterval(checkTimer, 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkTimer();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Sync selectedOption when moving between questions
  useEffect(() => {
    if (!currentQuestion) return;
    const ans = userAnswers[currentQuestion.id];
    setSelectedOption(ans ? ans.selectedOption : null);
    if (currentQuestion.section && currentQuestion.section !== activeSection) {
      setActiveSection(currentQuestion.section);
    }
  }, [currentIndex, currentQuestion]);

  // Track time spent per question and persist active attempt
  useEffect(() => {
    questionStartTimeRef.current = Date.now();
    return () => {
      if (!currentQuestion) return;
      const elapsed = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
      questionTimesRef.current[currentQuestion.id] =
        (questionTimesRef.current[currentQuestion.id] || 0) + elapsed;
    };
  }, [currentIndex]);

  // Periodic and change-based attempt persistence
  useEffect(() => {
    if (isSubmittingRef.current) return;
    saveActiveAttempt({
      attemptId: test.id,
      testId: test.id,
      userId: effectiveUserId,
      test,
      startTime: startTimeRef.current,
      deadlineAt: deadlineAtRef.current,
      currentIndex,
      userAnswers,
      selectedOption,
      questionTimes: questionTimesRef.current,
      lastUpdated: Date.now(),
    });
  }, [userAnswers, selectedOption, currentIndex]);

  const formatTime = (secs: number): string => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const updateCurrentQuestionStatus = (newStatus: QuestionStatus, opt: number | null) => {
    if (!currentQuestion) return;
    const qId = currentQuestion.id;
    const elapsed = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
    const totalQTime = (questionTimesRef.current[qId] || 0) + elapsed;
    questionTimesRef.current[qId] = totalQTime;
    questionStartTimeRef.current = Date.now();

    const updated = {
      ...userAnswers,
      [qId]: {
        questionId: qId,
        selectedOption: opt,
        status: newStatus,
        timeSpentSeconds: totalQTime,
      },
    };

    setUserAnswers(updated);
    latestAnswersRef.current = updated;
  };

  const handleSaveAndNext = () => {
    if (selectedOption !== null) {
      updateCurrentQuestionStatus('answered', selectedOption);
    } else {
      updateCurrentQuestionStatus('not_answered', null);
    }
    goToNextQuestion();
  };

  const handleMarkForReviewAndNext = () => {
    if (selectedOption !== null) {
      updateCurrentQuestionStatus('answered_and_marked', selectedOption);
    } else {
      updateCurrentQuestionStatus('marked', null);
    }
    goToNextQuestion();
  };

  const handleClearResponse = () => {
    setSelectedOption(null);
    updateCurrentQuestionStatus('not_answered', null);
  };

  const goToNextQuestion = () => {
    if (currentIndex < test.questions.length - 1) {
      const nextIdx = currentIndex + 1;
      const nextQ = test.questions[nextIdx];
      if (nextQ && (!userAnswers[nextQ.id] || userAnswers[nextQ.id].status === 'not_visited')) {
        const updated = {
          ...latestAnswersRef.current,
          [nextQ.id]: {
            questionId: nextQ.id,
            selectedOption: null,
            status: 'not_answered' as QuestionStatus,
            timeSpentSeconds: questionTimesRef.current[nextQ.id] || 0,
          },
        };
        setUserAnswers(updated);
        latestAnswersRef.current = updated;
      }
      setCurrentIndex(nextIdx);
    }
  };

  const goToPreviousQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleJumpToQuestion = (index: number) => {
    if (index >= 0 && index < test.questions.length) {
      const targetQ = test.questions[index];
      if (targetQ && (!userAnswers[targetQ.id] || userAnswers[targetQ.id].status === 'not_visited')) {
        const updated = {
          ...latestAnswersRef.current,
          [targetQ.id]: {
            questionId: targetQ.id,
            selectedOption: null,
            status: 'not_answered' as QuestionStatus,
            timeSpentSeconds: questionTimesRef.current[targetQ.id] || 0,
          },
        };
        setUserAnswers(updated);
        latestAnswersRef.current = updated;
      }
      setCurrentIndex(index);
      setIsMobileDrawerOpen(false);
    }
  };

  const handleSectionSwitch = (sectionName: string) => {
    setActiveSection(sectionName);
    const targetIdx = test.questions.findIndex((q) => q.section === sectionName);
    if (targetIdx !== -1) {
      handleJumpToQuestion(targetIdx);
    }
  };

  const handleFinalSubmit = (reason: 'timeout' | 'manual' = 'manual') => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setIsSubmitModalOpen(false);

    // Flush current question active selection into answers payload
    const activeQ = test.questions[currentIndexRef.current];
    const currentOpt = selectedOptionRef.current;
    const finalAnswers = { ...latestAnswersRef.current };

    if (activeQ) {
      const elapsed = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
      const totalQTime = (questionTimesRef.current[activeQ.id] || 0) + elapsed;
      questionTimesRef.current[activeQ.id] = totalQTime;

      if (currentOpt !== null) {
        const existingStatus = finalAnswers[activeQ.id]?.status;
        const newStatus =
          existingStatus === 'marked' || existingStatus === 'answered_and_marked'
            ? 'answered_and_marked'
            : 'answered';
        finalAnswers[activeQ.id] = {
          questionId: activeQ.id,
          selectedOption: currentOpt,
          status: newStatus,
          timeSpentSeconds: totalQTime,
        };
      } else if (!finalAnswers[activeQ.id] || finalAnswers[activeQ.id].status === 'not_visited') {
        finalAnswers[activeQ.id] = {
          questionId: activeQ.id,
          selectedOption: null,
          status: 'not_answered',
          timeSpentSeconds: totalQTime,
        };
      }
    }

    const now = Date.now();
    const totalElapsedSeconds = Math.min(
      test.durationMinutes * 60,
      Math.max(1, Math.round((now - startTimeRef.current) / 1000))
    );

    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    let markedCount = 0;

    const sectionStatsMap: Record<string, SectionBreakdown> = {};
    test.sections.forEach((sec) => {
      sectionStatsMap[sec] = {
        sectionName: sec,
        totalQuestions: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        score: 0,
        accuracy: 0,
        timeSpentSeconds: 0,
      };
    });

    const speedPerQuestion: { questionId: string; seconds: number; isCorrect: boolean }[] = [];

    test.questions.forEach((q) => {
      const ans = finalAnswers[q.id];
      const secName = q.section || test.sections[0] || 'General';
      if (!sectionStatsMap[secName]) {
        sectionStatsMap[secName] = {
          sectionName: secName,
          totalQuestions: 0,
          attempted: 0,
          correct: 0,
          incorrect: 0,
          unattempted: 0,
          score: 0,
          accuracy: 0,
          timeSpentSeconds: 0,
        };
      }

      sectionStatsMap[secName].totalQuestions++;
      const timeSpent = questionTimesRef.current[q.id] || 0;
      sectionStatsMap[secName].timeSpentSeconds += timeSpent;

      if (ans && ans.selectedOption !== null) {
        sectionStatsMap[secName].attempted++;
        const isCorrect = ans.selectedOption === q.correctAnswer;
        if (isCorrect) {
          correctCount++;
          sectionStatsMap[secName].correct++;
          sectionStatsMap[secName].score += test.marksPerQuestion;
        } else {
          incorrectCount++;
          sectionStatsMap[secName].incorrect++;
          sectionStatsMap[secName].score -= test.negativeMark;
        }
        speedPerQuestion.push({ questionId: q.id, seconds: timeSpent, isCorrect });
      } else {
        unattemptedCount++;
        sectionStatsMap[secName].unattempted++;
      }

      if (ans && (ans.status === 'marked' || ans.status === 'answered_and_marked')) {
        markedCount++;
      }
    });

    // Compute Section Accuracy
    const sectionBreakdown = Object.values(sectionStatsMap).map((sec) => ({
      ...sec,
      score: parseFloat(sec.score.toFixed(2)),
      accuracy: sec.attempted > 0 ? Math.round((sec.correct / sec.attempted) * 100) : 0,
    }));

    // Real negative score calculation without arbitrary zero-clamping
    const rawTotalScore =
      correctCount * test.marksPerQuestion - incorrectCount * test.negativeMark;
    const finalScore = parseFloat(rawTotalScore.toFixed(2));
    const maxScore = test.questions.length * test.marksPerQuestion;
    const percentage = parseFloat(((finalScore / (maxScore || 1)) * 100).toFixed(1));
    const attemptedCount = correctCount + incorrectCount;
    const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    const fullExamMarks = (examConfig?.totalQuestions || 100) * (examConfig?.marksPerQuestion || 1);
    const cutoffProportion = (examConfig?.expectedCutoffs?.general || 0) / (fullExamMarks || 1);
    const scaledCutoff = parseFloat((cutoffProportion * maxScore).toFixed(2));
    const clearedCutoff = finalScore >= scaledCutoff;

    const result: TestResult = {
      id: `result-${Date.now()}`,
      testId: test.id,
      testTitle: test.title,
      examType: test.examType,
      userId: effectiveUserId,
      completedAt: new Date().toISOString(),
      timeTakenSeconds: totalElapsedSeconds,
      totalQuestions: test.questions.length,
      attemptedCount,
      correctCount,
      incorrectCount,
      unattemptedCount,
      markedCount,
      totalScore: finalScore,
      maxScore,
      percentage,
      accuracy,
      cutoffs: examConfig.expectedCutoffs,
      scaledCutoff,
      fullCutoff: examConfig.expectedCutoffs.general,
      clearedCutoff,
      sectionBreakdown,
      userAnswers: finalAnswers,
      weaknessReport: [],
      speedPerQuestion,
      testQuestions: test.questions,
    };

    // Clear active attempt from persistent storage
    clearActiveAttempt(test.id, effectiveUserId);

    onFinishTest(result);
  };

  // Dynamic font sizing
  const fontSizeClasses = {
    normal: 'text-sm sm:text-base leading-relaxed',
    large: 'text-base sm:text-lg leading-relaxed',
    xlarge: 'text-lg sm:text-xl leading-relaxed',
  }[fontSizeLevel];

  // Palette summary counts
  const paletteCounts = {
    answered: 0,
    notAnswered: 0,
    notVisited: 0,
    marked: 0,
    answeredMarked: 0,
  };

  test.questions.forEach((q) => {
    const ans = userAnswers[q.id];
    const status = ans?.status || 'not_visited';
    if (status === 'answered') paletteCounts.answered++;
    else if (status === 'not_answered') paletteCounts.notAnswered++;
    else if (status === 'marked') paletteCounts.marked++;
    else if (status === 'answered_and_marked') paletteCounts.answeredMarked++;
    else paletteCounts.notVisited++;
  });

  const totalTimeSeconds = test.durationMinutes * 60;
  const timeProgress = Math.max(0, Math.min(100, (secondsRemaining / totalTimeSeconds) * 100));

  return (
    <div className="min-h-screen bg-navy-50/60 dark:bg-navy-950 flex flex-col select-none">
      {/* 1. TCS iON Real Exam Header */}
      <header className="bg-navy-900 text-white px-4 sm:px-6 py-3 flex items-center justify-between border-b border-navy-800 shadow-md sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center font-black text-white shadow-sm text-sm">
            {test.examType.slice(0, 3).toUpperCase()}
          </div>
          <div>
            <h1 className="font-extrabold text-sm sm:text-base leading-tight tracking-tight text-white line-clamp-1">
              {test.title}
            </h1>
            <p className="text-[11px] text-navy-400 hidden sm:flex items-center gap-2 mt-0.5">
              <span>Marking: <strong className="text-white">+{test.marksPerQuestion}</strong> | <strong className="text-rose-400">-{test.negativeMark}</strong></span>
              <span>&bull;</span>
              <span>Pattern: {examConfig.shortName}</span>
            </p>
          </div>
        </div>

        {/* Right Info: Timer & Controls */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Zoom / Font Size controls */}
          <div className="hidden md:flex items-center gap-1 bg-navy-800 rounded-xl p-1 text-navy-300 border border-navy-700/60">
            <button
              onClick={() => setFontSizeLevel('normal')}
              className={`px-2 py-0.5 text-xs font-semibold rounded-lg ${fontSizeLevel === 'normal' ? 'bg-brand-600 text-white' : 'hover:bg-navy-700'}`}
              title="Default Font Size"
            >
              A
            </button>
            <button
              onClick={() => setFontSizeLevel('large')}
              className={`px-2 py-0.5 text-xs font-bold rounded-lg ${fontSizeLevel === 'large' ? 'bg-brand-600 text-white' : 'hover:bg-navy-700'}`}
              title="Large Font Size"
            >
              A+
            </button>
            <button
              onClick={() => setFontSizeLevel('xlarge')}
              className={`px-2 py-0.5 text-xs font-extrabold rounded-lg ${fontSizeLevel === 'xlarge' ? 'bg-brand-600 text-white' : 'hover:bg-navy-700'}`}
              title="Extra Large Font Size"
            >
              A++
            </button>
          </div>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            aria-label="Toggle Fullscreen Mode"
            className="hidden sm:flex p-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-navy-300 border border-navy-700/60 transition"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Download Paper without Answers */}
          <button
            onClick={() => downloadMockPaperPDF(test, { includeSolutions: false })}
            title="Download Offline Question Paper (Solutions hidden during active exam)"
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-navy-200 border border-navy-700/60 text-xs font-semibold transition"
          >
            <FileDown className="w-3.5 h-3.5 text-brand-400" />
            <span>Paper</span>
          </button>

          {/* Countdown Clock with authoritative status */}
          <div
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-mono font-bold text-sm sm:text-base border transition ${
              secondsRemaining < 300
                ? 'bg-rose-950/80 text-rose-300 border-rose-600 animate-pulse'
                : 'bg-navy-800 text-mint-400 border-navy-700'
            }`}
          >
            <Clock className={`w-4 h-4 ${secondsRemaining < 300 ? 'text-rose-400' : 'text-mint-400'}`} />
            <span>{formatTime(secondsRemaining)}</span>
          </div>

          {/* Candidate Profile Avatar */}
          <div className="flex items-center gap-2 pl-2 border-l border-navy-800">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-purple-600 flex items-center justify-center text-xs font-bold text-white shadow-xs">
              <User className="w-4 h-4" />
            </div>
            <div className="hidden xl:block text-left">
              <div className="text-xs font-bold leading-none text-white max-w-[120px] truncate">{candidateName}</div>
              <div className="text-[10px] text-mint-400 font-medium mt-0.5 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-mint-400 animate-pulse"></span>
                <span>Active CBT</span>
              </div>
            </div>
          </div>

          {/* Mobile Drawer Toggle */}
          <button
            onClick={() => setIsMobileDrawerOpen(true)}
            aria-label="Toggle Question Navigator"
            className="p-2 rounded-xl bg-brand-600 text-white lg:hidden transition shadow-sm"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Progress bar across total duration */}
      <div className="w-full h-1 bg-navy-800">
        <div
          className={`h-full transition-all duration-1000 ${
            secondsRemaining < 300 ? 'bg-rose-500' : 'bg-brand-500'
          }`}
          style={{ width: `${timeProgress}%` }}
        />
      </div>

      {/* Rehydration Recovery Status Alert */}
      {rehydratedNotice && (
        <div className="bg-mint-50 dark:bg-mint-950/70 border-b border-mint-200 dark:border-mint-800 px-4 py-2.5 flex items-center justify-between text-xs text-mint-800 dark:text-mint-200">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-mint-600 shrink-0" />
            <span>
              <strong>Attempt Rehydrated:</strong> Your active exam session and previous answers have been restored automatically.
            </span>
          </div>
          <button
            onClick={() => setRehydratedNotice(false)}
            className="text-mint-600 hover:text-mint-900 dark:text-mint-300 font-bold ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Section Navigation Tabs Bar */}
      <div className="bg-white dark:bg-navy-900 border-b border-navy-200/80 dark:border-navy-800 px-4 sm:px-6 py-2.5 flex items-center justify-between overflow-x-auto gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-navy-400 uppercase tracking-wider hidden sm:inline">
            Sections:
          </span>
          <div className="flex items-center gap-1.5">
            {test.sections.map((sec) => {
              const isActive = sec === activeSection;
              const sectionQuestions = test.questions.filter((q) => q.section === sec);
              const answeredInSection = sectionQuestions.filter(
                (q) => userAnswers[q.id]?.status === 'answered' || userAnswers[q.id]?.status === 'answered_and_marked'
              ).length;

              return (
                <button
                  key={sec}
                  onClick={() => handleSectionSwitch(sec)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'bg-navy-50 dark:bg-navy-800 text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-750 border border-navy-200/60 dark:border-navy-700'
                  }`}
                >
                  <span>{sec}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      isActive ? 'bg-white/20 text-white' : 'bg-navy-200 dark:bg-navy-700 text-navy-600 dark:text-navy-300'
                    }`}
                  >
                    {answeredInSection}/{sectionQuestions.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setIsExitModalOpen(true)}
            className="text-rose-600 dark:text-rose-400 hover:underline font-semibold text-xs px-2 py-1"
          >
            Exit Exam
          </button>
        </div>
      </div>

      {/* 3. Main Examination Work Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: Question Canvas */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-4xl w-full mx-auto space-y-6">
            {/* Question Info Header Card */}
            <div className="flex items-center justify-between pb-4 border-b border-navy-200/80 dark:border-navy-800">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="px-3 py-1 rounded-xl bg-navy-900 text-white dark:bg-navy-100 dark:text-navy-900 text-sm font-extrabold shadow-xs">
                  Question {currentIndex + 1}
                </span>
                <Badge variant="brand" size="sm">
                  {currentQuestion?.section || activeSection}
                </Badge>
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="text-mint-600 dark:text-mint-400 bg-mint-50 dark:bg-mint-950/60 px-2.5 py-1 rounded-lg border border-mint-200 dark:border-mint-900/60">
                  +{test.marksPerQuestion}.00
                </span>
                <span className="text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900/60">
                  -{test.negativeMark.toFixed(2)} Neg
                </span>
              </div>
            </div>

            {/* Question Body */}
            <Card className="p-6 sm:p-8 shadow-subtle border border-navy-200/80 dark:border-navy-800">
              <div className={`text-navy-900 dark:text-navy-100 font-medium ${fontSizeClasses}`}>
                <MathRenderer text={currentQuestion?.questionText || 'Question loading...'} />
              </div>

              {/* Options Stack */}
              <div className="mt-8 space-y-3" role="radiogroup" aria-label="Question Options">
                {currentQuestion?.options.map((option, optIdx) => {
                  const isSelected = selectedOption === optIdx;
                  const letter = String.fromCharCode(65 + optIdx); // A, B, C, D

                  return (
                    <label
                      key={optIdx}
                      onClick={() => setSelectedOption(optIdx)}
                      className={`flex items-start gap-3.5 p-4 rounded-2xl border transition-all cursor-pointer min-h-[48px] select-none ${
                        isSelected
                          ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40 ring-1 ring-brand-500 shadow-sm'
                          : 'border-navy-200 dark:border-navy-800 bg-white dark:bg-navy-900 hover:border-navy-300 dark:hover:border-navy-700 hover:bg-navy-50/50 dark:hover:bg-navy-850/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.id}`}
                        checked={isSelected}
                        onChange={() => setSelectedOption(optIdx)}
                        className="sr-only"
                        aria-label={`Option ${letter}`}
                      />

                      {/* Option Letter Icon */}
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-brand-600 text-white shadow-xs'
                            : 'bg-navy-100 dark:bg-navy-800 text-navy-700 dark:text-navy-300'
                        }`}
                      >
                        {letter}
                      </span>

                      {/* Option Content with LaTeX */}
                      <div className="flex-1 pt-0.5 text-navy-800 dark:text-navy-200 text-sm font-medium">
                        <MathRenderer text={option} />
                      </div>
                    </label>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Action Buttons Bar */}
          <div className="max-w-4xl w-full mx-auto pt-6 border-t border-navy-200/80 dark:border-navy-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPreviousQuestion}
                disabled={currentIndex === 0}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearResponse}
                leftIcon={<RotateCcw className="w-3.5 h-3.5 text-navy-500" />}
              >
                Clear Response
              </Button>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleMarkForReviewAndNext}
                leftIcon={<Bookmark className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />}
              >
                Mark for Review &amp; Next
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveAndNext}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Save &amp; Next
              </Button>

              <Button
                variant="mint"
                size="sm"
                onClick={() => setIsSubmitModalOpen(true)}
                leftIcon={<Send className="w-3.5 h-3.5" />}
                className="hidden sm:inline-flex"
              >
                Submit Exam
              </Button>
            </div>
          </div>
        </div>

        {/* Right Side: TCS iON Question Palette (Desktop View) */}
        <aside className="hidden lg:flex w-80 border-l border-navy-200/80 dark:border-navy-800 bg-white dark:bg-navy-900/90 flex-col">
          <PaletteContent
            test={test}
            currentIndex={currentIndex}
            userAnswers={userAnswers}
            paletteCounts={paletteCounts}
            onJumpToQuestion={handleJumpToQuestion}
            onSubmitExam={() => setIsSubmitModalOpen(true)}
          />
        </aside>
      </div>

      {/* Mobile Drawer Question Palette */}
      {isMobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setIsMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-80 max-w-[85vw] ml-auto h-full bg-white dark:bg-navy-900 shadow-2xl flex flex-col z-10 animate-slide-up">
            <div className="p-4 border-b border-navy-200 dark:border-navy-800 flex items-center justify-between">
              <span className="font-extrabold text-sm text-navy-900 dark:text-white">
                Question Palette
              </span>
              <button
                onClick={() => setIsMobileDrawerOpen(false)}
                className="p-1.5 rounded-xl text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <PaletteContent
                test={test}
                currentIndex={currentIndex}
                userAnswers={userAnswers}
                paletteCounts={paletteCounts}
                onJumpToQuestion={handleJumpToQuestion}
                onSubmitExam={() => {
                  setIsMobileDrawerOpen(false);
                  setIsSubmitModalOpen(true);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Pre-Submit Summary Modal */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        maxWidth="lg"
        title={
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <span>Exam Submission Summary</span>
          </div>
        }
        description="Verify your question attempts before concluding your exam attempt."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3.5 rounded-2xl bg-mint-50 dark:bg-mint-950/40 border border-mint-200 dark:border-mint-800/60 text-center">
              <div className="text-xl font-black text-mint-600 dark:text-mint-400">
                {paletteCounts.answered}
              </div>
              <div className="text-[10px] font-bold text-mint-800 dark:text-mint-300 uppercase mt-0.5">
                Answered
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-center">
              <div className="text-xl font-black text-rose-600 dark:text-rose-400">
                {paletteCounts.notAnswered}
              </div>
              <div className="text-[10px] font-bold text-rose-800 dark:text-rose-300 uppercase mt-0.5">
                Unanswered
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 text-center">
              <div className="text-xl font-black text-purple-600 dark:text-purple-400">
                {paletteCounts.marked + paletteCounts.answeredMarked}
              </div>
              <div className="text-[10px] font-bold text-purple-800 dark:text-purple-300 uppercase mt-0.5">
                Marked
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-navy-100 dark:bg-navy-800 border border-navy-200 dark:border-navy-700 text-center">
              <div className="text-xl font-black text-navy-600 dark:text-navy-300">
                {paletteCounts.notVisited}
              </div>
              <div className="text-[10px] font-bold text-navy-500 dark:text-navy-400 uppercase mt-0.5">
                Not Visited
              </div>
            </div>
          </div>

          <div className="text-xs text-navy-600 dark:text-navy-300 bg-navy-50 dark:bg-navy-850 p-3.5 rounded-2xl border border-navy-200 dark:border-navy-800 leading-relaxed">
            Time Remaining: <span className="font-mono font-bold text-navy-900 dark:text-white">{formatTime(secondsRemaining)}</span>.
            Upon submission, your attempt will be scored with exact negative marks, cohort benchmarked, and full solutions unlocked.
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-navy-100 dark:border-navy-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSubmitModalOpen(false)}
            >
              Resume Exam
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleFinalSubmit('manual')}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Yes, Submit Final Exam
            </Button>
          </div>
        </div>
      </Modal>

      {/* Exit Without Submit Modal */}
      <Modal
        isOpen={isExitModalOpen}
        onClose={() => setIsExitModalOpen(false)}
        maxWidth="md"
        title="Exit Exam Without Submitting?"
        description="Are you sure you want to leave? Your answers will not be recorded in your scorecard history."
      >
        <div className="space-y-4">
          <p className="text-xs text-navy-600 dark:text-navy-400">
            You can resume this test if your time has not expired, but leaving now will abandon the current active session.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-navy-100 dark:border-navy-800">
            <Button variant="outline" size="sm" onClick={() => setIsExitModalOpen(false)}>
              Stay in Exam
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                clearActiveAttempt(test.id, effectiveUserId);
                onExitWithoutSubmit();
              }}
            >
              Exit to Dashboard
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

/**
 * Question Palette Component used in both Desktop Sidebar and Mobile Drawer
 */
const PaletteContent: React.FC<{
  test: MockTest;
  currentIndex: number;
  userAnswers: Record<string, UserAnswerState>;
  paletteCounts: {
    answered: number;
    notAnswered: number;
    notVisited: number;
    marked: number;
    answeredMarked: number;
  };
  onJumpToQuestion: (index: number) => void;
  onSubmitExam: () => void;
}> = ({
  test,
  currentIndex,
  userAnswers,
  paletteCounts,
  onJumpToQuestion,
  onSubmitExam,
}) => {
  return (
    <div className="p-4 flex flex-col h-full space-y-4">
      {/* Palette Legend */}
      <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-navy-700 dark:text-navy-300 bg-navy-50/70 dark:bg-navy-850 p-3.5 rounded-2xl border border-navy-200/80 dark:border-navy-800">
        <div className="flex items-center gap-1.5">
          <span className="w-5 h-5 rounded-lg bg-mint-500 text-white font-bold flex items-center justify-center text-[10px] shadow-xs">
            {paletteCounts.answered}
          </span>
          <span>Answered</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-5 h-5 rounded-lg bg-rose-500 text-white font-bold flex items-center justify-center text-[10px] shadow-xs">
            {paletteCounts.notAnswered}
          </span>
          <span>Not Answered</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-5 h-5 rounded-lg bg-purple-600 text-white font-bold flex items-center justify-center text-[10px] shadow-xs">
            {paletteCounts.marked}
          </span>
          <span>Marked</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="w-5 h-5 rounded-lg bg-navy-200 dark:bg-navy-700 text-navy-700 dark:text-navy-200 font-bold flex items-center justify-center text-[10px]">
            {paletteCounts.notVisited}
          </span>
          <span>Not Visited</span>
        </div>

        <div className="col-span-2 flex items-center gap-1.5 pt-1.5 border-t border-navy-200/60 dark:border-navy-750">
          <span className="w-5 h-5 rounded-lg bg-purple-600 text-white font-bold flex items-center justify-center text-[10px] relative shadow-xs">
            {paletteCounts.answeredMarked}
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-mint-400 ring-1 ring-white dark:ring-navy-900" />
          </span>
          <span>Answered &amp; Marked for Review</span>
        </div>
      </div>

      {/* Question Number Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="text-xs font-bold text-navy-700 dark:text-navy-300 mb-2.5">
          Question Navigator:
        </div>
        <div className="grid grid-cols-5 gap-2">
          {test.questions.map((q, idx) => {
            const ans = userAnswers[q.id];
            const status = ans?.status || 'not_visited';
            const isCurrent = idx === currentIndex;

            let badgeClass =
              'bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-300 hover:bg-navy-200 dark:hover:bg-navy-750';
            let hasMarkedDot = false;

            if (status === 'answered') {
              badgeClass = 'bg-mint-500 text-white hover:bg-mint-600';
            } else if (status === 'not_answered') {
              badgeClass = 'bg-rose-500 text-white hover:bg-rose-600';
            } else if (status === 'marked') {
              badgeClass = 'bg-purple-600 text-white hover:bg-purple-700';
            } else if (status === 'answered_and_marked') {
              badgeClass = 'bg-purple-600 text-white hover:bg-purple-700';
              hasMarkedDot = true;
            }

            return (
              <button
                key={q.id}
                onClick={() => onJumpToQuestion(idx)}
                className={`palette-btn h-9 w-full relative ${badgeClass} ${
                  isCurrent ? 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-navy-900 font-extrabold scale-105' : ''
                }`}
                aria-label={`Jump to Question ${idx + 1}`}
              >
                {idx + 1}
                {hasMarkedDot && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-mint-400 ring-1 ring-white dark:ring-navy-900" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit Button in Sidebar */}
      <div className="pt-3 border-t border-navy-200/80 dark:border-navy-800">
        <Button
          variant="primary"
          size="md"
          onClick={onSubmitExam}
          leftIcon={<Send className="w-4 h-4" />}
          className="w-full"
        >
          Submit Full Test
        </Button>
      </div>
    </div>
  );
};
