import React, { useState, useEffect } from 'react';
import { Key, Database, Sparkles, Check, Trash2, ExternalLink, ShieldCheck, AlertCircle } from 'lucide-react';
import {
  getStoredAISettings,
  saveStoredAISettings,
} from '../../services/ai/aiService';
import {
  getSupabaseCredentials,
  saveSupabaseCredentials,
} from '../../services/supabase/supabaseClient';
import { clearTestHistory } from '../../services/storage/historyStore';
import { AISettings, AIProvider } from '../../types/ai';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataReset?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onDataReset }) => {
  const [activeTab, setActiveTab] = useState<'ai' | 'supabase' | 'storage'>('ai');
  const [aiSettings, setAiSettings] = useState<AISettings>(getStoredAISettings());
  const [supabaseCreds, setSupabaseCreds] = useState(getSupabaseCredentials());
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAiSettings(getStoredAISettings());
      setSupabaseCreds(getSupabaseCredentials());
      setSavedSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    saveStoredAISettings(aiSettings);
    saveSupabaseCredentials(supabaseCreds.url, supabaseCreds.anonKey);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 900);
  };

  const handleResetHistory = () => {
    if (window.confirm('Are you sure you want to clear your local test history and speed analytics?')) {
      clearTestHistory();
      if (onDataReset) onDataReset();
      alert('Local test history has been reset.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="xl"
      title={
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <span>Portal &amp; Security Settings</span>
          </div>
        </div>
      }
      description="Configure Bring-Your-Own-Key (BYOK) AI providers, Supabase database, and local cache."
    >
      <div className="space-y-5">
        {/* Tab Navigation */}
        <div className="flex border-b border-navy-200 dark:border-navy-800 gap-2 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'ai'
                ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800'
                : 'text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Keys (BYOK)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('supabase')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'supabase'
                ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800'
                : 'text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Supabase Cloud</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'storage'
                ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800'
                : 'text-navy-600 dark:text-navy-400 hover:bg-navy-50 dark:hover:bg-navy-800'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Data Management</span>
          </button>
        </div>

        {/* Tab 1: AI Provider Keys */}
        {activeTab === 'ai' && (
          <form onSubmit={handleSaveAll} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 text-xs text-navy-700 dark:text-navy-300 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Privacy-First BYOK:</strong> Your API keys are stored strictly inside your browser's private LocalStorage and are never transmitted to any proxy server.
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
                Primary AI Provider
              </label>
              <select
                value={aiSettings.provider}
                onChange={(e) =>
                  setAiSettings({ ...aiSettings, provider: e.target.value as AIProvider })
                }
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-semibold text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="gemini">Google Gemini (Recommended — Mandated Models)</option>
                <option value="openai">OpenAI (GPT-4o)</option>
                <option value="claude">Anthropic Claude (Claude 3.5 Sonnet)</option>
              </select>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-navy-700 dark:text-navy-300">
                    Google Gemini API Key
                  </label>
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
                  >
                    <span>Get Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  type="password"
                  value={aiSettings.geminiApiKey || ''}
                  onChange={(e) => setAiSettings({ ...aiSettings, geminiApiKey: e.target.value })}
                  placeholder="AIzaSy..."
                  className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-mono text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-navy-700 dark:text-navy-300">
                    OpenAI API Key (Optional)
                  </label>
                  <a
                    href="https://platform.openai.com/api-keys"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
                  >
                    <span>Get Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  type="password"
                  value={aiSettings.openaiApiKey || ''}
                  onChange={(e) => setAiSettings({ ...aiSettings, openaiApiKey: e.target.value })}
                  placeholder="sk-proj-..."
                  className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-mono text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-navy-700 dark:text-navy-300">
                    Anthropic Claude API Key (Optional)
                  </label>
                  <a
                    href="https://console.anthropic.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
                  >
                    <span>Get Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  type="password"
                  value={aiSettings.claudeApiKey || ''}
                  onChange={(e) => setAiSettings({ ...aiSettings, claudeApiKey: e.target.value })}
                  placeholder="sk-ant-..."
                  className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-mono text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-navy-100 dark:border-navy-800">
              <Button variant="outline" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" leftIcon={<Check className="w-4 h-4" />}>
                {savedSuccess ? 'Settings Saved ✓' : 'Save Changes'}
              </Button>
            </div>
          </form>
        )}

        {/* Tab 2: Supabase Credentials */}
        {activeTab === 'supabase' && (
          <form onSubmit={handleSaveAll} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 text-xs text-navy-700 dark:text-navy-300 flex items-start gap-2.5">
              <Database className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                Connect your Supabase PostgreSQL instance to enable cloud synchronization of mock test results and custom question sets across devices.
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
                Supabase Project URL
              </label>
              <input
                type="text"
                value={supabaseCreds.url}
                onChange={(e) => setSupabaseCreds({ ...supabaseCreds, url: e.target.value })}
                placeholder="https://xyzcompany.supabase.co"
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-700 dark:text-navy-300 mb-1">
                Supabase Anon / Public Key
              </label>
              <input
                type="password"
                value={supabaseCreds.anonKey}
                onChange={(e) => setSupabaseCreds({ ...supabaseCreds, anonKey: e.target.value })}
                placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                className="w-full px-3 py-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-navy-50/50 dark:bg-navy-800 text-xs font-mono text-navy-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-navy-100 dark:border-navy-800">
              <Button variant="outline" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" leftIcon={<Check className="w-4 h-4" />}>
                {savedSuccess ? 'Credentials Saved ✓' : 'Save Credentials'}
              </Button>
            </div>
          </form>
        )}

        {/* Tab 3: Local Storage & Data Management */}
        {activeTab === 'storage' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 space-y-3">
              <h4 className="text-xs font-bold text-rose-900 dark:text-rose-200">
                Reset Local Test History
              </h4>
              <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                Clears all local test attempt records and performance metrics from this browser. This does not affect cloud-synchronized tests in Supabase.
              </p>
              <Button variant="danger" size="sm" onClick={handleResetHistory} leftIcon={<Trash2 className="w-4 h-4" />}>
                Clear Local Test History
              </Button>
            </div>

            <div className="flex justify-end pt-4 border-t border-navy-100 dark:border-navy-800">
              <Button variant="outline" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
