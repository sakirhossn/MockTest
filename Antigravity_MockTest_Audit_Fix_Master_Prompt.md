# ANTIGRAVITY MASTER PROMPT 1 — MOCKTEST: REPAIR, MODERNIZE, VERIFY

**Working repository:** `https://github.com/sakirhossn/MockTest`
**Task:** Implement the findings from a static audit, verify every finding against the checked-out source, repair exam correctness / security / reliability / UX, and keep the EXISTING AI QUESTION GENERATION BEHAVIOR UNCHANGED.

## ROLE
Act as a principal full-stack TypeScript/React engineer, security reviewer, exam assessment-domain architect, senior QA automation engineer, and accessible product designer. Optimize for correct scores, private user data, exam reliability, and low-risk maintainability rather than cosmetic novelty.

## REQUIRED ANTIGRAVITY SKILLS
Before touching application code, check installed skills and READ the available skill instructions. Use:
1. **GSD / Get Shit Done** — map the codebase, establish the baseline, phase the work, execute small groups of tasks, verify and document completion. Use the actual installed Antigravity command names; do not assume Gemini CLI colon-form commands are valid in Antigravity.
2. **Modern Web Guidance** (GoogleChrome/modern-web-guidance) — consult appropriate current browser/accessibility/performance guidance.
3. **Frontend Design** (anthropics/skills: frontend-design) — build a coherent exam-product design system, not a generic shiny landing page.
4. **Ponytail** (DietrichGebert/ponytail) — trace the actual call path and make the smallest correct change with sufficient regression protection.
If unavailable, state which are missing; do not claim to have used them. Do not execute arbitrary unknown skill scripts without reviewing them first.

## IMMUTABLE AI-GENERATION BOUNDARY — NO EXCEPTIONS
The current AI QUESTION GENERATION already works well. Preserve its observable behavior and implementation.
- Before editing, locate **all** files, functions, prompts, models, API settings, parsing/repair logic, retries, provider fallbacks, option formatting, explanation generation, question counts, language constraints, and generation-specific UX involved in producing questions.
- Capture SHA-256 hashes (or git blob IDs), file paths and a dependency/call graph in `docs/AI_GENERATION_FREEZE.md`.
- **DO NOT modify** AI prompt strings, system messages, model names, temperature, token limits, provider order, provider fallback, prompt-building functions, response parsing, JSON recovery, question regeneration, generation presets, or code that changes generated question content/quantity/quality.
- Do not silently change question generation even to address alleged quality issues. Make `docs/AI_GENERATOR_SUGGESTIONS_ONLY.md` for observations such as invalid answer index defaulting to A, `VERIFIED` being set without manual verification, and AI-created PYQ-style questions being mislabeled as official. **Suggestions only**, no edits to that workflow.
- If a desired security fix intersects this protected flow (for example API-key transport), design an independent gateway plan and clearly mark it BLOCKED / NEEDS EXPLICIT APPROVAL. Do not rewrite the protected AI network calls or alter their behavior under this task.
- Record before and after hashes, confirm no protected files changed. If generated behavior cannot be confidently preserved, revert the change and report it.
- Do NOT copy secrets or raw user-question content into reports.

## SAFETY AND REPOSITORY DISCIPLINE
1. Work in the user-provided checkout. Before changes, run `git status`, note branch/commit and any uncommitted changes. Do not overwrite the user's work.
2. Create a dedicated working branch if safe, e.g. `fix/mocktest-exam-security-ui`; do not force-reset, rewrite history, push, merge, publish, deploy, delete production records, or apply live migrations without explicit approval.
3. Do not assume the previous audit is correct: **VERIFY EACH OBSERVATION against actual code paths**, log file/line references and reproduce whenever practical. Mark unverified items instead of claiming them as defects.
4. Read `package.json`, README, config, TypeScript types, components, services, Supabase schema/migrations, auth flows, storage, API endpoints, deployment settings, and tests. Find the real authoritative source for scoring, questions, and user identity.
5. Confirm the app builds before modification and preserve a baseline of key UI screenshots and mocked generation behavior.
6. Make small cohesive commits locally only if appropriate; document each change and verification. No large framework rewrite or state-management migration without a demonstrated need.

## PHASE 0 — BASELINE AND PROJECT MAP
Produce:
- `docs/AUDIT_REVALIDATION.md`: issue, evidence (file/line), severity, reproduction, fix, regression test, status.
- `docs/AI_GENERATION_FREEZE.md`: protected files + hashes + entry points + generation behavior invariants.
- `docs/ARCHITECTURE_BEFORE.md`: UI → services → local storage / Supabase flows, exam state, question state, auth boundaries.
- `docs/IMPLEMENTATION_PLAN.md`: prioritized small phases, dependencies, migration safety and rollback.
Avoid spending time on irrelevant refactors. After mapping, execute the implementation without repeatedly asking for permission for routine local changes.

