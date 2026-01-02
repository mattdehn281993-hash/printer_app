-- ============================================
-- SETUP RLS POLICIES FOR CREATORS TABLE
-- ============================================
-- Allow users to create and manage their own creator profile

-- Enable RLS on creators table (if not already enabled)
ALTER TABLE creators ENABLE ROW LEVEL SECURITY;

-- Policy: Allow users to insert their own creator profile
-- This allows the frontend fallback to work, and also allows users to create their profile after signup
CREATE POLICY "Users can create their own creator profile" ON creators
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND auth.role() = 'authenticated'
  );

-- Policy: Allow users to view their own creator profile
CREATE POLICY "Users can view their own creator profile" ON creators
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR auth.role() = 'authenticated'  -- Allow any authenticated user to view (for admin, etc.)
  );

-- Policy: Allow users to update their own creator profile
CREATE POLICY "Users can update their own creator profile" ON creators
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Allow admins to view all creator profiles
-- (Assuming admins are identified by role in profiles table)
CREATE POLICY "Admins can view all creator profiles" ON creators
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Allow admins to update creator profiles (for approval)
CREATE POLICY "Admins can update creator profiles" ON creators
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Verify policies were created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'creators'
ORDER BY policyname;

