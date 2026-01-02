-- ============================================
-- CHECK PROMPT_PACKS TABLE STRUCTURE
-- ============================================
-- This script only READS table structures - it does NOT modify anything

SELECT 
  'prompt_packs' as table_name,
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default,
  ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_packs'
ORDER BY ordinal_position;

-- ============================================
-- CHECK PROMPT_TEMPLATES TABLE STRUCTURE
-- ============================================

SELECT 
  'prompt_templates' as table_name,
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default,
  ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_templates'
ORDER BY ordinal_position;

-- ============================================
-- CHECK OCCASIONS TABLE STRUCTURE
-- ============================================

SELECT 
  'occasions' as table_name,
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default,
  ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'occasions'
ORDER BY ordinal_position;

-- ============================================
-- CHECK RLS STATUS ON THESE TABLES
-- ============================================

SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('prompt_packs', 'prompt_templates', 'occasions')
ORDER BY tablename;

-- ============================================
-- CHECK EXISTING RLS POLICIES
-- ============================================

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
  AND tablename IN ('prompt_packs', 'prompt_templates', 'occasions')
ORDER BY tablename, policyname;

-- ============================================
-- CHECK FOREIGN KEY CONSTRAINTS
-- ============================================

SELECT
  tc.table_name, 
  kcu.column_name, 
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  tc.constraint_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('prompt_packs', 'prompt_templates', 'occasions')
ORDER BY tc.table_name, kcu.column_name;

