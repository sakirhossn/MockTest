import React from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Clock,
  BarChart2,
  Database,
  FileText,
  UploadCloud,
  BookOpen,
  Settings,
  X,
} from 'lucide-react';

export type NavigationView =
  | 'dashboard'
  | 'exam'
  | 'results'
  | 'history'
  | 'syllabus'
  | 'questionBank'
  | 'pyq'
  | 'documentImport';

interface SidebarProps {
  currentView: NavigationView;
  onNavigate: (view: NavigationView) => void;
  onOpenGenerator: () => void;
  onOpenSettings: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  onOpenGenerator,
  onOpenSettings,
  isOpenMobile,
  onCloseMobile,
}) => {
  const handleNavClick = (view: NavigationView) => {
    onNavigate(view);
    onCloseMobile();
  };

  const handleGeneratorClick = () => {
    onOpenGenerator();
    onCloseMobile();
  };

  const handleSettingsClick = () => {
    onOpenSettings();
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Persistent Left Sidebar Shell */}
      <aside
        id="sidebar"
        className={`fixed top-0 bottom-0 left-0 z-50 w-56 lg:sticky lg:top-0 lg:h-screen lg:z-30 bg-white dark:bg-[#1b2536] border-r border-[#e8ecf4] dark:border-[#2e3c52] p-5 flex flex-col transition-transform duration-200 ease-in-out select-none ${
          isOpenMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pt-1 pb-4">
          <div
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-[11px] bg-[#5147da] text-white flex items-center justify-center font-bold text-lg shadow-sm shadow-[#5147da]/20 group-hover:scale-105 transition-transform">
              ✦
            </div>
            <span className="font-black text-xl tracking-tight text-[#16203b] dark:text-[#eff2ff]">
              mocktest<span className="text-[#7770e9]">.</span>
            </span>
          </div>

          {/* Mobile Close Button */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto space-y-6 pt-2 pr-1">
          {/* Section: WORKSPACE */}
          <div>
            <div className="text-[10px] tracking-[1.5px] font-extrabold text-[#8490a9] dark:text-[#99a9c2] uppercase px-3 mb-2">
              WORKSPACE
            </div>
            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left transition-colors ${
                  currentView === 'dashboard'
                    ? 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                    : 'text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Dashboard</span>
              </button>

              <button
                type="button"
                onClick={handleGeneratorClick}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a] transition-colors"
              >
                <Sparkles className="w-4 h-4 shrink-0 text-[#5147da] dark:text-[#938afa]" />
                <span>AI Generator</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('history')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left transition-colors ${
                  currentView === 'history'
                    ? 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                    : 'text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>My Mock Tests</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('results')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left transition-colors ${
                  currentView === 'results'
                    ? 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                    : 'text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a]'
                }`}
              >
                <BarChart2 className="w-4 h-4 shrink-0" />
                <span>Analytics &amp; Results</span>
              </button>
            </nav>
          </div>

          {/* Section: LIBRARY */}
          <div>
            <div className="text-[10px] tracking-[1.5px] font-extrabold text-[#8490a9] dark:text-[#99a9c2] uppercase px-3 mb-2">
              LIBRARY
            </div>
            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => handleNavClick('questionBank')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left transition-colors ${
                  currentView === 'questionBank'
                    ? 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                    : 'text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a]'
                }`}
              >
                <Database className="w-4 h-4 shrink-0" />
                <span>Question Bank</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('pyq')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left transition-colors ${
                  currentView === 'pyq'
                    ? 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                    : 'text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a]'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>PYQ Papers</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('documentImport')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left transition-colors ${
                  currentView === 'documentImport'
                    ? 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                    : 'text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a]'
                }`}
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>Document Import</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavClick('syllabus')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left transition-colors ${
                  currentView === 'syllabus'
                    ? 'bg-[#f0edff] text-[#5147da] dark:bg-[#302e54] dark:text-[#938afa]'
                    : 'text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a]'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Exam Patterns</span>
              </button>

              <button
                type="button"
                onClick={handleSettingsClick}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-left text-[#8490a9] dark:text-[#99a9c2] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a] transition-colors"
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Settings</span>
              </button>
            </nav>
          </div>
        </div>

        {/* Motivational Sidefooter Card */}
        <div className="mt-auto pt-4">
          <div className="p-3.5 rounded-[13px] bg-[#f0edff] dark:bg-[#302e54] text-[#5147da] dark:text-[#938afa] text-xs font-bold leading-snug">
            <div>✧ Practice smarter</div>
            <small className="block text-[#5147da]/80 dark:text-[#938afa]/80 font-normal mt-1 text-[11px] leading-tight">
              Stay consistent and build exam confidence.
            </small>
          </div>
        </div>
      </aside>
    </>
  );
};
