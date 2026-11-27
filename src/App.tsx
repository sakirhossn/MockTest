import React, { useState, useEffect } from 'react';
import { HelpCircle, Sparkles, ShieldCheck } from 'lucide-react';
import { Navbar } from './components/common/Navbar';
import { Dashboard } from './components/dashboard/Dashboard';
import { ExamPortal } from './components/exam/ExamPortal';
import { ResultsView } from './components/results/ResultsView';
import { HistoryView } from './components/history/HistoryView';
import { ExamGeneratorModal } from './components/generator/ExamGeneratorModal';
import { SettingsModal } from './components/settings/SettingsModal';
import { AuthModal } from './components/auth/AuthModal';
import { ExamPatternView } from './components/syllabus/ExamPatternView';
import { QuestionBankView } from './components/questionBank/QuestionBankView';
import { PYQView } from './components/pyq/PYQView';
import { Modal } from './components/ui/Modal';
import { Button } from './components/ui/Button';
import { Badge } from './components/ui/Badge';
import { ExamCategory, MockTest, TestResult, ExamPreset, ExamStageConfig } from './types/exam';
import { PRELOADED_TESTS, EXAM_CONFIGS } from './data/mockExams';
import {
  getBankQuestions,
  createMockTestFromBankQuestions,
  syncCloudQuestionBank,
} from './services/storage/questionBankStore';
import { syncCloudTestResults } from './services/storage/historyStore';
import { getSupabaseClient } from './services/supabase/supabaseClient';
import { createMockTestForStage } from './services/exam/stageExamService';

