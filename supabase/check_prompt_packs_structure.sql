-- ============================================
-- CHECK PROMPT_PACKS TABLE STRUCTURE
-- ============================================
-- Run this to see what columns actually exist in your prompt_packs table

SELECT 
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

-- Check for specific columns we need
SELECT 
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'gender'
  ) THEN '✅ gender EXISTS' ELSE '❌ gender MISSING' END as gender_status,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'description'
  ) THEN '✅ description EXISTS' ELSE '❌ description MISSING' END as description_status,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'occasion_id'
  ) THEN '✅ occasion_id EXISTS' ELSE '❌ occasion_id MISSING' END as occasion_id_status,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'creator_id'
  ) THEN '✅ creator_id EXISTS' ELSE '❌ creator_id MISSING' END as creator_id_status,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'created_by'
  ) THEN '✅ created_by EXISTS' ELSE '❌ created_by MISSING' END as created_by_status,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'template_count'
  ) THEN '✅ template_count EXISTS' ELSE '❌ template_count MISSING' END as template_count_status;

