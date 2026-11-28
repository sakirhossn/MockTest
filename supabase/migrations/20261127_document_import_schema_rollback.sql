-- ==============================================================================
-- Rollback Migration: 20261127_document_import_schema_rollback.sql
-- Description: Reverses the additive document import schema migration.
-- ==============================================================================

BEGIN;

DROP TABLE IF EXISTS public.document_draft_questions CASCADE;
DROP TABLE IF EXISTS public.document_pages CASCADE;
DROP TABLE IF EXISTS public.document_import_jobs CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

COMMIT;
