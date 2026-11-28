# 🎯 MockMaster AI — Smart Mock Test Portal for Competitive Exams

[![Live Demo](https://img.shields.io/badge/Live%20Demo-sakirhossn.github.io%2FMockTest-4f46e5?style=for-the-badge&logo=github)](https://sakirhossn.github.io/MockTest/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![React](https://img.shields.io/badge/React-18.3-61dafb?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646cff?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Vitest](https://img.shields.io/badge/Tests-21%20Passed-22c55e?style=for-the-badge&logo=vitest)](https://vitest.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38bdf8?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Hardened%20RLS-3ecf8e?style=for-the-badge&logo=supabase)](https://supabase.com/)

A modern, mobile-responsive, SPA-style AI Mock Test Web Application designed for Indian competitive exams — **RRB NTPC, SSC CGL/CHSL, IBPS PO/Clerk, and WBPSC (Clerkship & WBCS)**. Built for 100% free serverless hosting on **GitHub Pages**, **Vercel**, or **Netlify**.

👉 **Live Web App:** [https://sakirhossn.github.io/MockTest/](https://sakirhossn.github.io/MockTest/)

---

## 🌟 Key Features & Architectural Highlights

### 1. 📝 Authentic Exam Simulator (TCS iON / NTA Pattern)
- **Authoritative Countdown Clock & Anti-Drift Engine**: Uses absolute deadline timestamps (`deadlineAt = startTime + durationMs`) combined with `document.visibilitychange` event listeners to completely prevent timer drift caused by mobile/background tab throttling.
- **Closure-Safe Auto-Submit**: Submits accurately on timeout or candidate click using mutable refs, guaranteeing that current answers are never wiped by React closure stale states.
- **Unsaved Selection Flush**: Any option actively selected on the current question is automatically committed into the evaluation payload upon submission or timeout even if "Save & Next" was not clicked.
- **Submission Idempotency**: Atomic submission mutex ensures rapid multi-clicks or timer-submission races trigger exactly one submission.
- **Crash & Reload Rehydration**: Mid-exam candidate progress (answers, visited questions, elapsed question times, active index) is persistently journaled in `attemptStore`. Refreshing or accidental browser closing restores the exam immediately with an informational status banner.
- **Official Question Palette**: Full status tracking (`Answered`, `Not Answered`, `Marked for Review`, `Answered & Marked`, `Not Visited`).
- **Section Switching**: Seamlessly toggle between Quantitative Aptitude, Reasoning Ability, General Awareness, and English.

### 2. 🛡️ Exam Integrity & PDF Paper Security
- **Strict Pre-Submit Answer Concealment**: Question papers downloaded during active exams strictly suppress answer keys and explanations (`PART II: OFFICIAL ANSWER KEY & DETAILED SOLUTIONS` is withheld until final submission).
- **Comprehensive Post-Exam Solutions**: Once submitted, full question papers with step-by-step detailed explanations, KaTeX formulas, and answer keys are available for offline revision and printing.

### 3. 📊 Accurate Scoring & Honest Cohort Analytics
- **Authentic Indian Exam Scoring**: Supports true negative total marks per official exam rules (e.g. -1.97) without artificial zero-clamping.
  - **RRB NTPC**: $+1$ mark, $-0.33$ negative marking.
  - **SSC CGL**: $+2$ marks, $-0.50$ negative marking.
  - **IBPS PO**: $+1$ mark, $-0.25$ negative marking.
  - **WBPSC**: $+1$ mark, $-0.25$ negative marking.
- **Honest Performance Cohort Diagnostics**: Replaces fabricated random percentile formulas with authentic cohort benchmarking (Top 5% Aspirant Pace, Competitive Cutoff Zone, Needs Revision) calculated against real accuracy and score gap.
- **Scaled vs Official Cutoffs**: Automatically calculates proportional cutoffs for short practice papers (e.g., 10 questions vs 100 questions) while retaining the full official benchmark for contextual reference.

### 4. 📚 Stage Syllabus Engine
- **Stage-Specific Paper Generation**: Explicit engine support for multi-stage exams via `stageExamService` (e.g. RRB NTPC CBT-1 vs CBT-2, SSC CGL Tier-1 vs Tier-2) with correct subject distribution, time limits, and negative marking ratios.

### 5. 🔒 Multi-Tenant Storage & Hardened Row-Level Security
- **Isolated User Namespaces**: Local storage keys are namespaced by authenticated user ID (`mocktest_user_results_<userId>`, `mocktest_user_questions_<userId>`), with separate guest sandboxing.
- **Deletion Tombstones**: Locally deleted tests and question sets are tracked with tombstones (`mocktest_deleted_results_<userId>`), preventing deleted records from resurrecting during cloud sync.
- **Hardened Supabase RLS**: Zero-trust PostgreSQL Row Level Security enforcing `auth.uid() = user_id` across all operations, with explicit `is_public = true` opt-in for shared sets.
- **Webhook Boundary Protection**: Strict set filtering in `SendViaApiModal` eliminates accidental question leaks from other tests.

### 6. 📱 Premium Modern EdTech SaaS UI & Mobile Ergonomics
- **Visual Design System**: Modern, clean EdTech SaaS aesthetic featuring Indigo (`#4F46E5`) as primary brand color, crisp Navy (`#111827`) typography, Mint (`#10B981`) success states, and an off-white (`#F8FAFC`) page background with fully functional dark mode.
- **Reusable Component Architecture**: Robust, accessible UI system with `Button`, `Card`, `Badge`, and `Modal` components supporting unified design tokens and responsive states.
- **44px Minimum Touch Targets**: Mobile option cards, action buttons, and palette selectors strictly adhere to WCAG 2.2 touch target accessibility standards.
- **KaTeX Formula Protection**: Responsive horizontal scroll containers prevent wide math equations and chemistry formulas from breaking mobile viewports.
- **Reduced Motion & Print CSS**: Automatic support for `@media (prefers-reduced-motion: reduce)` and `@media print` clean page breaks.

### 7. 🤖 Protected AI Question Generation Engine
- **Mode 1: Auto AI Exam Generator**: Generates custom test papers tailored to exam category, subject/topic, difficulty, and custom syllabus prompts.
- **Mode 2: PDF / Image OCR Extraction**: Upload previous year question papers or coaching notes (PDF, JPG, PNG) with client-side parsing via `pdfjs-dist`.
- **Protected Pipeline**: The AI generation engine (`aiService.ts`, `examPrompts.ts`, `ai.ts`, `ExamGeneratorModal.tsx`, `documentParser.ts`) is frozen and cryptographically locked with automated SHA-256 hash assertions.

---

## 🛠️ Tech Stack

| Domain | Tools & Libraries |
|---|---|
| **Frontend Framework** | [React 18.3](https://react.dev/), [TypeScript 5.7](https://www.typescriptlang.org/), [Vite 6](https://vitejs.dev/) |
| **Testing** | [Vitest 5](https://vitest.dev/), [JSDOM 31](https://github.com/jsdom/jsdom) |
| **Styling & UI** | [Tailwind CSS 3.4](https://tailwindcss.com/), [Lucide React Icons](https://lucide.dev/), Canvas Confetti |
| **Math & Formulas** | [KaTeX](https://katex.org/) (Fast LaTeX rendering for formulas and algebraic equations) |
| **Charts & Graphs** | [Recharts](https://recharts.org/) (Responsive sectional performance and score trends) |
| **PDF Processing** | [pdfjs-dist](https://mozilla.github.io/pdf.js/) (Client-side in-browser PDF extraction) |
| **Backend & Auth** | [Supabase](https://supabase.com/) (Auth, PostgreSQL DB, Hardened Row Level Security) |
| **AI Models** | Google Gemini (`models/gemini-3.6-flash`), OpenAI (`gpt-4o`), Claude (`claude-3-5-sonnet`) |

---

## 🚀 Quick Start (Running Locally)

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18 or higher)
- npm, yarn, or pnpm

### 1. Clone & Install
```bash
git clone https://github.com/sakirhossn/MockTest.git
cd MockTest
npm install
```

### 2. Run Local Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Run Automated Tests
```bash
npm test
```
Executes all 21 unit and integration test suites covering exam scoring, timer integrity, attempt rehydration, PDF security, storage isolation, and cryptographic AI freeze validation.

### 4. Build for Production
```bash
npm run build
```
Typechecks and compiles production-ready bundles to the `dist/` directory.

---

## 🗄️ Supabase Database Security & Migration

To configure Supabase cloud synchronization with hardened multi-tenant security:

1. Open your [Supabase Dashboard](https://app.supabase.com) and navigate to **SQL Editor**.
2. Run the idempotent security migration:
   ```bash
   supabase/migrations/20261127_harden_rls_policies.sql
   ```
3. This migration:
   - Drops all legacy permissive wildcard policies.
   - Enforces `auth.uid() = user_id` for all `SELECT`, `INSERT`, `UPDATE`, and `DELETE` queries on `test_results` and `question_sets`.
   - Adds `is_public` and `share_token` columns for safe, voluntary sharing.
   - Executes built-in verification assertions.

---

## 📁 Architectural & Audit Documentation

For comprehensive engineering details, refer to the documentation in `docs/`:
- **[docs/AI_GENERATION_FREEZE.md](docs/AI_GENERATION_FREEZE.md)**: Protected AI engine invariants and cryptographic SHA-256 ledger.
- **[docs/AUDIT_REVALIDATION.md](docs/AUDIT_REVALIDATION.md)**: Detailed verification of all 15 audit findings matched to code paths.
- **[docs/ARCHITECTURE_BEFORE.md](docs/ARCHITECTURE_BEFORE.md)**: Pre-audit baseline architecture.
- **[docs/ARCHITECTURE_AFTER.md](docs/ARCHITECTURE_AFTER.md)**: Modernized post-audit system design, attempt persistence, and data flow.
- **[docs/UI_DESIGN_NOTES.md](docs/UI_DESIGN_NOTES.md)**: Design system, touch targets, accessibility, and responsiveness notes.
- **[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)**: Pre-deployment verification gates, manual SQL migration instructions, and rollback plan.

---

## 🔒 Security & Privacy

- **BYOK (Bring Your Own Key)**: All AI API keys (Google Gemini, OpenAI, Claude) are stored locally in your browser's `localStorage` and never transmitted to any third-party server.
- **Zero Question Leaks**: In-exam PDF exports conceal answer keys, and webhook endpoints reject empty or cross-set payloads.
- **Restricted Keys**: You can lock down your Gemini API key in Google Cloud Console with HTTP Referrer restriction (`https://sakirhossn.github.io/*`) and API restriction (`Generative Language API`).

---

## 📄 License

This project is licensed under the [MIT License](LICENSE). Built for competitive exam aspirants across India.
