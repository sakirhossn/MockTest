# AI Question Generator Suggestions (Advisory Only — No Edits Made)

**Date:** 2026-11-27  
**Status:** ADVISORY ONLY — FROZEN BOUNDARY COMPLIANT  
**Target Files Inspected:** `src/services/ai/aiService.ts`, `src/services/ai/examPrompts.ts`

As mandated by the master prompt, the AI Question Generation engine is strictly frozen. The observations below are documented for future architecture roadmaps and have **NOT** been applied to the code.

---

## Observation 1: Invalid Answer Index Defaulting to Option A (Index 0)

### Current Implementation
In `src/services/ai/aiService.ts`:
- Line 494 (`generateAITest`):
  ```typescript
  correctAnswer: typeof q.correctAnswer === 'number' && q.correctAnswer >= 0 && q.correctAnswer <= 3 ? q.correctAnswer : 0
  ```
- Line 715 (`fetchPYQWithAI`):
  ```typescript
  correctAnswer: typeof q.correctAnswer === 'number' && q.correctAnswer >= 0 && q.correctAnswer <= 3 ? q.correctAnswer : 0
  ```

### Impact & Advisory
If an upstream AI model returns an answer index of `null`, `-1`, or a string letter like `"B"` instead of a number, the fallback silently forces the correct answer to `0` (Option A). In tests where multiple questions fail JSON answer parsing, Option A becomes over-represented as the correct key.

**Recommendation for Future Sprint:**
- Introduce a 2-stage repair: if `correctAnswer` is a string (`"A"`, `"B"`, `"C"`, `"D"`), parse it to `0, 1, 2, 3`.
- If parsing fails entirely, infer the answer by matching the explanation text against option substrings before defaulting.
- Mark the question with a `flaggedForReview: true` property so human exam setters can audit it.

---

## Observation 2: AI-Synthesized PYQ Papers Mislabeled as Official / Verified

### Current Implementation
In `src/services/ai/aiService.ts`:
- Line 739 (`fetchPYQWithAI`):
  ```typescript
  isOfficial: true
  ```
And in `src/types/exam.ts`:
- `isVerified?: boolean`

### Impact & Advisory
`fetchPYQWithAI` prompts the LLM to retrieve or reconstruct memory-based questions from past exam shifts. While high in pedagogical value, synthetic generation can produce hallucinations or slight variations from the actual government answer key. Setting `isOfficial: true` may mislead students into believing the questions are certified transcripts from the recruitment board.

**Recommendation for Future Sprint:**
- Use distinct taxonomy tags:
  - `sourceType: 'AI_ARCHIVAL_RECONSTRUCTION'`
  - `isOfficial: false`
  - `provenance: 'Memory-based AI Archival Reconstruction'`
- Reserve `isOfficial: true` strictly for questions imported from official scanned answer keys verified by subject matter experts.

---

## Observation 3: Browser Client-Side AI API Key Transport

### Current Implementation
In `src/services/ai/aiService.ts`:
- Direct browser `fetch()` calls to `https://generativelanguage.googleapis.com/...`, `https://api.openai.com/...`, and `https://api.anthropic.com/...` with client-stored API keys.
- Requires Anthropic header `'dangerously-allow-browser': 'true'` (line 422).

### Impact & Advisory
In client-side architectures, users enter their own keys (BYOK). While keys are kept in `localStorage` and never sent to a third-party server, they remain visible in browser developer tools (Network tab) and can be accessed by malicious browser extensions with broad permissions.

**Recommendation for Future Sprint:**
- Implement an optional self-hosted serverless edge proxy (e.g. Supabase Edge Function or Cloudflare Worker) that validates user sessions and relays requests to Gemini/OpenAI/Claude.
- Store sensitive organizational deployment keys strictly in backend environment variables, keeping BYOK as an explicit, user-configured client-side preference.
