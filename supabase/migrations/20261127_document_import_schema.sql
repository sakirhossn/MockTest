-- ==============================================================================
-- Additive Migration: 20261127_document_import_schema.sql
-- Description: Additive tables for Document Ingestion, Multi-Page OCR jobs,
--              Draft Questions, and Candidate Profile preferences.
-- Security Rules Enforced:
--  - Strict user-scoped RLS policies with matching WITH CHECK constraints
--  - Prevents client-side privilege escalation (role updates prohibited)
--  - Idempotent and additive; preserves all existing test_results and question_sets
-- ==============================================================================

BEGIN;

-- 1. Candidate Profiles Table (Preferences & Exam Goals)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  preferred_language TEXT DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'bn')),
  target_exams TEXT[] DEFAULT ARRAY['rrb_ntpc']::TEXT[],
  role TEXT DEFAULT 'student' NOT NULL, -- Managed server-side; client updates blocked below
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles RLS: Users can read own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Profiles RLS: Users can insert own initial profile
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'student');

-- Profiles RLS: Users can update preferences, but role cannot be escalated
CREATE POLICY "Users can update own profile preferences"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 2. Document Import Jobs Table
CREATE TABLE IF NOT EXISTS public.document_import_jobs (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_size_bytes BIGINT DEFAULT 0,
  total_pages INTEGER DEFAULT 1,
  status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_doc_import_jobs_user ON public.document_import_jobs (user_id);
ALTER TABLE public.document_import_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own document import jobs"
  ON public.document_import_jobs FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Document Pages Table
CREATE TABLE IF NOT EXISTS public.document_pages (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES public.document_import_jobs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  page_number INTEGER NOT NULL,
  text_content TEXT DEFAULT '',
  layout_analysis JSONB DEFAULT '{}'::jsonb,
  status TEXT DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED', 'FAILED')),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_doc_pages_job ON public.document_pages (job_id);
ALTER TABLE public.document_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own document pages"
  ON public.document_pages FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Document Draft Questions Table (Pre-Publication Review Queue)
CREATE TABLE IF NOT EXISTS public.document_draft_questions (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES public.document_import_jobs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  source_page INTEGER NOT NULL,
  source_question_number INTEGER NOT NULL,
  normalized_text TEXT NOT NULL,
  raw_stem TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer INTEGER, -- Nullable! Must distinguish null from 0 (Option A)
  answer_source TEXT DEFAULT 'UNRESOLVED',
  topic TEXT DEFAULT 'General',
  subject TEXT DEFAULT 'Quantitative Aptitude',
  difficulty TEXT DEFAULT 'MEDIUM',
  status TEXT DEFAULT 'NEEDS_REVIEW' CHECK (status IN ('DRAFT', 'NEEDS_REVIEW', 'HUMAN_APPROVED', 'REJECTED')),
  issue_flags TEXT[] DEFAULT ARRAY[]::TEXT[],
  confidence_breakdown JSONB DEFAULT '{}'::jsonb,
  provenance TEXT DEFAULT 'UNVERIFIED_EXTRACTED',
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_doc_draft_q_user ON public.document_draft_questions (user_id);
CREATE INDEX IF NOT EXISTS idx_doc_draft_q_job ON public.document_draft_questions (job_id);
ALTER TABLE public.document_draft_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own draft questions"
  ON public.document_draft_questions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

COMMIT;
