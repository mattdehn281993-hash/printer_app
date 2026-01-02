-- ============================================
-- QUICK DEPENDENCY VERIFICATION
-- ============================================
-- Run this to check if all dependencies are set up correctly

-- 1. Check Database Functions
SELECT 
    'Database Functions' as check_category,
    proname as function_name,
    CASE 
        WHEN proname IN ('increment_template_count', 'decrement_template_count', 'accept_print_job') 
        THEN '✅ Required function exists'
        ELSE '⚠️ Unknown function'
    END as status
FROM pg_proc
WHERE proname IN ('increment_template_count', 'decrement_template_count', 'accept_print_job')
ORDER BY proname;

-- 2. Check Required Columns
SELECT 
    'Required Columns' as check_category,
    table_name,
    column_name,
    CASE 
        WHEN table_name = 'wall_art_orders' AND column_name IN ('price_naira', 'preview_image_url', 'artwork_name')
        THEN '✅ Required column exists'
        WHEN table_name = 'prompt_packs' AND column_name = 'template_count'
        THEN '✅ Required column exists'
        ELSE '✅ Column exists'
    END as status
FROM information_schema.columns
WHERE (table_name = 'wall_art_orders' AND column_name IN ('price_naira', 'preview_image_url', 'artwork_name'))
   OR (table_name = 'prompt_packs' AND column_name = 'template_count')
ORDER BY table_name, column_name;

-- 3. Check Indexes
SELECT 
    'Indexes' as check_category,
    indexname,
    tablename,
    CASE 
        WHEN indexname LIKE '%printer_id%' OR indexname LIKE '%status%'
        THEN '✅ Performance index exists'
        ELSE '✅ Index exists'
    END as status
FROM pg_indexes
WHERE schemaname = 'public'
  AND (
    indexname LIKE '%printer_id%' 
    OR indexname LIKE '%status%'
    OR indexname LIKE '%wall_art_orders%'
  )
ORDER BY tablename, indexname;

-- 4. Check Table Structure
SELECT 
    'Table Structure' as check_category,
    table_name,
    CASE 
        WHEN table_name IN ('creators', 'printers', 'prompt_packs', 'prompt_templates', 'wall_art_orders', 'occasions')
        THEN '✅ Required table exists'
        ELSE '⚠️ Unknown table'
    END as status
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('creators', 'printers', 'prompt_packs', 'prompt_templates', 'wall_art_orders', 'occasions')
ORDER BY table_name;

-- 5. Summary
SELECT 
    'SUMMARY' as check_category,
    'Total Functions: ' || COUNT(*)::text as status,
    '' as details
FROM pg_proc
WHERE proname IN ('increment_template_count', 'decrement_template_count', 'accept_print_job')
UNION ALL
SELECT 
    'SUMMARY',
    'Total Required Tables: ' || COUNT(*)::text,
    ''
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('creators', 'printers', 'prompt_packs', 'prompt_templates', 'wall_art_orders', 'occasions');

