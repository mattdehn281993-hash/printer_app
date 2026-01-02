-- ============================================
-- CHECK PROFILES TABLE STRUCTURE
-- ============================================
-- Verify the profiles table structure, especially the role column

-- Check if profiles table exists
SELECT 
  'profiles' as table_name,
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default,
  ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
ORDER BY ordinal_position;

-- Check if role column exists and its values
SELECT DISTINCT role 
FROM profiles 
WHERE role IS NOT NULL
ORDER BY role;

-- Check how admins are identified
SELECT 
  id,
  role,
  email
FROM profiles
WHERE role = 'admin'
LIMIT 10;

