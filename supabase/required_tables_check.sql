-- ============================================
-- CHECK IF REQUIRED TABLES EXIST
-- ============================================
-- Run this to see which tables exist and which are missing

-- Check for Creators table
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'creators')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as creators_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'user_id')
        THEN '✅ user_id column exists'
        ELSE '❌ user_id column missing'
    END as creators_user_id,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'approval_status')
        THEN '✅ approval_status column exists'
        ELSE '❌ approval_status column missing'
    END as creators_approval_status;

-- Check for Printers table
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'printers')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as printers_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'user_id')
        THEN '✅ user_id column exists'
        ELSE '❌ user_id column missing'
    END as printers_user_id,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'cities_served')
        THEN '✅ cities_served column exists'
        ELSE '❌ cities_served column missing'
    END as printers_cities_served;

-- Check for Prompt Packs table
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'prompt_packs')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as prompt_packs_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_packs' AND column_name = 'creator_id')
        THEN '✅ creator_id column exists'
        ELSE '❌ creator_id column missing'
    END as prompt_packs_creator_id,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_packs' AND column_name = 'created_by')
        THEN '✅ created_by column exists'
        ELSE '❌ created_by column missing'
    END as prompt_packs_created_by;

-- Check for Prompt Templates table
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'prompt_templates')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as prompt_templates_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'prompt_templates' AND column_name = 'creator_id')
        THEN '✅ creator_id column exists'
        ELSE '❌ creator_id column missing'
    END as prompt_templates_creator_id;

-- Check for Occasions table
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'occasions')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as occasions_table;

-- Check for Wall Art Orders table (for print jobs)
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'wall_art_orders')
        THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as wall_art_orders_table,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'status')
        THEN '✅ status column exists'
        ELSE '❌ status column missing'
    END as wall_art_orders_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'accepted_by_printer_id')
        THEN '✅ accepted_by_printer_id column exists'
        ELSE '❌ accepted_by_printer_id column missing'
    END as wall_art_orders_printer_id;

