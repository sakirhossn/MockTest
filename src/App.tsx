import React, { useState, useEffect } from 'react';
import { HelpCircle, ShieldCheck } from 'lucide-react';
import { Sidebar, NavigationView } from './components/common/Sidebar';
import { TopHeader } from './components/common/TopHeader';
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
import { DocumentImportPage } from './features/documentImport/DocumentImportPage';
import { ProfileModal } from './components/profile/ProfileModal';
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
  const [currentView, setCurrentView] = useState<NavigationView>('dashboard');
  const [selectedExam, setSelectedExam] = useState<ExamCategory>('rrb_ntpc');
  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [activeResult, setActiveResult] = useState<TestResult | null>(null);

  // Mobile Drawer State
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Modals State
  const [isGeneratorOpen, setIsGeneratorOpen] = useState<boolean>(false);
  const [generatorInitialExam, setGeneratorInitialExam] = useState<ExamCategory>('rrb_ntpc');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [confirmExam, setConfirmExam] = useState<ExamCategory | null>(null);

  // User / Auth State (Guest mode supported)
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
    const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mocktest_theme', 'dark');
      if (metaColorScheme) metaColorScheme.setAttribute('content', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mocktest_theme', 'light');
      if (metaColorScheme) metaColorScheme.setAttribute('content', 'light');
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
    const found = PRELOADED_TESTS.find((t) => t.id === result.testId);
    if (found) {
      setActiveTest(found);
    } else if (activeTest && activeTest.id === result.testId) {
      // Keep existing active test
    } else {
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

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    localStorage.removeItem('mocktest_user_email');
    setUserEmail(null);
  };

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-[#16203b] dark:bg-[#111827] dark:text-[#eff2ff] transition-colors duration-150">
      {/* Distraction-Free Fullscreen Exam View (NO Sidebar, NO TopHeader) */}
      {currentView === 'exam' && activeTest ? (
        <main className="min-h-screen">
          <ExamPortal
            test={activeTest}
            userId={userEmail || undefined}
            candidateName={(userEmail || 'Candidate').split('@')[0]}
            onFinishTest={handleFinishTest}
            onExitWithoutSubmit={() => setCurrentView('dashboard')}
          />
        </main>
      ) : (
        /* Workspace Shell: Persistent Left Sidebar + Sticky Topbar + Content */
        <div className="flex min-h-screen">
          {/* Left Sidebar */}
          <Sidebar
            currentView={currentView}
            onNavigate={(view) => setCurrentView(view)}
            onOpenGenerator={() => {
              setGeneratorInitialExam(selectedExam);
              setIsGeneratorOpen(true);
            }}
            onOpenSettings={() => setIsSettingsOpen(true)}
            isOpenMobile={isMobileMenuOpen}
            onCloseMobile={() => setIsMobileMenuOpen(false)}
          />

          {/* Main Column */}
          <div className="flex-1 flex flex-col min-w-0">
            <TopHeader
              onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode(!darkMode)}
              userEmail={userEmail}
              onOpenAuth={() => setIsAuthOpen(true)}
              onOpenProfile={() => setIsProfileOpen(true)}
              onLogout={handleLogout}
            />

            <main className="flex-1 max-w-[1300px] w-full mx-auto p-4 sm:p-6 lg:p-8">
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
                  userEmail={userEmail}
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

              {currentView === 'results' && activeResult && activeTest && (
                <ResultsView
                  result={activeResult}
                  test={activeTest}
                  onRetake={() => {
                    setConfirmExam(activeTest.examType);
                  }}
                  onGoHome={() => setCurrentView('dashboard')}
                  onStartDrill={(drillTest) => {
                    setActiveTest(drillTest);
                    setCurrentView('exam');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {currentView === 'documentImport' && (
                <DocumentImportPage
                  onNavigateToQuestionBank={() => setCurrentView('questionBank')}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Confirmation Modal before starting test */}
      <Modal
        isOpen={!!confirmExam}
        onClose={() => setConfirmExam(null)}
        maxWidth="md"
        title={
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#f0edff] dark:bg-[#302e54] text-[#5147da] dark:text-[#938afa]">
              <HelpCircle className="w-5 h-5" />
            </div>
            <span>
              Start {confirmExam ? EXAM_CONFIGS.find((c) => c.id === confirmExam)?.shortName : ''} Mock Test?
            </span>
          </div>
        }
        description="Review test parameters before entering the distraction-free exam portal."
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#f2f4fa] dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs text-[#16203b] dark:text-[#eff2ff] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[#8490a9] dark:text-[#99a9c2]">Duration Limit:</span>
              <span className="font-bold text-[#16203b] dark:text-[#eff2ff]">
                {confirmExam
                  ? PRELOADED_TESTS.find((t) => t.examType === confirmExam)?.durationMinutes ||
                    EXAM_CONFIGS.find((c) => c.id === confirmExam)?.durationMinutes || 60
                  : 60} Minutes
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8490a9] dark:text-[#99a9c2]">Total Questions:</span>
              <span className="font-bold text-[#16203b] dark:text-[#eff2ff]">
                {confirmExam
                  ? PRELOADED_TESTS.find((t) => t.examType === confirmExam)?.questions.length ||
                    getBankQuestions({ examSlug: confirmExam || '' }).length || 10
                  : 10} MCQs
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8490a9] dark:text-[#99a9c2]">Marking Scheme:</span>
              <span className="font-bold text-[#16203b] dark:text-[#eff2ff]">
                +{confirmExam ? EXAM_CONFIGS.find((c) => c.id === confirmExam)?.marksPerQuestion || 1 : 1} Correct &bull; -{confirmExam ? (((EXAM_CONFIGS.find((c) => c.id === confirmExam)?.marksPerQuestion || 1) * (EXAM_CONFIGS.find((c) => c.id === confirmExam)?.negativeMarkRatio || 0.25)).toFixed(2)) : '0.25'} Negative
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8490a9] dark:text-[#99a9c2]">Attempt Recovery:</span>
              <Badge variant="mint" size="xs" dot>
                Authoritative Resume Active
              </Badge>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#e8ecf4] dark:border-[#2e3c52]">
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

      {/* Generator Modal (Untouched, Frozen Baseline Preserved) */}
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

      {/* Candidate Profile Modal */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userEmail={userEmail}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        canClose={true}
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
