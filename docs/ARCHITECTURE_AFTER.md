# Post-Modernization System Architecture (After Audit & Hardening)

## 1. System Overview & Invariant Guarantees
The MockTest portal is an all-India competitive examination test-taking engine built with React 18, TypeScript, Tailwind CSS, Vite, and Supabase. The portal features strict real-time exam simulation (CBT), question bank management, and performance analytics.

### Protected Boundary (Zero Mutation Guarantee)
The AI Question Generation Engine remains **100% frozen** with zero changes to prompt templates, LLM client configurations, generation models, parser code, or document OCR:
* `src/services/ai/aiService.ts` (SHA-256: `A9334D9A711896DD1E82397CEAF396F875D80F4F09B9C704EAE9E69B8D0B08A2`)
* `src/services/ai/examPrompts.ts` (SHA-256: `7994D1309250716226B06DE5EA43291D6DB0C29A4D05117A337DDF0921EFCF6F`)
* `src/types/ai.ts` (SHA-256: `F5EEA7A617B0396FCFC42C9E937285D488F9E0D7C67FC196682DA4BD68A96393`)
* `src/components/generator/ExamGeneratorModal.tsx` (SHA-256: `16B0453F05C3CCDC81DB34B03D6B2AAC8694948FFB604E3059E719EA53C313D4`)
* `src/services/ocr/documentParser.ts` (SHA-256: `D7E9573AA6A7DC9B234833516E03C130E847A199D93F7F7814586EDA4F90CDD1`)

---

## 2. Updated Architecture & Data Flow

```mermaid
graph TD
    User([Candidate / User]) -->|Interacts| Nav[Navbar / Auth / Profile]
    User -->|Launches Exam| StageEngine[Stage Exam Engine: stageExamService.ts]
    StageEngine -->|Configures Syllabus & Scheme| Portal[ExamPortal: Live CBT Engine]
    
    subgraph Active Exam Integrity
        Portal -->|Saves Active State & Absolute Deadline| AttemptStore[attemptStore: LocalStorage]
        Portal -->|Restores on Reload / Rehydration| AttemptStore
        Portal -.->|Download Paper without Solutions| PDFExport[pdfExport.ts: In-Exam Paper]
        Portal -->|Authoritative Auto-Submit on Deadline| Eval[Honest Evaluation Engine]
    end

    subgraph Post-Exam & Analytics
        Eval -->|Negative Marking & Cohort Benchmarking| Results[ResultsView.tsx]
        Results -->|Export Paper with Solutions| PDFExportSolutions[pdfExport.ts: Full Solutions]
        Results -->|Saves Result with User Isolation| HistoryStore[historyStore.ts]
    end

    subgraph Data Isolation & Tombstones
        HistoryStore -->|Namespaced Results & Tombstones| LocalUserStore[(LocalStorage User Isolated)]
        HistoryStore -->|Syncs Authenticated Results| Supabase[(Supabase Cloud Postgres)]
        QBank[questionBankStore.ts] -->|Namespaced Questions & Tombstones| LocalUserStore
        QBank -->|Syncs Authenticated Sets| Supabase
        QBank -->|Strict Set Boundary Filter| Webhook[SendViaApiModal.tsx / apiExportService.ts]
    end

    subgraph Hardened RLS Security
        Supabase -->|RLS: user_id = auth.uid() OR is_public=true| CloudTables[question_sets & test_results]
    end
```

---

## 3. Key Subsystem Upgrades

### A. Authoritative Exam Timer & Attempt Rehydration (`src/services/storage/attemptStore.ts`, `src/components/exam/ExamPortal.tsx`)
1. **Clock Source & Drift Immunity:**
   - Switched from accumulating 1-second ticks in React state to an absolute deadline timestamp (`deadlineAt = startTime + durationMs`).
   - Listen to `visibilitychange` events to recalibrate immediately when browser tabs are throttled or woken from sleep.
2. **Crash & Refresh Recovery:**
   - Real-time serialization of question states, answers, current question index, and time spent.
   - On page refresh or network blip, `ExamPortal` checks `getActiveAttempt(test.id, userId)`. If an unexpired attempt exists, it resumes seamlessly with exact answers and remaining time.
