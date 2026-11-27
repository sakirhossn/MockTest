# Architecture Before Audit Fixes

**Working Repository:** `https://github.com/sakirhossn/MockTest`  
**Date:** 2026-11-27  
**Architecture Classification:** Client-side React 18 Single-Page Application (SPA) with optional Supabase Backend-as-a-Service (BaaS) and BYOK AI Direct Dispatch.

---

## 1. System Component Diagram

```mermaid
flowchart TD
  subgraph Client_Browser ["Client Browser SPA (React 18 + Vite + Tailwind)"]
    App["App.tsx\n(View Router, Theme, Global State)"]
    Navbar["Navbar.tsx\n(Exam Selector, Auth Pill, View Tabs)"]
    Dashboard["Dashboard.tsx\n(Hero, Preloaded Tests, Stats)"]
    ExamPortal["ExamPortal.tsx\n(Timer, Question Palette, Radio Options)"]
    ResultsView["ResultsView.tsx\n(Scorecard, Cutoff, Recharts, Solutions)"]
    HistoryView["HistoryView.tsx\n(Past Results, Delete, Filter)"]
    ExamPatternView["ExamPatternView.tsx\n(Syllabus Rules, Stages CBT 1/2)"]
    QBankView["QuestionBankView.tsx\n(Question Sets, Questions, API Export)"]
    PYQView["PYQView.tsx\n(Previous Year Papers)"]
    GeneratorModal["ExamGeneratorModal.tsx\n(AI Exam & OCR Document Upload)"]
    SettingsModal["SettingsModal.tsx\n(BYOK API Keys & Supabase URL)"]
    AuthModal["AuthModal.tsx\n(Email Login, Demo Simulation, Google)"]
  end

  subgraph Local_Storage ["Local Storage (Single Un-namespaced Keys)"]
    LS_Results[("mocktest_user_results")]
    LS_Bank[("mocktest_bank_questions")]
    LS_Sets[("mocktest_question_sets")]
    LS_Settings[("mocktest_ai_settings\nmocktest_gemini_key\nmocktest_openai_key")]
    LS_Supabase[("mocktest_supabase_url\nmocktest_supabase_anon_key")]
  end

  subgraph AI_Providers ["External Direct AI APIs (BYOK via Client Fetch)"]
    Gemini["Google Generative Language API\n(gemini-3.6-flash, 4 retries)"]
    OpenAI["OpenAI API (gpt-4o)"]
    Claude["Anthropic Claude API\n(claude-3-5-sonnet)"]
  end

  subgraph BaaS_Cloud ["Optional Supabase Cloud Project"]
    SupaAuth["Supabase Auth (JWT)"]
    SupaDB["PostgreSQL Database\n- test_results\n- question_sets\n- user_bank_questions"]
  end

  App --> Navbar
  App --> Dashboard
  App --> ExamPortal
  App --> ResultsView
  App --> HistoryView
  App --> ExamPatternView
  App --> QBankView
  App --> PYQView
  App --> GeneratorModal
  App --> SettingsModal
  App --> AuthModal

  ExamPortal --> LS_Results
  HistoryView --> LS_Results
  QBankView --> LS_Bank
  QBankView --> LS_Sets
  SettingsModal --> LS_Settings
  SettingsModal --> LS_Supabase

  GeneratorModal --> Gemini
  GeneratorModal --> OpenAI
  GeneratorModal --> Claude
  ResultsView --> Gemini

  HistoryView -.-> SupaDB
  QBankView -.-> SupaDB
  AuthModal -.-> SupaAuth
```

---

## 2. Data Flow & State Lifecycle

### 2.1 Exam Execution Flow
1. **Selection**: User clicks "Start Test" on Dashboard or ExamPatternView.
2. **Mount**: `ExamPortal` mounts. `userAnswers` initializes with `not_visited` / `not_answered`.
3. **Timer**: `setInterval` ticks every second, decrementing `secondsRemaining` state.
4. **Navigation**: Moving between questions tracks time on the previous question and loads the selected option from local component state.
5. **Submission**:
   - `handleFinalSubmit` calculates total marks, penalty, section accuracy.
   - Saves to `localStorage['mocktest_user_results']`.
   - Triggers async upsert to Supabase `test_results` if a user session exists.
   - Navigates to `ResultsView`.

### 2.2 Known Architectural Weaknesses Identified
1. **Timing & Stale Closure**: Timer countdown does not rely on an authoritative deadline timestamp; background tabs or refreshes disrupt time tracking. The timer callback closes over initial empty state.
2. **Answer Leakage**: Full solutions and answer keys are packaged into the PDF export generated during an ongoing test.
3. **Data Isolation Gap**: Local storage stores all records under global keys regardless of whether the user is in Demo Mode, a Guest, or signed in as User A or User B.
4. **Cloud Security Policy**: `supabase/schema.sql` contains an unrestricted policy granting anon access to all users' question sets.
5. **Stage Disconnect**: Stages (e.g. CBT-1 vs CBT-2) defined in `examPresets.ts` are not bound to test creation; clicking "Start Test" on CBT-2 ignores stage-specific syllabi and timing.
