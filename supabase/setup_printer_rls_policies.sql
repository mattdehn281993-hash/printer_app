-- ============================================
-- SETUP RLS POLICIES FOR PRINTERS TABLE
-- ============================================
-- Allow users to create and manage their own printer profile

-- Enable RLS on printers table (if not already enabled)
ALTER TABLE printers ENABLE ROW LEVEL SECURITY;

-- Policy: Allow users to insert their own printer profile
CREATE POLICY "Users can create their own printer profile" ON printers
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND auth.role() = 'authenticated'
  );

-- Policy: Allow users to view their own printer profile
CREATE POLICY "Users can view their own printer profile" ON printers
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR auth.role() = 'authenticated'  -- Allow any authenticated user to view (for admin, etc.)
  );

-- Policy: Allow users to update their own printer profile
CREATE POLICY "Users can update their own printer profile" ON printers
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Allow admins to view all printer profiles
CREATE POLICY "Admins can view all printer profiles" ON printers
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Allow admins to update printer profiles (for approval)
CREATE POLICY "Admins can update printer profiles" ON printers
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
WHERE tablename = 'printers'
ORDER BY policyname;

