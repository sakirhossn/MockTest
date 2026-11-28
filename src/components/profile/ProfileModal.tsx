import React, { useState, useEffect } from 'react';
import { Award, CheckCircle2, Save, X, Globe, Phone, User as UserIcon } from 'lucide-react';
import { EXAM_PRESETS } from '../../data/examPresets';
import { getSupabaseClient } from '../../services/supabase/supabaseClient';

export interface CandidateProfile {
  fullName: string;
  phone: string;
  preferredLanguage: 'en' | 'hi' | 'bn';
  targetExams: string[];
}

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string | null;
}

const STORAGE_KEY = 'mocktest_candidate_profile';

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  userEmail,
}) => {
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'hi' | 'bn'>('en');
  const [targetExams, setTargetExams] = useState<string[]>(['rrb_ntpc']);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.fullName) setFullName(parsed.fullName);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.preferredLanguage) setPreferredLanguage(parsed.preferredLanguage);
        if (Array.isArray(parsed.targetExams)) setTargetExams(parsed.targetExams);
      } catch {}
    } else if (userEmail) {
      const name = userEmail.split('@')[0];
      setFullName(name.charAt(0).toUpperCase() + name.slice(1));
    }
  }, [userEmail, isOpen]);

  if (!isOpen) return null;

  const toggleTargetExam = (slug: string) => {
    if (targetExams.includes(slug)) {
      setTargetExams(targetExams.filter((s) => s !== slug));
    } else {
      setTargetExams([...targetExams, slug]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const profileData: CandidateProfile = {
      fullName,
      phone,
      preferredLanguage,
      targetExams,
    };

    // 1. Save locally
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profileData));

    // 2. Sync to Supabase without touching role (strictly safe)
    const supabase = getSupabaseClient();
    if (supabase && userEmail) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('profiles').upsert({
            id: user.id,
            full_name: fullName,
            phone,
            preferred_language: preferredLanguage,
            target_exams: targetExams,
            updated_at: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn('Could not sync profile to cloud database:', err);
      }
    }

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1b2536] border border-[#e8ecf4] dark:border-[#2e3c52] rounded-[16px] max-w-xl w-full p-6 sm:p-7 space-y-5 shadow-2xl animate-fade-in text-[#16203b] dark:text-[#eff2ff]">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#f0edff] dark:bg-[#302e54] text-[#5147da] dark:text-[#938afa]">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">
                Candidate Profile &amp; Exam Goals
              </h2>
              <p className="text-[11px] text-[#8490a9] dark:text-[#99a9c2]">
                Configure target exams and learning preferences.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {savedSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Profile goals updated successfully!</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-[#8490a9] dark:text-[#99a9c2] mb-1">
                Full Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Candidate Name"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#f2f4fa] dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5147da]"
                />
                <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#8490a9] dark:text-[#99a9c2] mb-1">
                Phone Number (Optional)
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#f2f4fa] dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5147da]"
                />
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#8490a9] dark:text-[#99a9c2] mb-1">
              Preferred Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as any)}
              className="w-full p-2 rounded-lg bg-[#f2f4fa] dark:bg-[#26344a] border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5147da]"
            >
              <option value="en">English</option>
              <option value="hi">Hindi (हिंदी)</option>
              <option value="bn">Bengali (বাংলা)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#8490a9] dark:text-[#99a9c2] mb-1.5">
              Select Target Examinations ({targetExams.length} selected)
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1">
              {EXAM_PRESETS.map((ep) => {
                const isSelected = targetExams.includes(ep.slug);
                return (
                  <div
                    key={ep.slug}
                    onClick={() => toggleTargetExam(ep.slug)}
                    className={`p-2.5 rounded-lg border text-xs font-bold cursor-pointer transition flex items-center justify-between ${
                      isSelected
                        ? 'border-[#5147da] bg-[#f0edff] dark:bg-[#302e54] text-[#5147da] dark:text-[#938afa]'
                        : 'border-[#e8ecf4] dark:border-[#2e3c52] bg-white dark:bg-[#1b2536] text-[#8490a9] hover:border-slate-300'
                    }`}
                  >
                    <span className="truncate">{ep.name}</span>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleTargetExam(ep.slug)}
                      className="accent-[#5147da] w-3.5 h-3.5"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#e8ecf4] dark:border-[#2e3c52]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#e8ecf4] dark:border-[#2e3c52] text-xs font-bold text-[#8490a9] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#5147da] text-white text-xs font-bold hover:bg-[#4338ca] transition flex items-center gap-1.5 shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Goals</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