3. **Closure Safety & Idempotent Submission:**
   - Upgraded `handleFinalSubmit` to consume mutable React refs (`latestAnswersRef`, `selectedOptionRef`, `currentIndexRef`, `isSubmittingRef`).
   - Stale closures cannot submit empty sheets on timer expiry.
   - The selected radio choice on the active question is flushed into final evaluation even if "Save & Next" was not clicked before time expired.
   - Guarded by `isSubmittingRef.current = true` preventing duplicate evaluation or storage triggers.

### B. Exam Security & PDF Export Guard (`src/utils/pdfExport.ts`)
1. **Pre-Submit Sanitization:**
   - `downloadMockPaperPDF(test, { includeSolutions: false })` explicitly suppresses the entire solution section (`PART II: OFFICIAL ANSWER KEY & DETAILED SOLUTIONS`), the quick answer key table, and all explanation blocks.
   - An explanatory candidate banner indicates: *"Official Answer Key and Step-by-Step Explanations will be unlocked after submitting your examination attempt."*
2. **Post-Submit Full Review:**
   - Once submitted, candidate can download the full offline paper with comprehensive step-by-step solutions from `ResultsView.tsx`.

### C. True Negative Marking & Honest Cohort Benchmarking (`src/components/exam/ExamPortal.tsx`, `src/components/results/ResultsView.tsx`)
1. **Authentic Negative Scores:**
   - Removed `Math.max(0, ...)` clamp in `ExamPortal.tsx`. Total score faithfully represents negative results per Indian competitive exam guidelines (e.g. -1.97).
2. **Scaled vs Official Cutoffs:**
   - When taking a partial or short practice mock (e.g. 10 questions vs full 100 questions), the cutoff benchmark scales proportionally (`(officialCutoff / fullMax) * mockMax`) while retaining the official full benchmark for context.
3. **Performance Cohort vs Fabricated Percentiles:**
   - Replaced pseudo-random percentile estimation (`88 + (score/max)*10`) with honest Performance Cohort benchmarking (Top 5% Aspirant Pace, Competitive Cutoff Zone, Focus & Revision Required) based on actual accuracy and score gap.

### D. Multi-Tenant Storage Isolation & Tombstones (`src/services/storage/historyStore.ts`, `src/services/storage/questionBankStore.ts`)
1. **User Namespacing:**
   - LocalStorage keys use `mocktest_user_results_<userId>` and `mocktest_user_questions_<userId>`. Guest mode is isolated to `guest`.
2. **Deletion Tombstones:**
   - Prevents the classic synchronization bug where deleting a record locally causes it to resurrect from cloud sync.
   - Deleted IDs are recorded in `mocktest_deleted_results_<userId>` and `mocktest_deleted_sets_<userId>` and excluded during pull.

### E. Database Row Level Security (RLS) Hardening (`supabase/migrations/20261127_harden_rls_policies.sql`, `supabase/schema.sql`)
1. **Zero-Trust Access Control:**
   - Replaced permissive wildcard policy (`TO anon, authenticated USING (true)`) with strict tenant checks:
     - `SELECT`: Only where `auth.uid() = user_id OR is_public = true`.
     - `INSERT`: Only where `auth.uid() = user_id`.
     - `UPDATE`: Only where `auth.uid() = user_id`.
     - `DELETE`: Only where `auth.uid() = user_id`.
2. **Public Sharing Model:**
   - Added `is_public BOOLEAN DEFAULT false` and `share_token TEXT UNIQUE` to `question_sets` for safe, intentional sharing.

### F. Webhook Boundary Protection (`src/services/api/apiExportService.ts`, `src/components/questionBank/SendViaApiModal.tsx`)
1. **Data Leak Guard:**
   - Eliminated fallback logic (`filteredQuestions.length === 0 ? questions.slice(0, 10) : ...`) that leaked questions from unrelated tests.
   - Strict validation: If 0 questions match the selected set, the webhook export is rejected with an explanatory error, and the UI button is disabled.

### G. Responsive Mobile & Accessibility Modernization (`src/index.css`, `docs/UI_DESIGN_NOTES.md`)
1. **Touch Targets:**
   - All interactive controls enforce 44px minimum touch targets on touch screens.
2. **Reduced Motion & Readability:**
   - `@media (prefers-reduced-motion: reduce)` dampens heavy animations.
   - KaTeX formulas wrap safely with horizontal scroll protection preventing mobile layout breaks.
3. **Print Layout:**
   - CSS `@media print` rules enforce page breaks between question paper sections and solution keys.
