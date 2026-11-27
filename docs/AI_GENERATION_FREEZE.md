# AI Generation Engine Freeze Baseline

**Date:** 2026-11-27  
**Status:** PROTECTED / FROZEN — DO NOT MODIFY  
**Repository:** `https://github.com/sakirhossn/MockTest`

---

## 1. Protected Files & Cryptographic SHA-256 Hashes

The following files constitute the core AI Question Generation Engine, Prompt Engineering, Multimodal OCR Extraction, and Archival PYQ generator. Their source code, prompts, parameters, retry schedules, and output transformations are frozen and strictly immutable:

| File Path | SHA-256 Hash | Role / Invariant |
|---|---|---|
| `src/services/ai/aiService.ts` | `A9334D9A711896DD1E82397CEAF396F875D80F4F09B9C704EAE9E69B8D0B08A2` | Provider dispatcher, Gemini/OpenAI/Claude client calls, retry backoff (5s, 10s, 20s, 40s), model fallbacks, JSON parsing/sanitization |
| `src/services/ai/examPrompts.ts` | `7994D1309250716226B06DE5EA43291D6DB0C29A4D05117A337DDF0921EFCF6F` | System instructions for Indian competitive exam setters (RRB, SSC, IBPS, WBPSC), JSON schemas, LaTeX notation guidelines |
| `src/types/ai.ts` | `F5EEA7A617B0396FCFC42C9E937285D488F9E0D7C67FC196682DA4BD68A96393` | Type declarations for `AISettings`, `QuestionGenerationParams`, `OCRGenerationParams` |
| `src/components/generator/ExamGeneratorModal.tsx` | `AB2818FCA9258BA85F7EDBB22D941C0CC0AB06EDB0B6EBF200E53532CF655B1A` | Generation modal UX, parameter collection (exam, count, duration, difficulty, topic), live progress countdown, interactive question preview |
| `src/services/ocr/documentParser.ts` | `D7E9573AA6A7DC9B234833516E03C130E847A199D93F7F7814586EDA4F90CDD1` | Browser-based PDF text extraction (`pdfjs-dist`) and image Data URL loader |

---

## 2. Protected Functions & Entry Points

1. **`generateAITest(params, onProgress)`**:
   - Generates mock exams from syllabus configuration.
   - Temperature: `0.2`.
   - Fallback to curated paper on missing keys or exhausted retries.
2. **`generateTestFromDocument(params, imageFile, onProgress)`**:
   - Extracts MCQs from uploaded documents and images using multimodal prompts.
3. **`fetchPYQWithAI(params, onProgress)`**:
   - Synthesizes memory-based Previous Year Questions for exam, year, and shift.
4. **`analyzeWeaknesses(examName, incorrectTopics, timeSummary)`**:
   - Generates targeted recommendations for missed questions.
5. **`callGemini(prompt, apiKey, model, imageInlineData, onProgress)`**:
   - 4-tier retry intervals: 5s, 10s, 20s, 40s.
   - Dynamic model discovery fallback.
6. **`callOpenAI(prompt, apiKey, model, imageInlineData)`**:
   - GPT-4o JSON mode dispatcher.
7. **`callClaude(prompt, apiKey, model, imageInlineData)`**:
   - Claude 3.5 Sonnet client.
8. **`safeParseJSON(raw)`**:
   - Multi-stage JSON repair (codeblocks, LaTeX backslashes, trailing commas, conversational wrappers).

---

## 3. Immutable Behavior Invariants

- **No Prompt Modification**: Do not modify system instructions, schema templates, or exam-specific guidelines.
- **No Model Downgrade / Change**: Do not change default `gemini-3.6-flash` or priority list.
- **No Fallback Behavior Change**: The graceful fallback to high-yield curated tests when keys are absent must remain intact.
- **No Changes to Questions Count / Options Format**: 4 distinct options per MCQ, LaTeX equations in `$..$` or `$$..$$`.
- **Pre & Post Verification**: SHA-256 hashes must be identical after all audit fixes and modernizations are completed.
