# Audit Revalidation Matrix

**Working Repository:** `https://github.com/sakirhossn/MockTest`  
**Date:** 2026-11-27  
**Auditor:** Principal Full-Stack & Systems Engineer (Ponytail & GSD)

---

## Summary of Revalidated Findings

| ID | Category | Severity | Finding Description | Code Location | Status |
|---|---|---|---|---|---|
| **ISSUE-01** | Exam Correctness | **CRITICAL** | Stale React closure in countdown timer: `handleFinalSubmit` references stale `userAnswers` (`{}`) at start, evaluating empty sheet on auto-submit. | `src/components/exam/ExamPortal.tsx:76-89` | **CONFIRMED / REPRODUCED** |
| **ISSUE-02** | Exam Timing | **CRITICAL** | Timer uses accumulated interval ticks instead of absolute deadline timestamp (`deadlineAt`), causing drift on background tabs and resetting duration on refresh. | `src/components/exam/ExamPortal.tsx:46, 76-89` | **CONFIRMED** |
| **ISSUE-03** | Exam Correctness | **HIGH** | Final submission is non-idempotent; rapid clicks or timer + manual submit races can duplicate or corrupt results. | `src/components/exam/ExamPortal.tsx:227-348` | **CONFIRMED** |
| **ISSUE-04** | Exam Correctness | **HIGH** | Active selected option dropped if "Save & Next" not clicked before submission or time expiry. | `src/components/exam/ExamPortal.tsx:144, 254-298` | **CONFIRMED** |
| **ISSUE-05** | Exam Integrity | **CRITICAL** | Pre-submit answer key & solutions disclosure via "Download Paper (PDF)" button in the active exam navigation bar. | `src/components/exam/ExamPortal.tsx:487-493`, `src/utils/pdfExport.ts:68-105` | **CONFIRMED** |
| **ISSUE-06** | Scoring Rules | **MEDIUM** | Arbitrary zero-clamping (`Math.max(0, rawTotalScore)`) masks real negative scores in competitive exams. | `src/components/exam/ExamPortal.tsx:310` | **CONFIRMED** |
| **ISSUE-07** | Cut-off & Analytics | **MEDIUM** | Cut-off scaling vs display mismatch (scaled cutoff used for qualification, but full raw cutoff displayed); fabricated "Estimated Percentile" heuristic. | `src/components/exam/ExamPortal.tsx:316-320`, `src/components/results/ResultsView.tsx:111-115, 212-214` | **CONFIRMED** |
| **ISSUE-08** | Stage Engine | **HIGH** | Stage selection (e.g. CBT-1 vs CBT-2 in ExamPatternView) ignored when launching tests; defaults to standard preloaded CBT-1. | `src/App.tsx:132-137` | **CONFIRMED** |
| **ISSUE-09** | Attempt Recovery | **HIGH** | In-progress attempt state not persisted; page refresh or tab closure destroys answers and resets timer. | `src/components/exam/ExamPortal.tsx:39-74` | **CONFIRMED** |
| **ISSUE-10** | Cloud Security | **CRITICAL** | Permissive Supabase RLS policy `TO anon, authenticated USING (true)` in `schema.sql` allows any anonymous client to read all private question sets. | `supabase/schema.sql:111-118` | **CONFIRMED** |
| **ISSUE-11** | Auth & Isolation | **HIGH** | `localStorage` keys un-namespaced; guest/demo data auto-merges into newly logged-in Supabase account without isolation or user consent. | `src/services/storage/historyStore.ts:88-114`, `src/services/storage/questionBankStore.ts:340-377` | **CONFIRMED** |
| **ISSUE-12** | Auth Fidelity | **MEDIUM** | Simulated email login in demo mode looks identical to authenticated Supabase cloud session. | `src/components/auth/AuthModal.tsx:33-40` | **CONFIRMED** |
| **ISSUE-13** | Sync Semantics | **MEDIUM** | Local deletion overwritten on next sync: deleted results and sets re-download from cloud. | `src/services/storage/historyStore.ts:139-148, 214-225` | **CONFIRMED** |
| **ISSUE-14** | Webhook Security | **MEDIUM** | Webhook export falls back to sending unrelated questions (`questions.slice(0, count)`) if 0 questions match the selected set ID. | `src/components/questionBank/SendViaApiModal.tsx:60` | **CONFIRMED** |
| **ISSUE-15** | Accessibility & UX | **MEDIUM** | Missing print styling, potential KaTeX horizontal overflows on mobile, missing explicit touch targets. | `src/components/exam/ExamPortal.tsx`, `src/index.css` | **CONFIRMED** |

---

## Detailed Evidence & Fix Specification

### ISSUE-01 & ISSUE-02: Auto-Submission Closure & Timer Drift
- **Evidence**: `ExamPortal.tsx` lines 76-89 sets up `setInterval(..., 1000)` on mount (`[]`). `handleFinalSubmit` is defined in component scope and references `userAnswers` from render 1. When `prev <= 1`, it calls `handleFinalSubmit()`, which evaluates `userAnswers` as empty. Furthermore, timer ticks decrement `secondsRemaining` by 1 every 1000ms; background tab throttling in Chrome/Edge slows down `setInterval`, allowing unfair extra exam time.
- **Fix**:
  1. Base countdown strictly on `deadlineAt = startTime + durationMs`. Use `Math.max(0, Math.round((deadlineAt - Date.now()) / 1000))` on every tick and on visibility change (`document.addEventListener('visibilitychange')`).
  2. Maintain a `latestAnswersRef` updated synchronously whenever answers or options change.
  3. Ensure `handleFinalSubmit` reads from `latestAnswersRef.current` and flushes the currently selected active option.
