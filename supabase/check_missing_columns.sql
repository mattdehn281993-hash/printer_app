-- ============================================
-- CHECK FOR MISSING COLUMNS IN KEY TABLES
-- ============================================

-- Check wall_art_orders for price_naira and preview_image_url
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'price_naira')
        THEN '✅ price_naira exists'
        ELSE '❌ price_naira MISSING'
    END as price_naira_check,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'preview_image_url')
        THEN '✅ preview_image_url exists'
        ELSE '❌ preview_image_url MISSING'
    END as preview_image_url_check,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'artwork_name')
        THEN '✅ artwork_name exists'
        ELSE '❌ artwork_name MISSING - using original_image_url instead'
    END as artwork_name_check;

-- Check creators table structure
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'creators'
ORDER BY ordinal_position;

-- Check printers table structure
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'printers'
ORDER BY ordinal_position;

-- Check prompt_packs table structure
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'prompt_packs'
ORDER BY ordinal_position;

-- Check prompt_templates table structure
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'prompt_templates'
ORDER BY ordinal_position;

