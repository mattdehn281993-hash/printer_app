-- ============================================
-- VERIFY ALL REQUIRED COLUMNS EXIST
-- ============================================
-- Run this to check if all columns needed by Edge Functions exist

-- 1. wall_art_orders - Printer jobs
SELECT 
    'wall_art_orders' as table_name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'price_naira') 
         THEN '✅' ELSE '❌ MISSING' END as price_naira,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'preview_image_url') 
         THEN '✅' ELSE '❌ MISSING' END as preview_image_url,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'artwork_name') 
         THEN '✅' ELSE '❌ MISSING' END as artwork_name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'status') 
         THEN '✅' ELSE '❌ MISSING' END as status,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'accepted_by_printer_id') 
         THEN '✅' ELSE '❌ MISSING' END as accepted_by_printer_id;

-- 2. prompt_templates - Creator templates
SELECT 
    'prompt_templates' as table_name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'sample_image_url') 
         THEN '✅' ELSE '❌ MISSING' END as sample_image_url,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'category') 
         THEN '✅' ELSE '❌ MISSING' END as category,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'gender') 
         THEN '✅' ELSE '❌ MISSING' END as gender,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'props') 
         THEN '✅' ELSE '❌ MISSING' END as props,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'prompt_pack_id') 
         THEN '✅' ELSE '❌ MISSING' END as prompt_pack_id,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'creator_id') 
         THEN '✅' ELSE '❌ MISSING' END as creator_id;

-- 3. prompt_packs - Creator packs
SELECT 
    'prompt_packs' as table_name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_packs' AND column_name = 'name') 
         THEN '✅' ELSE '❌ MISSING' END as name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_packs' AND column_name = 'occasion_id') 
         THEN '✅' ELSE '❌ MISSING' END as occasion_id,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_packs' AND column_name = 'gender') 
         THEN '✅' ELSE '❌ MISSING' END as gender,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_packs' AND column_name = 'creator_id') 
         THEN '✅' ELSE '❌ MISSING' END as creator_id,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_packs' AND column_name = 'template_count') 
         THEN '✅' ELSE '❌ MISSING' END as template_count;

-- 4. creators - Creator profiles
SELECT 
    'creators' as table_name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'name') 
         THEN '✅' ELSE '❌ MISSING' END as name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'bio') 
         THEN '✅' ELSE '❌ MISSING' END as bio,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'website') 
         THEN '✅' ELSE '❌ MISSING' END as website,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'approval_status') 
         THEN '✅' ELSE '❌ MISSING' END as approval_status,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'is_approved') 
         THEN '✅' ELSE '❌ MISSING' END as is_approved,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'user_id') 
         THEN '✅' ELSE '❌ MISSING' END as user_id;

-- 5. printers - Printer profiles
SELECT 
    'printers' as table_name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'business_name') 
         THEN '✅' ELSE '❌ MISSING' END as business_name,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'phone') 
         THEN '✅' ELSE '❌ MISSING' END as phone,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'cities_served') 
         THEN '✅' ELSE '❌ MISSING' END as cities_served,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'base_price_per_sqft') 
         THEN '✅' ELSE '❌ MISSING' END as base_price_per_sqft,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'print_sizes') 
         THEN '✅' ELSE '❌ MISSING' END as print_sizes,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'is_active') 
         THEN '✅' ELSE '❌ MISSING' END as is_active,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'is_approved') 
         THEN '✅' ELSE '❌ MISSING' END as is_approved,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'user_id') 
         THEN '✅' ELSE '❌ MISSING' END as user_id;