## PHASE 1 — EXAM CORRECTNESS (CRITICAL)
### A. Auto-submission and stale React state
Inspect `src/components/exam/ExamPortal.tsx` or its actual equivalent. Verify whether the timer interval captures an obsolete `handleFinalSubmit` or stale `userAnswers` / elapsed-time state. If true:
- Use one authoritative latest-attempt snapshot and stable submit path; use refs or an appropriate state machine where justified.
- Base countdown on a persisted absolute deadline (`deadlineAt`) rather than accumulated interval ticks; guard against background-tab throttling, refreshes and clock anomalies as far as possible.
- Make final submission idempotent (two rapid clicks / timeout and manual submit / tab races must create one result).
- Include the most recently selected answer even if Save & Next was not clicked.
- Freeze input when submitted and ensure result calculation always uses exactly the final answer snapshot.
- Add deterministic fake-timer tests for last-second answers, timeout, manual submit, repeated submission, tab change, and reload.

### B. Correct score / qualifying cut-off / analytics
Trace the complete score pipeline before changes. Unify exam-specific mark rules: correct, incorrect, blank, negative marks, and any sectional rules. Remove arbitrary zero-clamping only where inconsistent with the published rules. Ensure labels and calculations agree for short mock tests and full exams. If cutoff is derived by scaling, display scaled cutoff, underlying full cutoff, and prominent `illustrative benchmark` caveat where needed. Never call a score formula a **percentile** unless there is an actual comparison population, its sample size, and a documented method. Rename or hide misleading metric when evidence is missing; avoid fabricated rank or guaranteed pass indicators.

### C. Stage and exam configuration
Verify that selecting a stage (e.g. CBT-1 vs CBT-2, if supported) passes its actual subject mix, question counts, time limit, marking rule and syllabus to the exam. Create a single typed configuration source. Check edge conditions for zero questions, partial tests, and custom practice sessions.

### D. Answer key and exam integrity
While an attempt is active, do not expose answer keys, explanations, solution-bearing printable HTML or JSON via a user-facing export action. Provide a question-only print/export flow during the attempt, and full solutions only after completion when appropriate. **Do not promise anti-cheat security if the browser still downloads the correct answers**; if server-side key withholding requires an architectural change, document and implement the smallest feasible separate evaluation service only when it can be done without altering the protected AI generation behavior.

### E. Attempt resume and timing accuracy
Persist in-progress attempt ID, question order, selected answers, status, start/deadline times, and relevant exam configuration per account. Rehydrate safely after refresh or network interruption; never reset a deadline by reopening the app. Track time spent on the **previous** question when navigating. Show unambiguous recovery / expired-attempt UI.

## PHASE 2 — AUTH, PRIVACY, CLOUD STORAGE AND EXPORT (CRITICAL/HIGH)
### A. Supabase RLS
Audit every table, policy, RPC and storage bucket. In particular, inspect optional SELECT policies for question sets that grant `TO anon, authenticated USING (true)`; permissive policies may expose all users' private sets. Create an **idempotent, reviewed migration file only**, protecting private data with explicit ownership conditions. If public shared sets are needed, use a separate explicit-publication mechanism, safe public view, or scoped share token. Include SQL test cases for User A / User B / anonymous. Do not run production migrations yourself.

### B. Local and cloud account isolation
Inspect `localStorage` keys, persisted question banks, test results, exam attempts, and synchronization. Namespace local records using authenticated user IDs. Keep demo/guest data separate. When accounts change, clear or rehydrate in-memory state correctly. **Do not automatically upload another account's anonymous/local data into the new account**; request informed import permission when appropriate. Plan backward-compatible migration of existing local data, safe rollback, and collision handling.

### C. Real versus simulated login
Identify whether email-only demo login can be mistaken for authentication. Clearly distinguish Demo Mode (local, no private cloud claims) from real authenticated Supabase sessions. Make protected cloud operations require verified Supabase identity. Keep existing login flows working where legitimate.

### D. Sync and delete semantics
Handle returned Supabase operation errors, offline state, retry and merge conflicts; avoid silent success claims. Correct deletion semantics so a locally deleted result cannot simply reappear from cloud sync. Provide accurately labeled local-only and synced-account deletion paths, with confirmations for irreversible operations. Respect RLS and don't expose users' questions across tenants.

### E. Question bank / webhook export
Trace selected question-set boundaries end-to-end. Reject exports with zero matching questions rather than sending unrelated sets. Validate auth and payload. Use consistent timeout/error messages and secure server handling for credentials. No new public unrestricted data access policy.

