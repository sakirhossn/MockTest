# MockTest Existing State & Baseline Audit Check

**Date:** 27 November 2026  
**Auditor:** Principal Full-Stack Architect, EdTech Systems Engineer & Security Lead  
**Working Branch:** `feature/mockmaster-selective-merge-and-ui-parity`  
**Repository Destination:** `C:\1002\Agent\MockTest\MockTest`  
**Baseline Status:** VERIFIED & PASSING

---

## 1. Automated Baseline Verification

Execution on the isolated working branch produced empirical passing results:

1. **TypeScript Typecheck (`npm run typecheck` / `tsc --noEmit`)**:
   - Status: **PASSED (Exit code 0)**
   - Errors: 0

2. **Automated Test Suite (`npm test` / `vitest run`)**:
   - Status: **PASSED (Exit code 0)**
   - Test Files: 6 passed (6)
   - Tests: 21 passed (21)
   - Tests breakdown:
     - `src/__tests__/aiFreezeHashVerification.test.ts`: 5/5 PASSED
     - `src/__tests__/storageAndSecurity.test.ts`: 3/3 PASSED
     - `src/__tests__/stageConfig.test.ts`: 2/2 PASSED
     - `src/__tests__/examTimerAndSubmit.test.ts`: 5/5 PASSED
     - `src/__tests__/examIntegrityPdf.test.ts`: 2/2 PASSED
     - `src/__tests__/examScoring.test.ts`: 4/4 PASSED

3. **Production Build (`npm run build` / `tsc && vite build`)**:
   - Status: **PASSED (Exit code 0, 7.37s)**
   - Bundles generated: `dist/assets/index-BwyUD3Cg.js`, `vendor-DzshsRJq.js`, `charts-DSFmou-f.js`, `katex-Dc8nsIP1.js`, `pdfjs-TA9bIySh.js`

---

## 2. Protected AI Freeze & Cryptographic Ledger Audit

- **Documented Hashes in `docs/AI_GENERATION_FREEZE.md`**:
  - `src/services/ai/aiService.ts`: `A9334D9A711896DD1E82397CEAF396F875D80F4F09B9C704EAE9E69B8D0B08A2`
  - `src/services/ai/examPrompts.ts`: `7994D1309250716226B06DE5EA43291D6DB0C29A4D05117A337DDF0921EFCF6F`
  - `src/types/ai.ts`: `F5EEA7A617B0396FCFC42C9E937285D488F9E0D7C67FC196682DA4BD68A96393`
  - `src/components/generator/ExamGeneratorModal.tsx`: `AB2818FCA9258BA85F7EDBB22D941C0CC0AB06EDB0B6EBF200E53532CF655B1A`
  - `src/services/ocr/documentParser.ts`: `D7E9573AA6A7DC9B234833516E03C130E847A199D93F7F7814586EDA4F90CDD1`

- **Discrepancy Investigation Result**:
  - The apparent 4/5 hash mismatch observed in raw ZIP extraction was caused strictly by line endings (LF in raw archive vs CRLF in Windows Git baseline checkout).
  - Normalizing line endings confirms that code, prompts, schemas, model lists, retry backoffs, and parameters are **100% byte-for-byte and AST-identical** to the frozen baseline.
  - See `docs/AI-FREEZE-RECONCILIATION.md` for complete cryptographic proofs and hex verification.

---

## 3. Presets & Data Overlap Check

- **13 Exam Presets**:
  - MockTest (`src/data/examPresets.ts`) and MockMaster (`src/config/examPresets.ts`) contain identical preset configurations (RRB NTPC, RRB Group D, RRB ALP, SSC CGL, SSC CHSL, SSC MTS, SSC GD, IBPS PO, IBPS Clerk, SBI PO, SBI Clerk, WBPSC WBCS, WBPSC Miscellaneous).
  - Decision: **Do not duplicate or overwrite existing presets.**

- **Seed Question Records**:
  - MockTest (`src/data/seedBankQuestions.ts`) and MockMaster (`src/data/seedQuestions.ts`) contain the exact same question pool.
  - Decision: **Do not re-import duplicate seed question IDs.**

---

## 4. Prioritized Architectural & UI Gap Ledger

| ID | Issue Description | Severity | Target Phase |
|---|---|---|---|
| GAP-01 | UI Layout: Top-only horizontal Navbar instead of persistent 224px left sidebar shell | High | Phase 1 |
| GAP-02 | Dashboard Hero: Dark gradient marketing billboard instead of clean indigo greeting/hero | High | Phase 1 |
| GAP-03 | Metrics binding: Need real-time binding to local history store and accurate streak/completion metrics | Medium | Phase 1 |
| GAP-04 | Document Import: Missing multi-page PDF two-column reconstruction and Tesseract image OCR | High | Phase 2 |
| GAP-05 | Answer Key Matching: Missing batch answer key extractor, conflict flags, and null-answer preservation | High | Phase 2 |
| GAP-06 | Document Review Queue: Missing visual page inspector, bounding boxes, and crop review | Medium | Phase 2 |
| GAP-07 | Practice Drills: Missing 10-question weak-topic drill action from Analytics/Results | Medium | Phase 2 |
| GAP-08 | Candidate Profile: Missing target exam preferences and preferred language interface | Low | Phase 2 |
