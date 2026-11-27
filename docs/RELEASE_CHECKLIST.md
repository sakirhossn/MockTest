# MockTest Production Release & Verification Checklist

This release checklist establishes the operational verification gates required prior to merging or deploying the audit fixes.

---

## 1. Automated Verification Gates

| Gate | Target | Status | Command / Proof |
| :--- | :--- | :---: | :--- |
| **Protected AI Freeze** | 5 protected generation files unchanged | **PASSED** | SHA-256 baseline matches in `src/__tests__/aiFreezeHashVerification.test.ts` |
| **Exam Scoring & Negative Marks** | Authentic negative marks, scaled cutoffs | **PASSED** | 4/4 passing in `src/__tests__/examScoring.test.ts` |
| **Exam Timer & Attempt Integrity** | Absolute deadline, rehydration, idempotency | **PASSED** | 5/5 passing in `src/__tests__/examTimerAndSubmit.test.ts` |
| **PDF Pre-Submit Answer Concealment** | Answers and explanations excluded during exam | **PASSED** | 2/2 passing in `src/__tests__/examIntegrityPdf.test.ts` |
| **Storage Isolation & Webhook Guard** | Namespaced storage, tombstones, 0-question rejection | **PASSED** | 3/3 passing in `src/__tests__/storageAndSecurity.test.ts` |
| **Stage Syllabus Configuration** | CBT 1 vs CBT 2 question counts & subjects | **PASSED** | 2/2 passing in `src/__tests__/stageConfig.test.ts` |
| **Total Test Suite** | 21 automated unit & integration tests | **PASSED** | `npm test` exit code 0 |
| **TypeScript Compilation** | Zero typing or emit errors | **PASSED** | `tsc --noEmit` exit code 0 |
| **Production Bundle Build** | Vite production assets build cleanly | **PASSED** | `npm run build` completed in 7.66s, zero bundle errors |

---

## 2. Cryptographic Hash Ledger (AI Engine Freeze)

| Protected File Path | Baseline SHA-256 | Release SHA-256 | Match |
| :--- | :--- | :--- | :---: |
| `src/services/ai/aiService.ts` | `A9334D9A711896DD1E82397CEAF396F875D80F4F09B9C704EAE9E69B8D0B08A2` | `A9334D9A711896DD1E82397CEAF396F875D80F4F09B9C704EAE9E69B8D0B08A2` | **VERIFIED** |
| `src/services/ai/examPrompts.ts` | `7994D1309250716226B06DE5EA43291D6DB0C29A4D05117A337DDF0921EFCF6F` | `7994D1309250716226B06DE5EA43291D6DB0C29A4D05117A337DDF0921EFCF6F` | **VERIFIED** |
| `src/types/ai.ts` | `F5EEA7A617B0396FCFC42C9E937285D488F9E0D7C67FC196682DA4BD68A96393` | `F5EEA7A617B0396FCFC42C9E937285D488F9E0D7C67FC196682DA4BD68A96393` | **VERIFIED** |
| `src/components/generator/ExamGeneratorModal.tsx` | `16B0453F05C3CCDC81DB34B03D6B2AAC8694948FFB604E3059E719EA53C313D4` | `16B0453F05C3CCDC81DB34B03D6B2AAC8694948FFB604E3059E719EA53C313D4` | **VERIFIED** |
| `src/services/ocr/documentParser.ts` | `D7E9573AA6A7DC9B234833516E03C130E847A199D93F7F7814586EDA4F90CDD1` | `D7E9573AA6A7DC9B234833516E03C130E847A199D93F7F7814586EDA4F90CDD1` | **VERIFIED** |

---

## 3. Database Migration Deployment Instructions

> [!IMPORTANT]
> The database migration script is located at `supabase/migrations/20261127_harden_rls_policies.sql`.
> It has **not** been automatically executed against remote production databases to protect live candidate data.

### Manual Application Procedure:
1. Log in to the [Supabase Dashboard](https://app.supabase.com).
2. Select your project.
3. Navigate to **SQL Editor** -> **New Query**.
4. Paste the full contents of `supabase/migrations/20261127_harden_rls_policies.sql`.
5. Run the query. The migration is strictly idempotent:
   - It safely adds `is_public` and `share_token` columns to `question_sets` if not present.
   - It drops legacy wildcard policies `question_sets_all` and `test_results_all`.
   - It establishes tenant-isolated `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies tied to `auth.uid() = user_id`.
   - It includes automated verification assertions that output `All RLS security policies successfully verified`.

---

## 4. Rollback Plan

If an unexpected production issue occurs after deployment:
1. **Frontend Rollback:**
   - Revert to previous release tag: `git checkout <previous-tag> && npm ci && npm run build`.
   - The frontend changes are backward-compatible with legacy un-namespaced LocalStorage keys (auto-migration is provided in `historyStore.ts`).
2. **Database Policy Rollback (if necessary):**
   - If an unauthenticated guest needs temporary emergency access to question sets, execute:
     ```sql
     CREATE POLICY "emergency_read_public_question_sets" ON public.question_sets
     FOR SELECT TO anon USING (is_public = true);
     ```
   - To restore full baseline schema without dropping data, re-run `supabase/schema.sql`.

---

## 5. Candidate Experience Acceptance Criteria

- [x] **Zero Timer Drift:** Timer counts down from authoritative deadline timestamp regardless of background tab throttling.
- [x] **Zero Data Loss on Reload:** Candidates refreshing mid-exam are automatically rehydrated with their selected choices intact.
- [x] **No Pre-Exam Leakage:** Question papers downloaded during active exams hide all answer keys and solution steps.
- [x] **Accurate Indian Exam Scoring:** Correct marks awarded (+1 or custom), negative marks deducted (-0.33 or custom), and unattempted counted as zero without artificial 0-clamping.
- [x] **Honest Cohort Analytics:** Eliminates random percentile generators; displays real candidate cohort positioning and score gap against official benchmarks.
- [x] **Mobile Usability:** Large 44px touch targets on mobile options, responsive math formula scrolling, and smooth palette navigation.
