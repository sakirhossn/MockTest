import React, { useState, useRef, useEffect } from 'react';
import { Menu, Search, Moon, Sun, User, LogOut, LogIn, Award } from 'lucide-react';

interface TopHeaderProps {
  onOpenMobileMenu: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  userEmail?: string | null;
  onOpenAuth: () => void;
  onOpenProfile?: () => void;
  onLogout?: () => void;
  onSearch?: (query: string) => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  onOpenMobileMenu,
  darkMode,
  onToggleDarkMode,
  userEmail,
  onOpenAuth,
  onOpenProfile,
  onLogout,
  onSearch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (onSearch) {
      onSearch(val);
    }
  };

  const candidateInitial = userEmail
    ? userEmail.charAt(0).toUpperCase()
    : 'S';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-8 h-[72px] border-b border-[#e8ecf4] dark:border-[#2e3c52] bg-white dark:bg-[#1b2536] transition-colors select-none">
      {/* Left: Mobile Menu Toggle & Search Bar */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg bg-[#f2f4fa] dark:bg-[#26344a] text-[#16203b] dark:text-[#eff2ff] hover:opacity-80 transition"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8490a9] dark:text-[#99a9c2]">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search examinations, tests, questions..."
            className="w-full pl-9 pr-4 py-2.5 rounded-[10px] bg-[#f2f4fa] dark:bg-[#26344a] text-xs text-[#16203b] dark:text-[#eff2ff] placeholder-[#8490a9] dark:placeholder-[#99a9c2] border-0 focus:outline-none focus:ring-2 focus:ring-[#5147da] transition"
          />
        </div>
      </div>

      {/* Right: Theme Toggle & User Account */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-2.5 rounded-[9px] bg-[#f2f4fa] dark:bg-[#26344a] text-[#16203b] dark:text-[#eff2ff] hover:opacity-85 transition"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User Avatar & Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="w-[35px] h-[35px] rounded-full bg-[#e0dbff] text-[#443ab4] dark:bg-[#302e54] dark:text-[#938afa] font-extrabold text-sm flex items-center justify-center hover:ring-2 hover:ring-[#5147da]/40 transition shadow-xs"
            aria-label="User Account Menu"
            aria-expanded={isUserMenuOpen}
          >
            {candidateInitial}
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] shadow-xl py-2 z-50 animate-slide-up text-xs">
              <div className="px-4 py-2 border-b border-[#e8ecf4] dark:border-[#2e3c52]">
                <div className="font-bold text-[#16203b] dark:text-[#eff2ff] truncate">
                  {userEmail || 'Guest Scholar'}
                </div>
                <div className="text-[11px] text-[#8490a9] dark:text-[#99a9c2] mt-0.5">
                  {userEmail ? 'Verified Account' : 'Guest Mode'}
                </div>
              </div>

              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onOpenProfile();
                  }}
                  className="w-full px-4 py-2 text-left text-[#16203b] dark:text-[#eff2ff] hover:bg-[#f2f4fa] dark:hover:bg-[#26344a] flex items-center gap-2 transition"
                >
                  <Award className="w-4 h-4 text-[#5147da]" />
                  <span>Target Exam Profile</span>
                </button>
              )}

              {userEmail ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    if (onLogout) onLogout();
                  }}
                  className="w-full px-4 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-2 transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onOpenAuth();
                  }}
                  className="w-full px-4 py-2 text-left text-[#5147da] dark:text-[#938afa] hover:bg-[#f0edff] dark:hover:bg-[#302e54] flex items-center gap-2 font-semibold transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In / Register</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