### F. API keys
Audit accidental exposure in bundle files, `VITE_*` variables, logs, storage or git history (without printing secrets). Never add new shared provider secrets to client-side JavaScript. Since the AI generation engine is locked, propose any required server-side proxy as a separate consent-required migration; avoid silently changing active question generation. Distinguish BYOK (user-provided key) from deployment owner secrets.

### G. PDF and printing
Check the actual export behavior. If it invokes browser print, label it **Print / Save as PDF** rather than **Download PDF**. Ensure the exported paper respects exam state (no answers during an active attempt) and produces readable pages with mathematical notation.

## PHASE 3 — MODERN PRODUCT UI/UX (DO NOT DISRUPT EXAM)
Use **Frontend Design + Modern Web Guidance**. Establish a professional education/exam design system using the existing framework and styling setup unless a clear need justifies a new dependency. Prefer high quality typography, restrained colors, consistent spacing, subtle elevation, effective empty/error/loading states, 44px touch targets, keyboard navigation, accessible focus rings, WCAG-compliant contrast, semantic controls, and responsive behavior from 320px through large desktop.

Prioritize these journeys: dashboard → exam selector → AI generation → question preview/editor → start exam → timed attempt → submit → results → revisit history / saved sets. Keep all AI generation controls and semantics intact. Provide clear exam name/stage, current question, answered/unanswered/marked counts, timer, progress, and status legend. No animation that distracts during timed tests; support reduced-motion preferences. On mobile, make question navigation and submit flows ergonomic, without obscuring important controls. Use dark mode only if it actually works end-to-end. Do not replace a functioning interface solely to add gradients or animations.

Add `docs/UI_DESIGN_NOTES.md` with palette, type scale, spacing and UX rationale. Capture before/after screenshots at desktop and mobile breakpoints. Check layout shifts, long questions, long answers, KaTeX overflow, accessibility and browser print styling.

## PHASE 4 — TESTS, CI AND HARDENING
- Add (or verify) usable `test`, `lint`, `typecheck`, `build` scripts with the minimal dependencies necessary. Run them, do not just create scripts.
- Choose fitting test utilities for the repo (e.g. Vitest + React Testing Library for logic/components; Playwright for essential user flows). Mock network providers so CI NEVER calls paid AI APIs or stores real API keys.
- Add typed domain test fixtures for various exam rules and question types.
- Cover: all scoring paths, timer/auto-submit, latest answer, duplicate submission, stage selection, local account isolation, anonymous vs authenticated, cloud sync and delete, RLS SQL policies, no answer leakage, webhook set selection, missing data, reconnect, mobile display, print page breaks, and AI generation **behavioral regression only** using mocked outputs. Never alter generator code to satisfy tests.
- Set up CI checks (typecheck, lint, tests, build, dependency audit as appropriate); document external environment requirements and avoid claiming all checks ran if unavailable.
- Check React effect cleanup and accessibility, but do not refactor unrelated code just because another style is preferred.

## PHASE 5 — REQUIRED DELIVERABLES
Return in the repo:
1. `docs/AUDIT_REVALIDATION.md` with fixed vs disproven vs deferred findings and file:line locations.
2. `docs/AI_GENERATION_FREEZE.md` including before/after protected-file hashes, demonstrating unchanged generation logic.
3. `docs/AI_GENERATOR_SUGGESTIONS_ONLY.md` (no changes to generator).
4. `docs/IMPLEMENTATION_PLAN.md`, `docs/UI_DESIGN_NOTES.md`, migration SQL if needed, and `docs/RELEASE_CHECKLIST.md`.
5. Changed source, automated tests, exact commands and captured results, screenshots / accessibility observations.
6. Final concise report: what changed, why, important remaining risks, migrations needing approval, how to run and verify.

## HARD ACCEPTANCE GATES — STOP AND REPORT IF ANY FAIL
- AI generation files and generation behavior remain identical to the frozen baseline.
- No wrong score due to stale answers or timer expiry; repeat submission never duplicates results.
- No private question set accessible by another ordinary user or anon user unless explicitly published.
- No cross-user data mixing or unapproved auto-import of another account's records.
- No pre-submit solution disclosure through export UI.
- Correct exam stage, marks, cutoff labels, honest analytics.
- Mobile usable; accessibility and loading/errors handled.
- Typecheck, tests, lint and production build run successfully, or limitations are explicitly identified with error logs.
- No secrets exposed, no production data deleted, no production migration executed, no remote push or deployment without approval.

**Proceed with actual implementation in the checkout, do not stop after writing a plan. Execute in GSD phases and show verifiable evidence. Don't make up test results or API access.**
