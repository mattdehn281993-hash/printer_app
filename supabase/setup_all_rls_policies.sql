-- ============================================
-- SETUP ALL RLS POLICIES
-- ============================================
-- Complete RLS policy setup for creators, printers, and related tables
--
-- ⚠️ IMPORTANT: This script ONLY creates permissions (policies)
--    It does NOT:
--    - Modify table structure
--    - Add/remove columns
--    - Change data types
--    - Modify constraints
--    - Delete or modify data
--
-- ✅ Safe to run - only affects creators and printers tables
-- ✅ Does NOT touch prompt_packs, prompt_templates, or occasions tables
-- ✅ Won't break your main app

-- ============================================
-- CREATORS TABLE POLICIES
-- ============================================
ALTER TABLE creators ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can create their own creator profile" ON creators;
DROP POLICY IF EXISTS "Users can view their own creator profile" ON creators;
DROP POLICY IF EXISTS "Users can update their own creator profile" ON creators;
DROP POLICY IF EXISTS "Admins can view all creator profiles" ON creators;
DROP POLICY IF EXISTS "Admins can update creator profiles" ON creators;

-- Allow users to insert their own creator profile
CREATE POLICY "Users can create their own creator profile" ON creators
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND auth.role() = 'authenticated'
  );

-- Allow users to view their own creator profile
CREATE POLICY "Users can view their own creator profile" ON creators
  FOR SELECT
  USING (
    auth.uid() = user_id
  );

-- Allow users to update their own creator profile
CREATE POLICY "Users can update their own creator profile" ON creators
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow admins to view all creator profiles (if profiles table has role column)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'role'
  ) THEN
    EXECUTE 'CREATE POLICY "Admins can view all creator profiles" ON creators
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = ''admin''
        )
      )';
    
    EXECUTE 'CREATE POLICY "Admins can update creator profiles" ON creators
      FOR UPDATE
      USING (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = ''admin''
        )
      )';
  ELSE
    -- If no profiles table or role column, allow all authenticated users to view (simpler for now)
    EXECUTE 'CREATE POLICY "Authenticated users can view all creator profiles" ON creators
      FOR SELECT
      USING (auth.role() = ''authenticated'')';
  END IF;
END $$;

-- ============================================
-- PRINTERS TABLE POLICIES
-- ============================================
ALTER TABLE printers ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can create their own printer profile" ON printers;
DROP POLICY IF EXISTS "Users can view their own printer profile" ON printers;
DROP POLICY IF EXISTS "Users can update their own printer profile" ON printers;
DROP POLICY IF EXISTS "Admins can view all printer profiles" ON printers;
DROP POLICY IF EXISTS "Admins can update printer profiles" ON printers;

-- Allow users to insert their own printer profile
CREATE POLICY "Users can create their own printer profile" ON printers
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND auth.role() = 'authenticated'
  );

-- Allow users to view their own printer profile
CREATE POLICY "Users can view their own printer profile" ON printers
  FOR SELECT
  USING (
    auth.uid() = user_id
  );

-- Allow users to update their own printer profile
CREATE POLICY "Users can update their own printer profile" ON printers
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow admins to view all printer profiles (if profiles table has role column)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'role'
  ) THEN
    EXECUTE 'CREATE POLICY "Admins can view all printer profiles" ON printers
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = ''admin''
        )
      )';
    
    EXECUTE 'CREATE POLICY "Admins can update printer profiles" ON printers
      FOR UPDATE
      USING (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = ''admin''
        )
      )';
  ELSE
    -- If no profiles table or role column, allow all authenticated users to view
    EXECUTE 'CREATE POLICY "Authenticated users can view all printer profiles" ON printers
      FOR SELECT
      USING (auth.role() = ''authenticated'')';
  END IF;
END $$;

-- ============================================
-- VERIFY POLICIES
-- ============================================
SELECT 
  'Creators Policies' as table_name,
  policyname,
  cmd as operation
FROM pg_policies
WHERE tablename = 'creators'
ORDER BY policyname;

SELECT 
  'Printers Policies' as table_name,
  policyname,
  cmd as operation
FROM pg_policies
WHERE tablename = 'printers'
ORDER BY policyname;

-- ============================================
-- NOTES
-- ============================================
-- The trigger function runs as SECURITY DEFINER, so it bypasses RLS
-- These policies are for frontend direct access
-- Users can only create/update their own profiles
-- Admins (if profiles.role = 'admin') can view and update all profiles

