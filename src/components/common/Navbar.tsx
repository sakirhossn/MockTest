import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Moon,
  Sun,
  Settings,
  User,
  History,
  LayoutDashboard,
  FilePlus,
  BookOpen,
  LogOut,
  Database,
  Menu,
  X,
  FileText,
  ChevronDown,
  Cloud,
  HardDrive,
  Target,
} from 'lucide-react';
import { ExamCategory } from '../../types/exam';
import { EXAM_CONFIGS } from '../../data/mockExams';
import { getSupabaseClient } from '../../services/supabase/supabaseClient';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface NavbarProps {
  currentView: 'dashboard' | 'exam' | 'results' | 'history' | 'syllabus' | 'questionBank' | 'pyq';
  onNavigate: (view: 'dashboard' | 'history' | 'syllabus' | 'questionBank' | 'pyq') => void;
  onOpenGenerator: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onLogout?: () => void;
  selectedExam: ExamCategory;
  onSelectExam: (exam: ExamCategory) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  userEmail?: string;
  isGuest?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  onOpenGenerator,
  onOpenSettings,
  onOpenAuth,
  onLogout,
  selectedExam,
  onSelectExam,
  darkMode,
  onToggleDarkMode,
  userEmail,
  isGuest = true,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDesktopMoreOpen, setIsDesktopMoreOpen] = useState(false);
  const [isExamDropdownOpen, setIsExamDropdownOpen] = useState(false);
  const moreDropdownRef = useRef<HTMLDivElement>(null);
  const examDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(target)) {
        setIsDesktopMoreOpen(false);
      }
      if (examDropdownRef.current && !examDropdownRef.current.contains(target)) {
        setIsExamDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isMoreActive = currentView === 'history';
  const isCloudConnected = Boolean(
    getSupabaseClient() && localStorage.getItem('mocktest_is_demo_mode') === 'false'
  );

  const selectedExamConfig = EXAM_CONFIGS.find((c) => c.id === selectedExam) || EXAM_CONFIGS[0];

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'syllabus', label: 'Exam Patterns', icon: BookOpen },
    { id: 'pyq', label: 'PYQ Papers', icon: FileText },
    { id: 'questionBank', label: 'Question Bank', icon: Database },
  ] as const;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-navy-200/80 dark:border-navy-800 bg-white/90 dark:bg-navy-950/90 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left Section: Brand Logo & Target Exam */}
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-xl"
            aria-label="MockMaster AI Home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-600 to-brand-500 flex items-center justify-center text-white shadow-md shadow-brand-500/25 group-hover:scale-105 transition-all">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-navy-900 dark:text-white">
                  Mock<span className="text-brand-600 dark:text-brand-400">Master</span>
                </span>
                <Badge variant="brand" size="xs">
                  AI CBT
                </Badge>
              </div>
              <p className="text-[10px] sm:text-[11px] font-medium text-navy-500 dark:text-navy-400 hidden sm:block">
                TCS iON Standard Portal
              </p>
            </div>
          </button>

          {/* Target Exam Dropdown Pill */}
          <div className="relative hidden md:block" ref={examDropdownRef}>
            <button
              onClick={() => setIsExamDropdownOpen(!isExamDropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-navy-200 dark:border-navy-700/80 bg-navy-50/70 hover:bg-navy-100 dark:bg-navy-900 dark:hover:bg-navy-800 text-xs font-semibold text-navy-800 dark:text-navy-200 transition shadow-xs"
              aria-expanded={isExamDropdownOpen}
              aria-label="Select Target Examination"
            >
              <Target className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
              <span>Target: <strong className="font-bold text-navy-900 dark:text-white">{selectedExamConfig.shortName}</strong></span>
              <ChevronDown className={`w-3 h-3 text-navy-400 transition-transform ${isExamDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isExamDropdownOpen && (
              <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-navy-900 border border-navy-200 dark:border-navy-800 shadow-premium py-1.5 z-50 animate-slide-up">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500">
                  Select Target Exam
                </div>
                {EXAM_CONFIGS.map((exam) => (
                  <button
                    key={exam.id}
                    onClick={() => {
                      onSelectExam(exam.id);
                      setIsExamDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-left transition ${
                      selectedExam === exam.id
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                        : 'text-navy-700 dark:text-navy-300 hover:bg-navy-50 dark:hover:bg-navy-800'
                    }`}
                  >
                    <span>{exam.shortName}</span>
                    <span className="text-[10px] font-normal text-navy-400">{exam.totalQuestions} Qs</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center Navigation Links (Hidden in active exam) */}
        {currentView !== 'exam' && (
          <nav className="hidden lg:flex items-center gap-1 bg-navy-100/60 dark:bg-navy-900/60 p-1 rounded-2xl border border-navy-200/50 dark:border-navy-800/50">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-white dark:bg-navy-800 text-brand-600 dark:text-brand-400 shadow-xs'
                      : 'text-navy-600 hover:text-navy-900 dark:text-navy-400 dark:hover:text-white hover:bg-white/50 dark:hover:bg-navy-800/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* More Menu Dropdown */}
            <div className="relative" ref={moreDropdownRef}>
              <button
                onClick={() => setIsDesktopMoreOpen(!isDesktopMoreOpen)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isMoreActive
                    ? 'bg-white dark:bg-navy-800 text-brand-600 dark:text-brand-400 shadow-xs'
                    : 'text-navy-600 hover:text-navy-900 dark:text-navy-400 dark:hover:text-white hover:bg-white/50 dark:hover:bg-navy-800/50'
                }`}
                title="Additional tools"
              >
                <span>More</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${isDesktopMoreOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDesktopMoreOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-navy-900 border border-navy-200 dark:border-navy-800 shadow-premium py-2 z-50 animate-slide-up">
                  <button
                    onClick={() => {
                      onNavigate('history');
                      setIsDesktopMoreOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold text-left transition ${
                      currentView === 'history'
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                        : 'text-navy-700 dark:text-navy-300 hover:bg-navy-50 dark:hover:bg-navy-800'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                      <History className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block font-bold">Past Attempts</span>
                      <span className="text-[10px] text-navy-400 font-normal">Score history & analytics</span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      onOpenGenerator();
                      setIsDesktopMoreOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold text-left text-navy-700 dark:text-navy-300 hover:bg-navy-50 dark:hover:bg-navy-800 transition"
                  >
                    <div className="p-2 rounded-xl bg-mint-50 dark:bg-mint-950/60 text-mint-600 dark:text-mint-400">
                      <FilePlus className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block font-bold">AI Mock Generator</span>
                      <span className="text-[10px] text-navy-400 font-normal">Create or OCR question paper</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </nav>
        )}

        {/* Right Section: Action Controls & User Account */}
        <div className="flex items-center gap-2">
          {/* Create Test CTA Button */}
          {currentView !== 'exam' && (
            <Button
              variant="primary"
              size="sm"
              onClick={onOpenGenerator}
              leftIcon={<Sparkles className="w-3.5 h-3.5" />}
              className="hidden sm:inline-flex"
            >
              Generate AI Exam
            </Button>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={onToggleDarkMode}
            aria-label="Toggle color theme"
            className="p-2 rounded-xl text-navy-500 hover:text-navy-900 hover:bg-navy-100 dark:text-navy-400 dark:hover:text-white dark:hover:bg-navy-800 transition"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-navy-600" />}
          </button>

          {/* Settings Modal Button */}
          <button
            onClick={onOpenSettings}
            aria-label="Configure API Keys and Settings"
            className="p-2 rounded-xl text-navy-500 hover:text-navy-900 hover:bg-navy-100 dark:text-navy-400 dark:hover:text-white dark:hover:bg-navy-800 transition"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User Profile Pill */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-navy-200 dark:border-navy-700 bg-white hover:bg-navy-50 dark:bg-navy-900 dark:hover:bg-navy-850 text-xs font-semibold text-navy-800 dark:text-navy-200 transition shadow-xs"
              title={
                userEmail
                  ? isCloudConnected
                    ? 'Synced with Supabase Cloud'
                    : 'Local Demo Account (No cloud sync)'
                  : 'Sign In / Local Profile'
              }
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-brand-600 to-purple-600 flex items-center justify-center text-white text-[10px] font-extrabold shadow-xs">
                {userEmail ? userEmail.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="hidden md:inline max-w-[85px] truncate font-medium">
                {userEmail ? userEmail.split('@')[0] : 'Sign In'}
              </span>
              {userEmail && (
                <Badge
                  variant={isCloudConnected ? 'mint' : 'warning'}
                  size="xs"
                  dot
                >
                  {isCloudConnected ? 'Cloud' : 'Demo'}
                </Badge>
              )}
            </button>

            {userEmail && onLogout && (
              <button
                onClick={onLogout}
                title="Sign Out"
                className="p-1.5 rounded-xl border border-navy-200 dark:border-navy-700 text-navy-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Menu Hamburger */}
          {currentView !== 'exam' && (
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-xl text-navy-600 hover:bg-navy-100 dark:text-navy-400 dark:hover:bg-navy-800 lg:hidden transition"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {currentView !== 'exam' && isMobileMenuOpen && (
        <div className="lg:hidden border-t border-navy-200 dark:border-navy-800 bg-white dark:bg-navy-950 px-4 pt-3 pb-5 space-y-3 shadow-xl animate-slide-up">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-navy-400 dark:text-navy-500 mb-1.5">
              Select Target Examination
            </label>
            <select
              value={selectedExam}
              onChange={(e) => {
                onSelectExam(e.target.value as ExamCategory);
                setIsMobileMenuOpen(false);
              }}
              aria-label="Select Target Exam"
              className="w-full text-xs font-semibold px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-900 text-navy-800 dark:text-navy-200 cursor-pointer"
            >
              {EXAM_CONFIGS.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  Target: {exam.shortName} ({exam.totalQuestions} Questions)
                </option>
              ))}
            </select>
          </div>

          <nav className="flex flex-col gap-1">
            <button
              onClick={() => {
                onNavigate('dashboard');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition text-left ${
                currentView === 'dashboard'
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300'
                  : 'text-navy-700 hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-navy-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-brand-500" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => {
                onNavigate('syllabus');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition text-left ${
                currentView === 'syllabus'
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300'
                  : 'text-navy-700 hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-navy-900'
              }`}
            >
              <BookOpen className="w-4 h-4 text-blue-500" />
              <span>Exam Patterns & Syllabi</span>
            </button>

            <button
              onClick={() => {
                onNavigate('pyq');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition text-left ${
                currentView === 'pyq'
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300'
                  : 'text-navy-700 hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-navy-900'
              }`}
            >
              <FileText className="w-4 h-4 text-amber-500" />
              <span>Previous Year Papers (PYQ)</span>
            </button>

            <button
              onClick={() => {
                onNavigate('questionBank');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition text-left ${
                currentView === 'questionBank'
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300'
                  : 'text-navy-700 hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-navy-900'
              }`}
            >
              <Database className="w-4 h-4 text-mint-500" />
              <span>Question Bank</span>
            </button>

            <button
              onClick={() => {
                onNavigate('history');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition text-left ${
                currentView === 'history'
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-300'
                  : 'text-navy-700 hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-navy-900'
              }`}
            >
              <History className="w-4 h-4 text-purple-500" />
              <span>Past Attempts & Analytics</span>
            </button>
          </nav>

          <Button
            variant="primary"
            size="md"
            onClick={() => {
              onOpenGenerator();
              setIsMobileMenuOpen(false);
            }}
            leftIcon={<Sparkles className="w-4 h-4" />}
            className="w-full"
          >
            Launch AI Mock Generator
          </Button>
        </div>
      )}
    </header>
  );
};