export const App: React.FC = () => {
  // Navigation & Active Test State
  const [currentView, setCurrentView] = useState<
    'dashboard' | 'exam' | 'results' | 'history' | 'syllabus' | 'questionBank' | 'pyq'
  >('dashboard');
  const [selectedExam, setSelectedExam] = useState<ExamCategory>('rrb_ntpc');
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [activeResult, setActiveResult] = useState<TestResult | null>(null);

  // Modals
  const [isGeneratorOpen, setIsGeneratorOpen] = useState<boolean>(false);
  const [generatorInitialExam, setGeneratorInitialExam] = useState<ExamCategory>('rrb_ntpc');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [confirmExam, setConfirmExam] = useState<ExamCategory | null>(null);

  // User / Auth State (Login enforced)
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    return localStorage.getItem('mocktest_user_email');
  });

  // Dark Mode Theme State
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('mocktest_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mocktest_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mocktest_theme', 'light');
    }
  }, [darkMode]);

  // Sync Supabase auth session and cloud test history
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        localStorage.setItem('mocktest_user_email', session.user.email);
        syncCloudTestResults();
        syncCloudQuestionBank();
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        localStorage.setItem('mocktest_user_email', session.user.email);
        syncCloudTestResults();
        syncCloudQuestionBank();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const getOrGenerateMockTest = (category: ExamCategory): MockTest => {
    const preloaded = PRELOADED_TESTS.find((t) => t.examType === category);
    if (preloaded) return preloaded;

    const cfg = EXAM_CONFIGS.find((c) => c.id === category);
    const bankQs = getBankQuestions({ examSlug: category });
    const pool = bankQs.length > 0 ? bankQs : getBankQuestions().slice(0, 10);
    const mpq = cfg?.marksPerQuestion || 1;
    const neg = (cfg?.marksPerQuestion || 1) * (cfg?.negativeMarkRatio || 0.25);

    return createMockTestFromBankQuestions(
      `${cfg?.shortName || category.toUpperCase()} Full Live Mock Test`,
      pool,
      category,
      cfg?.durationMinutes || 60,
      mpq,
      neg
    );
  };

  // Start preloaded authentic exam immediately
  const handleStartPreloadedExam = (category: ExamCategory) => {
    const test = getOrGenerateMockTest(category);
    setActiveTest(test);
    setCurrentView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open generator modal with specific exam pre-selected
  const handleOpenGeneratorWithExam = (category: ExamCategory) => {
    setGeneratorInitialExam(category);
    setIsGeneratorOpen(true);
  };

  // Callback when a new test is generated via AI or OCR
  const handleTestGenerated = (test: MockTest) => {
    setActiveTest(test);
    setCurrentView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Launch stage-specific test from ExamPatternView (e.g. CBT-1 vs CBT-2)
  const handleSelectStageForTest = (exam: ExamPreset, stage: ExamStageConfig) => {
    const test = createMockTestForStage(exam, stage);
    setActiveTest(test);
    setCurrentView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Launch test from Question Bank
  const handleStartTestFromBank = (test: MockTest) => {
    setActiveTest(test);
    setCurrentView('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Callback when test is submitted
  const handleFinishTest = (result: TestResult) => {
    setActiveResult(result);
    setCurrentView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Review a past result from history or dashboard
  const handleViewResult = (result: TestResult) => {
    setActiveResult(result);
    // Find matching test structure or recreate minimal question set for solution review
    const found = PRELOADED_TESTS.find((t) => t.id === result.testId);
    if (found) {
      setActiveTest(found);
    } else if (activeTest && activeTest.id === result.testId) {
      // Keep existing active test
    } else {
      // Use preserved testQuestions from result or fallback to exam preloaded questions
      const questions =
        result.testQuestions && result.testQuestions.length > 0
          ? result.testQuestions
          : (PRELOADED_TESTS.find((t) => t.examType === result.examType) || PRELOADED_TESTS[0]).questions;

      setActiveTest({
        id: result.testId,
        title: result.testTitle,
        examType: result.examType,
        description: 'Completed Test Review',
        durationMinutes: Math.round(result.timeTakenSeconds / 60) || 20,
        totalMarks: result.maxScore,
        marksPerQuestion: 1,
        negativeMark: 0.25,
        sections: result.sectionBreakdown.map((s) => s.sectionName),
        questions,
        createdAt: result.completedAt,
      });
    }
    setCurrentView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      {/* Universal Navbar (Hidden inside active ExamPortal for distraction-free exam simulation) */}
      {currentView !== 'exam' && (
        <Navbar
          currentView={currentView}
          onNavigate={(view) => setCurrentView(view)}
          onOpenGenerator={() => {
            setGeneratorInitialExam(selectedExam);
            setIsGeneratorOpen(true);
          }}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onLogout={async () => {
            const supabase = getSupabaseClient();
            if (supabase) {
              await supabase.auth.signOut().catch(() => {});
            }
            localStorage.removeItem('mocktest_user_email');
            setUserEmail(null);
          }}
          selectedExam={selectedExam}
          onSelectExam={(exam) => setSelectedExam(exam)}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          userEmail={userEmail || undefined}
          isGuest={!userEmail}
        />
      )}

      {/* Main View Container */}
      <main className={`flex-1 ${currentView === 'exam' ? 'p-0' : 'max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6'}`}>
        {currentView === 'dashboard' && (
          <Dashboard
            onStartPreloadedExam={(cat) => setConfirmExam(cat)}
            onOpenGeneratorWithExam={handleOpenGeneratorWithExam}
            onOpenGenerator={() => {
              setGeneratorInitialExam(selectedExam);
              setIsGeneratorOpen(true);
            }}
            onViewResult={handleViewResult}
            onSelectStageForTest={handleSelectStageForTest}
            onNavigate={(view) => setCurrentView(view)}
            onStartPYQTest={handleStartTestFromBank}
          />
        )}

        {currentView === 'pyq' && (
          <PYQView
            onStartTest={handleStartTestFromBank}
            onSelectExam={(cat) => setSelectedExam(cat)}
          />
        )}

        {currentView === 'history' && (
          <HistoryView
            onSelectResult={handleViewResult}
            onBackToDashboard={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'syllabus' && (
          <ExamPatternView onSelectStageForTest={handleSelectStageForTest} />
        )}

        {currentView === 'questionBank' && (
          <QuestionBankView onStartTest={handleStartTestFromBank} />
        )}

        {currentView === 'exam' && activeTest && (
          <ExamPortal
            test={activeTest}
            userId={userEmail || undefined}
            candidateName={(userEmail || 'Candidate').split('@')[0]}
            onFinishTest={handleFinishTest}
            onExitWithoutSubmit={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'results' && activeResult && activeTest && (
          <ResultsView
            result={activeResult}
            test={activeTest}
            onRetake={() => {
              setConfirmExam(activeTest.examType);
            }}
            onGoHome={() => setCurrentView('dashboard')}
          />
        )}
      </main>

      {/* Footer (Hidden in exam mode) */}
      {currentView !== 'exam' && (
        <footer className="border-t border-navy-200/80 dark:border-navy-800 py-6 bg-white dark:bg-navy-950 transition-colors text-center text-xs text-navy-500 dark:text-navy-400 no-print mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-medium">
              <span className="font-bold text-navy-900 dark:text-white">MockMaster AI</span>
              <span>•</span>
              <span>RRB NTPC, SSC CGL/CHSL, IBPS PO, WBPSC Exam Simulator</span>
            </div>
            <div className="text-navy-400 dark:text-navy-500 text-[11px] flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-mint-500"></span>
              <span>Zero-Server Client-Side Engine • Free Serverless Architecture</span>
            </div>
          </div>
        </footer>
      )}

      {/* Confirmation Modal before starting test */}
      <Modal
        isOpen={!!confirmExam}
        onClose={() => setConfirmExam(null)}
        maxWidth="md"
        title={
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
              <HelpCircle className="w-5 h-5" />
            </div>
            <span>Start {confirmExam ? EXAM_CONFIGS.find((c) => c.id === confirmExam)?.shortName : ''} Mock Test?</span>
          </div>
        }
        description="Review test parameters before entering the distraction-free exam portal."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-navy-50 dark:bg-navy-850/60 border border-navy-200 dark:border-navy-800 text-xs text-navy-700 dark:text-navy-300 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-navy-500 dark:text-navy-400">Duration Limit:</span>
              <span className="font-bold text-navy-900 dark:text-white">
                {confirmExam
                  ? PRELOADED_TESTS.find((t) => t.examType === confirmExam)?.durationMinutes ||
                    EXAM_CONFIGS.find((c) => c.id === confirmExam)?.durationMinutes || 60
                  : 60} Minutes
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-navy-500 dark:text-navy-400">Total Questions:</span>
              <span className="font-bold text-navy-900 dark:text-white">
                {confirmExam
                  ? PRELOADED_TESTS.find((t) => t.examType === confirmExam)?.questions.length ||
                    getBankQuestions({ examSlug: confirmExam || '' }).length || 10
                  : 10} MCQs
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-navy-500 dark:text-navy-400">Marking Scheme:</span>
              <span className="font-bold text-navy-900 dark:text-white">
                +{confirmExam ? EXAM_CONFIGS.find((c) => c.id === confirmExam)?.marksPerQuestion || 1 : 1} Correct &bull; -{confirmExam ? (((EXAM_CONFIGS.find((c) => c.id === confirmExam)?.marksPerQuestion || 1) * (EXAM_CONFIGS.find((c) => c.id === confirmExam)?.negativeMarkRatio || 0.25)).toFixed(2)) : '0.25'} Negative
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-navy-500 dark:text-navy-400">Attempt Recovery:</span>
              <Badge variant="mint" size="xs" dot>
                Authoritative Resume Active
              </Badge>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-navy-100 dark:border-navy-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmExam(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const cat = confirmExam;
                setConfirmExam(null);
                if (cat) handleStartPreloadedExam(cat);
              }}
              leftIcon={<ShieldCheck className="w-4 h-4" />}
            >
              Begin Mock Test
            </Button>
          </div>
        </div>
      </Modal>

      {/* Generator Modal */}
      <ExamGeneratorModal
        isOpen={isGeneratorOpen}
        onClose={() => setIsGeneratorOpen(false)}
        onTestGenerated={handleTestGenerated}
        initialExam={generatorInitialExam}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onDataReset={() => {
          if (currentView === 'results' || currentView === 'history') {
            setCurrentView('dashboard');
          }
        }}
      />

      {/* Auth Modal (Enforced if not logged in) */}
      <AuthModal
        isOpen={isAuthOpen || !userEmail}
        canClose={!!userEmail}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(email) => {
          setUserEmail(email);
          setIsAuthOpen(false);
          syncCloudTestResults();
          syncCloudQuestionBank();
        }}
      />
    </div>
  );
};

export default App;
