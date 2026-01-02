-- ============================================
-- VERIFY TABLE STRUCTURES (READ-ONLY)
-- ============================================
-- This script only READS table structures - it does NOT modify anything
-- Run this to verify table structures match expectations

-- Check creators table structure
SELECT 
  'creators' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'creators'
ORDER BY ordinal_position;

-- Check printers table structure
SELECT 
  'printers' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'printers'
ORDER BY ordinal_position;

-- Check prompt_packs table structure
SELECT 
  'prompt_packs' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'prompt_packs'
ORDER BY ordinal_position;

-- Check prompt_templates table structure
SELECT 
  'prompt_templates' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'prompt_templates'
ORDER BY ordinal_position;

-- Check occasions table structure
SELECT 
  'occasions' as table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'occasions'
ORDER BY ordinal_position;

-- Check if RLS is enabled on tables
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('creators', 'printers', 'prompt_packs', 'prompt_templates', 'occasions')
ORDER BY tablename;

-- Check existing RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as operation,
  qual as using_expression,
  with_check as with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('creators', 'printers', 'prompt_packs', 'prompt_templates', 'occasions')
ORDER BY tablename, policyname;

-- Check if profiles table exists and has role column
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
  AND column_name = 'role';

