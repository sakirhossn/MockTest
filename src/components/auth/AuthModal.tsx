import React, { useState } from 'react';
import { Mail, Lock, User, Sparkles, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { getSupabaseClient } from '../../services/supabase/supabaseClient';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (email: string) => void;
  canClose?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  canClose = true,
}) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const supabase = getSupabaseClient();
    if (!supabase) {
      // Local demo mode
      localStorage.setItem('mocktest_user_email', email);
      localStorage.setItem('mocktest_is_demo_mode', 'true');
      onLoginSuccess(email);
      setLoading(false);
      onClose();
      return;
    }

    try {
      if (isSignUp) {
        const siteUrl = window.location.origin + window.location.pathname;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: siteUrl,
          },
        });
        if (error) throw error;
        if (data.session && data.user) {
          localStorage.setItem('mocktest_user_email', data.user.email || email);
          localStorage.setItem('mocktest_is_demo_mode', 'false');
          onLoginSuccess(data.user.email || email);
          onClose();
        } else {
          setErrorMsg('Account created! Check your email to confirm, or sign in directly.');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        if (data.user) {
          localStorage.setItem('mocktest_user_email', data.user.email || email);
          localStorage.setItem('mocktest_is_demo_mode', 'false');
          onLoginSuccess(data.user.email || email);
          onClose();
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      alert('Google OAuth requires Supabase configuration in Settings.');
      return;
    }

    try {
      const siteUrl = window.location.origin + window.location.pathname;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: siteUrl },
      });
      if (error) throw error;
    } catch (err: any) {
      setErrorMsg(err.message || 'Google login failed.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={canClose ? onClose : () => {}}
      maxWidth="md"
      showCloseButton={canClose}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-xs">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span>{isSignUp ? 'Create Aspirant Account' : 'Sign in to MockMaster'}</span>
            {!canClose && (
              <span className="block text-[11px] text-amber-600 dark:text-amber-400 font-semibold mt-0.5">
                Authentication required to track your progress
              </span>
            )}
          </div>
        </div>
      }
      description="Access your mock test history, scorecards, and question bank across sessions."
    >
      <div className="space-y-4">
        {/* Transparent Account Storage Notice */}
        <div className="p-3 rounded-2xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 text-xs text-navy-700 dark:text-navy-300 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            {getSupabaseClient() ? (
              <span>
                <strong>Cloud Sync Mode Active:</strong> Your scores and question sets are stored in private Supabase tables protected by Row-Level Security.
              </span>
            ) : (
              <span>
                <strong>Local Profile Mode:</strong> No Supabase cloud URL is configured. Entering an email creates a local aspirant profile stored on this device.
              </span>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Google OAuth Button */}
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleGoogleLogin}
          className="w-full justify-center"
        >
          <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Continue with Google
        </Button>

        <div className="relative flex items-center justify-center my-3">
          <div className="border-t border-navy-200 dark:border-navy-800 w-full" />
          <span className="bg-white dark:bg-navy-900 px-3 text-[11px] font-semibold text-navy-400 uppercase tracking-wider relative">
            Or with email
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isSignUp && (
            <div>
              <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-navy-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  autoComplete="name"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-navy-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aspirant@example.com"
                autoComplete="username"
                spellCheck={false}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-navy-400 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={loading}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="w-full"
          >
            {isSignUp ? 'Create Aspirant Account' : 'Sign In to Portal'}
          </Button>
        </form>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg('');
            }}
            className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-semibold"
          >
            {isSignUp
              ? 'Already registered? Sign in instead'
              : "Don't have an account? Create one"}
          </button>
        </div>
      </div>
    </Modal>
  );
};
