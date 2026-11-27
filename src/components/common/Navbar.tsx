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
} from 'lucide-react';
import { ExamCategory } from '../../types/exam';
import { EXAM_CONFIGS } from '../../data/mockExams';
import { getSupabaseClient } from '../../services/supabase/supabaseClient';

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
  const moreDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (moreDropdownRef.current && !moreDropdownRef.current.contains(event.target as Node)) {
        setIsDesktopMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isMoreActive = currentView === 'history';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo & Brand */}
        <div className="flex items-center gap-6">
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 group text-left focus:outline-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-indigo-400 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white">
                  Mock<span className="text-indigo-600 dark:text-indigo-400">Master</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                RRB • SSC • IBPS • WBPSC
              </p>
            </div>
          </button>

          {/* Quick Target Exam Selector */}
          <div className="hidden md:flex items-center">
            <select
              value={selectedExam}
              onChange={(e) => onSelectExam(e.target.value as ExamCategory)}
              aria-label="Select Target Exam"
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-750 transition cursor-pointer"
            >
              {EXAM_CONFIGS.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  Target: {exam.shortName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center Navigation Links (Hidden in exam mode) */}
        {currentView !== 'exam' && (
          <nav className="hidden lg:flex items-center gap-1">
            <button
              onClick={() => onNavigate('dashboard')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                currentView === 'dashboard'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => onNavigate('syllabus')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                currentView === 'syllabus'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4 text-blue-500" />
              <span>Exam Patterns</span>
            </button>

            <button
              onClick={() => onNavigate('pyq')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                currentView === 'pyq'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-4 h-4 text-amber-500" />
              <span>PYQ Papers</span>
            </button>

            <button
              onClick={() => onNavigate('questionBank')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                currentView === 'questionBank'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <Database className="w-4 h-4 text-indigo-500" />
              <span>Question Bank</span>
            </button>

            {/* More Menu Dropdown */}
            <div className="relative" ref={moreDropdownRef}>
              <button
                onClick={() => setIsDesktopMoreOpen(!isDesktopMoreOpen)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                  isMoreActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
                }`}
                title="Additional features and tools"
              >
                <Menu className="w-4 h-4 text-slate-500" />
                <span>More</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isDesktopMoreOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDesktopMoreOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Additional Options
                  </div>

                  <button
                    onClick={() => {
                      onNavigate('history');
                      setIsDesktopMoreOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold text-left transition ${
                      currentView === 'history'
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                      <History className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block font-bold">Past Attempts</span>
                      <span className="text-[11px] text-slate-400 font-normal">Score history &amp; speed analytics</span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      onOpenGenerator();
                      setIsDesktopMoreOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold text-left text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                  >
                    <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                      <FilePlus className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block font-bold">Generate Exam</span>
                      <span className="text-[11px] text-slate-400 font-normal">AI mock or PDF/OCR upload</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Create Test CTA Button */}
          {currentView !== 'exam' && (
            <button
              onClick={onOpenGenerator}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 active:scale-95 transition shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Mock Generator
            </button>
          )}

          {/* Dark / Light Toggle */}
          <button
            onClick={onToggleDarkMode}
            aria-label="Toggle color theme"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Settings Modal Button */}
          <button
            onClick={onOpenSettings}
            aria-label="Configure AI Keys & Supabase"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition relative"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User Auth Profile Trigger */}
          <div className="flex items-center gap-1">
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-850 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition"
              title={
                userEmail
                  ? Boolean(getSupabaseClient() && localStorage.getItem('mocktest_is_demo_mode') === 'false')
                    ? 'Connected with Supabase Cloud'
                    : 'Local Demo Account (No cloud sync)'
                  : 'Sign In / Local Profile'
              }
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-[11px] font-bold">
                {userEmail ? userEmail.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="hidden md:inline max-w-[90px] truncate">
                {userEmail || 'Profile'}
              </span>
              {userEmail && (
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider ${
                    Boolean(getSupabaseClient() && localStorage.getItem('mocktest_is_demo_mode') === 'false')
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}
                >
                  {Boolean(getSupabaseClient() && localStorage.getItem('mocktest_is_demo_mode') === 'false')
                    ? 'Cloud'
                    : 'Demo'}
                </span>
              )}
            </button>
            {userEmail && onLogout && (
              <button
                onClick={onLogout}
                title="Sign Out"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          {currentView !== 'exam' && (
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 lg:hidden transition ml-0.5"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Collapsible Navigation Menu */}
      {currentView !== 'exam' && isMobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 pt-3 pb-4 space-y-3 shadow-xl">
          {/* Target Exam Selector on mobile */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Target Examination
            </label>
            <select
              value={selectedExam}
              onChange={(e) => {
                onSelectExam(e.target.value as ExamCategory);
                setIsMobileMenuOpen(false);
              }}
              aria-label="Select Target Exam"
              className="w-full text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {EXAM_CONFIGS.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  Target: {exam.shortName}
                </option>
              ))}
            </select>
          </div>

          {/* Navigation Items */}
          <nav className="flex flex-col gap-1">
            <button
              onClick={() => {
                onNavigate('dashboard');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                currentView === 'dashboard'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-indigo-500" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => {
                onOpenGenerator();
                setIsMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 text-left transition"
            >
              <FilePlus className="w-4 h-4 text-emerald-500" />
              <span>Generate Exam</span>
            </button>

            <button
              onClick={() => {
                onNavigate('syllabus');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                currentView === 'syllabus'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4 text-blue-500" />
              <span>Exam Patterns & Syllabi</span>
            </button>

            <button
              onClick={() => {
                onNavigate('questionBank');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                currentView === 'questionBank'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <Database className="w-4 h-4 text-amber-500" />
              <span>Question Bank</span>
            </button>

            <button
              onClick={() => {
                onNavigate('pyq');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                currentView === 'pyq'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-4 h-4 text-amber-500" />
              <span>Previous Year Papers (PYQ)</span>
            </button>

            <button
              onClick={() => {
                onNavigate('history');
                setIsMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition text-left ${
                currentView === 'history'
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <History className="w-4 h-4 text-purple-500" />
              <span>Past Attempts</span>
            </button>
          </nav>

          {/* Quick AI Mock Generator CTA button for Mobile */}
          <button
            onClick={() => {
              onOpenGenerator();
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-sm font-semibold shadow-md active:scale-95 transition"
          >
            <Sparkles className="w-4 h-4" />
            AI Mock Generator
          </button>
        </div>
      )}
    </header>
  );
};