- **Regression Test**: Vitest fake timer test verifying that after advancing time to deadline, all selected answers are accurately scored.

### ISSUE-03 & ISSUE-04: Idempotent Submission & Flush Unsaved Answer
- **Evidence**: Multiple clicks on "Yes, Submit Final Exam" trigger multiple `onFinishTest` invocations. Also, if a user clicks Option B on Question 5 and time runs out (or clicks Submit Exam), `userAnswers[Q5]` has not received Option B because `handleSaveAndNext` was not clicked.
- **Fix**:
  1. Guard submission with `isSubmittingRef.current = true`. Freeze inputs upon submission.
  2. In `handleFinalSubmit`, inspect `selectedOption` for the active question; if non-null, commit it into the evaluation answer map before calculating marks.
- **Regression Test**: Unit test verifying rapid duplicate submission calls produce exactly 1 result, and current active choice is included.

### ISSUE-05: Pre-Submit Answer Key Leak
- **Evidence**: `ExamPortal.tsx:487` renders `<button onClick={() => downloadMockPaperPDF(test)}>Download Paper (PDF)</button>`. `downloadMockPaperPDF` renders the full answer key table (`answerKeyRows`) and detailed solutions (`solutionsHtml`). Any candidate can click this during an active test to view all correct answers.
- **Fix**:
  1. During an active attempt in `ExamPortal`, replace full paper download with a question-only paper export (`downloadMockPaperPDF(test, { questionsOnly: true })`) that strictly strips the answer key and solutions.
  2. Full solution paper export is exclusively permitted in `ResultsView` or after exam submission.
- **Regression Test**: Verify generated HTML in exam mode contains no `.solution-block`, `.key-table`, or `correctAnswer`.

### ISSUE-06 & ISSUE-07: Real Negative Marks, Cutoff Scaling & Honest Analytics
- **Evidence**: `Math.max(0, rawTotalScore)` prevents negative scores. `estimatedPercentile` uses `Math.round(result.percentage * 1.15 + (accuracy > 80 ? 8 : 0))`.
- **Fix**:
  1. Allow legitimate negative scores matching actual exam rules.
  2. Clearly display:
     - Scaled Qualifying Cutoff benchmark (scaled to mock length).
     - Full Official Exam Cutoff (e.g. 73.5/100).
     - Illustrative Benchmark caveat tag.
  3. Replace the fabricated "Estimated Percentile" pill with honest metrics: "Estimated Accuracy Cohort" or hide percentile unless a verified cohort distribution exists.

### ISSUE-08: Exam Stage Fidelity (CBT-1 vs CBT-2)
- **Evidence**: `handleSelectStageForTest(exam, stage)` in `App.tsx` calls `getOrGenerateMockTest(exam.slug)`. The `stage` parameter is discarded.
- **Fix**:
  1. Support dynamic stage-driven test generation: pass `stage` to generate a test adhering to `stage.totalQuestions`, `stage.durationMinutes`, `stage.marksPerCorrect`, `stage.negativeMarkPerWrong`, and `stage.subjects`.
- **Regression Test**: Test verifying selecting CBT-2 produces a test with CBT-2 questions, marks, and duration.

### ISSUE-09: Attempt Resume & Local Persistence
- **Evidence**: No attempt persistence in `localStorage`. Reloading restarts the test.
- **Fix**:
  1. Persist `mocktest_active_attempt_<userId>` with `attemptId`, `test`, `deadlineAt`, `userAnswers`, `currentIndex`, `questionTimes`.
  2. On portal mount, rehydrate attempt if deadline has not expired; if expired, prompt user to review auto-evaluated results.

### ISSUE-10 & ISSUE-11: Supabase RLS & Local Storage Isolation
- **Evidence**: `schema.sql` policy `Allow external API clients to read question sets` allows anon read access to `public.question_sets`. Also, `historyStore.ts` and `questionBankStore.ts` store data under global keys without user ID namespacing.
- **Fix**:
  1. Create a secure migration `supabase/migrations/20261127_harden_rls_policies.sql` dropping permissive anon access and enforcing `user_id = auth.uid()` for all private tables. Provide explicit opt-in sharing policies (`is_public = true`).
  2. Namespace all local storage keys by user identity: `mocktest_${userId}_results`, `mocktest_${userId}_bank_questions`, `mocktest_guest_*`.
  3. Prevent automatic uploading of guest data into an authenticated account unless explicit user confirmation is given.

### ISSUE-14: Webhook Export Zero Matching Questions
- **Evidence**: `SendViaApiModal.tsx:60` falls back to `questions.slice(0, questionSet.questionCount)` when `filteredQuestions.length === 0`.
- **Fix**:
  1. If `filteredQuestions.length === 0`, disable submit button and display a clear error: "No questions found matching this question set. Export aborted to prevent data contamination."
