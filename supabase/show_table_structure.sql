-- ============================================
-- SHOW DETAILED STRUCTURE OF SPECIFIC TABLES
-- ============================================
-- Run these one by one to see each table's structure

-- ============================================
-- 1. CREATORS TABLE
-- ============================================
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'creators'
ORDER BY ordinal_position;

-- ============================================
-- 2. PRINTERS TABLE
-- ============================================
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'printers'
ORDER BY ordinal_position;

-- ============================================
-- 3. PROMPT_PACKS TABLE
-- ============================================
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

-- ============================================
-- 4. PROMPT_TEMPLATES TABLE
-- ============================================
SELECT 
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
-- 5. OCCASIONS TABLE
-- ============================================
SELECT 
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
-- 6. WALL_ART_ORDERS TABLE (Print Jobs)
-- ============================================
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
    AND table_name = 'wall_art_orders'
ORDER BY ordinal_position;

