# Phased Implementation Plan

**Goal:** Execute full audit correction, security hardening, exam correctness, and UX modernization while keeping the AI question-generation engine strictly frozen and unmodified.

---

## Phase Matrix & Wave Execution

```mermaid
flowchart LR
  P0["Phase 0: Baseline & Freeze"] --> P1["Phase 1: Exam Correctness"]
  P1 --> P2["Phase 2: Auth & Security"]
  P2 --> P3["Phase 3: Stage Fidelity"]
  P3 --> P4["Phase 4: Modern UI & UX"]
  P4 --> P5["Phase 5: Automated Testing"]
  P5 --> P6["Phase 6: Verification & Delivery"]
```

---

## Phase 0: Baseline & Freeze (COMPLETED)
- [x] Create dedicated git branch `fix/mocktest-exam-security-ui`.
- [x] Install dependencies with clean `npm ci` and verify baseline `npm run build`.
- [x] Document AI Generation Freeze with SHA-256 hashes (`docs/AI_GENERATION_FREEZE.md`).
- [x] Verify each audit finding against codebase (`docs/AUDIT_REVALIDATION.md`).
- [x] Document existing architecture (`docs/ARCHITECTURE_BEFORE.md`).
- [x] Document AI generator observations strictly as recommendations (`docs/AI_GENERATOR_SUGGESTIONS_ONLY.md`).

---

## Phase 1: Exam Correctness & Attempt Integrity (CRITICAL)
- **Task 1.1: Timer & Deadline Redesign**:
  - Replace accumulated interval decrement with persisted absolute deadline (`deadlineAt`).
  - Calculate `secondsRemaining` dynamically from `deadlineAt - Date.now()`.
  - Handle background-tab throttling via `visibilitychange` event listener.
- **Task 1.2: Stale State Elimination & Latest Answer Snapshot**:
  - Maintain `latestAnswersRef` updated synchronously with every radio option click.
  - In `handleFinalSubmit`, read from `latestAnswersRef.current` and commit active unsubmitted answer.
- **Task 1.3: Submission Idempotency**:
  - Add `isSubmittingRef` guard and UI submission lock to prevent duplicate evaluation calls.
- **Task 1.4: Exam Integrity (Solution Withholding)**:
  - Enhance `downloadMockPaperPDF` to support `questionsOnly: true` parameter.
  - In `ExamPortal`, restrict paper download to questions only (no answer keys or solutions).
  - In `ResultsView`, allow full paper download with solutions.
- **Task 1.5: Accurate Scoring, Negative Marks & Cutoff Scaling**:
  - Remove arbitrary `Math.max(0, rawTotalScore)` to support authentic negative marking.
  - Display scaled cutoff alongside official benchmark with illustrative note.
  - Replace fake percentile with honest accuracy/attempt metrics.
- **Task 1.6: Attempt Persistence & Recovery**:
  - Save active exam progress to localStorage.
  - Rehydrate cleanly on reload or network interruption; show expired banner if time elapsed.

---

## Phase 2: Auth, Security, Cloud Storage & Webhook Export
- **Task 2.1: Supabase RLS Migration Script**:
  - Create `supabase/migrations/20261127_harden_rls_policies.sql`.
  - Drop `Allow external API clients to read question sets` policy.
  - Enforce `auth.uid() = user_id` on SELECT, INSERT, UPDATE, DELETE for all tables.
  - Provide safe shareable question set view/policy (`is_public = true`).
  - Include SQL verification test queries for User A / User B / anonymous.
- **Task 2.2: Local Storage Isolation & Account Namespacing**:
  - Refactor `historyStore.ts`, `questionBankStore.ts`, and attempt store to prefix keys with current user ID or `guest`.
  - Prevent silent auto-syncing of guest data into authenticated user accounts without confirmation.
- **Task 2.3: Clarify Demo Mode vs Authenticated Cloud**:
  - Update `AuthModal.tsx` and `Navbar.tsx` to clearly mark local demo sessions as `Demo / Local Mode` vs authenticated Supabase sessions.
- **Task 2.4: Sync & Deletion Semantics**:
  - Ensure local deletion marks record as deleted or propagates reliably to Supabase so it does not resurrect on sync.
- **Task 2.5: Webhook Export Boundary Guard**:
  - Prevent exporting unrelated questions when 0 questions match the selected set ID in `SendViaApiModal.tsx`.

---

## Phase 3: Stage Configuration & Syllabus Engine
- **Task 3.1: Wire Stage Selection to Exam Builder**:
  - Update `App.tsx:handleSelectStageForTest` to consume `ExamStageConfig`.
  - Generate mock tests reflecting stage's `totalQuestions`, `durationMinutes`, `marksPerCorrect`, `negativeMarkPerWrong`, and subjects.

---

## Phase 4: Modern Product UI/UX & Accessibility
- **Task 4.1: Responsive Exam Portal & Palette Drawer**:
  - Ensure 44px minimum touch targets on mobile for option selection and action buttons.
  - Guard KaTeX math formulas against overflowing viewports (`overflow-x-auto` on math blocks).
  - Add print stylesheets for clean A4 printing without UI toolbars or cutoffs.
- **Task 4.2: Design Tokens & Documentation**:
  - Produce `docs/UI_DESIGN_NOTES.md` outlining typography, palette, elevation, and accessibility standards.

---

## Phase 5: Automated Testing & Verification
- **Task 5.1: Install & Configure Vitest + React Testing Library**:
  - Configure `vitest.config.ts`.
  - Add `"test": "vitest run"` and `"typecheck": "tsc --noEmit"` to `package.json`.
- **Task 5.2: Unit & Component Test Suites**:
  - Timer deadline countdown, auto-submission, latest answer commit, idempotency.
  - Exam scoring (correct, incorrect, negative marks, cutoff scaling).
  - Attempt persistence and rehydration.
  - Pre-submit solution withholding in PDF export.
  - Webhook empty question set guard.
  - AI generation freeze regression verification (mocked network, frozen hashes check).
- **Task 5.3: Production Build & Lint Verification**:
  - Run `npm test`, `npm run build`, and confirm exit code 0.

---

## Phase 6: Final Deliverables & Reporting
- **Task 6.1: Verification of AI Hashes**:
  - Verify before and after SHA-256 hashes of all frozen AI files match 100%.
- **Task 6.2: Final Report**:
  - File-by-file change summary, security review, and instructions for running tests.
