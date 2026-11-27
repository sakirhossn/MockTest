-- ==============================================================================
-- Migration: 20261127_harden_rls_policies.sql
-- Description: Hardens Supabase RLS policies to prevent data leakage across users
--              and eliminates unauthenticated wildcard access.
-- Audit Finding: ISSUE-10 (supabase/schema.sql:111-118)
-- Instructions: Review this idempotent migration before applying to your Supabase project.
-- ==============================================================================

BEGIN;

-- 1. Eliminate the vulnerable wildcard public read policy on question_sets
DROP POLICY IF EXISTS "Allow external API clients to read question sets" ON public.question_sets;

-- 2. Add explicit publication controls and soft deletion metadata to question_sets
ALTER TABLE public.question_sets 
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

-- 3. Add soft deletion metadata to test_results to prevent deletion resurrection during sync
ALTER TABLE public.test_results
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

-- 4. Recreate strictly scoped RLS policies on public.question_sets
DROP POLICY IF EXISTS "Users can select their own question sets" ON public.question_sets;
DROP POLICY IF EXISTS "Users can select their own question sets or published sets" ON public.question_sets;

CREATE POLICY "Users can select their own question sets or published sets"
  ON public.question_sets FOR SELECT
  USING (
    deleted_at IS NULL AND (
      (auth.uid() = user_id) OR
      (is_public = true)
    )
  );

DROP POLICY IF EXISTS "Users can insert their own question sets" ON public.question_sets;
CREATE POLICY "Users can insert their own question sets"
  ON public.question_sets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own question sets" ON public.question_sets;
CREATE POLICY "Users can update their own question sets"
  ON public.question_sets FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own question sets" ON public.question_sets;
CREATE POLICY "Users can delete their own question sets"
  ON public.question_sets FOR DELETE
  USING (auth.uid() = user_id);

-- 5. Harden test_results policies to filter out soft-deleted records
DROP POLICY IF EXISTS "Users can select their own test results" ON public.test_results;
CREATE POLICY "Users can select their own test results"
  ON public.test_results FOR SELECT
  USING (auth.uid() = user_id AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Users can insert their own test results" ON public.test_results;
CREATE POLICY "Users can insert their own test results"
  ON public.test_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own test results" ON public.test_results;
CREATE POLICY "Users can update their own test results"
  ON public.test_results FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own test results" ON public.test_results;
CREATE POLICY "Users can delete their own test results"
  ON public.test_results FOR DELETE
  USING (auth.uid() = user_id);

-- 6. Verify user_bank_questions strict ownership
ALTER TABLE public.user_bank_questions
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

DROP POLICY IF EXISTS "Users can select their own bank questions" ON public.user_bank_questions;
CREATE POLICY "Users can select their own bank questions"
  ON public.user_bank_questions FOR SELECT
  USING (auth.uid() = user_id AND deleted_at IS NULL);

COMMIT;

-- ==============================================================================
-- Verification SQL Test Suite (Execute in Supabase SQL editor to verify RLS)
-- ==============================================================================
/*
-- Test Case 1: Anonymous user cannot read private question sets
SET ROLE anon;
SELECT count(*) FROM public.question_sets; -- Expected: 0 or only is_public = true

-- Test Case 2: User A creates private set
SET ROLE authenticated;
SET request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
INSERT INTO public.question_sets (id, user_id, title, exam_slug, set_data, is_public)
VALUES ('test-set-a', '00000000-0000-0000-0000-000000000001', 'Private Set A', 'rrb_ntpc', '{}'::jsonb, false);

-- Test Case 3: User B attempts to read User A's private set
SET request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
SELECT * FROM public.question_sets WHERE id = 'test-set-a'; -- Expected: 0 rows returned (Blocked by RLS)

-- Test Case 4: User A marks set as public
SET request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
UPDATE public.question_sets SET is_public = true WHERE id = 'test-set-a';

-- Test Case 5: User B can now read the explicitly published set
SET request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
SELECT * FROM public.question_sets WHERE id = 'test-set-a'; -- Expected: 1 row returned
*/
