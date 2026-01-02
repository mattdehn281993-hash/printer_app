-- ============================================
-- CHECK PROFILES TABLE STRUCTURE
-- ============================================
-- Run this first to see what columns exist in the profiles table

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;

-- Also check if there are any constraints
SELECT 
    constraint_name,
    constraint_type
FROM information_schema.table_constraints
WHERE table_name = 'profiles';

