-- ============================================
-- SETUP RLS POLICIES FOR PROMPT TABLES
-- ============================================
-- RLS policies for prompt_packs, prompt_templates, and occasions
--
-- ⚠️ IMPORTANT: This script ONLY creates permissions (policies)
--    It does NOT modify table structure, columns, or data
--
-- Based on actual table structure:
-- - prompt_packs: id, name, occasion_id, creator_id, created_by, created_at
-- - prompt_templates: id, name, prompt_pack_id, category, gender, base_prompt, 
--                     props, sample_image_url, preview_image_url, creator_id, 
--                     created_by, created_at
-- - occasions: id, name, created_at, updated_at

-- ============================================
-- PROMPT_PACKS TABLE POLICIES
-- ============================================

-- Enable RLS on prompt_packs
ALTER TABLE prompt_packs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Creators can view their own packs" ON prompt_packs;
DROP POLICY IF EXISTS "Creators can insert their own packs" ON prompt_packs;
DROP POLICY IF EXISTS "Creators can update their own packs" ON prompt_packs;
DROP POLICY IF EXISTS "Creators can delete their own packs" ON prompt_packs;
DROP POLICY IF EXISTS "Admins can view all packs" ON prompt_packs;
DROP POLICY IF EXISTS "Admins can insert packs" ON prompt_packs;
DROP POLICY IF EXISTS "Admins can update all packs" ON prompt_packs;
DROP POLICY IF EXISTS "Admins can delete all packs" ON prompt_packs;
DROP POLICY IF EXISTS "Public can view packs" ON prompt_packs;

-- Policy: Creators can view their own packs
CREATE POLICY "Creators can view their own packs" ON prompt_packs
  FOR SELECT
  USING (
    -- Creator can view their own packs
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    -- Admins can view all packs (checked separately, but included here for efficiency)
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Creators can insert their own packs
CREATE POLICY "Creators can insert their own packs" ON prompt_packs
  FOR INSERT
  WITH CHECK (
    -- Must be authenticated
    auth.role() = 'authenticated'
    AND (
      -- Creator inserting their own pack (creator_id must match)
      creator_id IN (
        SELECT id FROM creators WHERE user_id = auth.uid()
      )
      OR
      -- Admin inserting pack
      EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
      )
    )
  );

-- Policy: Creators can update their own packs
CREATE POLICY "Creators can update their own packs" ON prompt_packs
  FOR UPDATE
  USING (
    -- Creator can update their own packs
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    -- Admins can update all packs
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    -- Same conditions for the new row
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Creators can delete their own packs
CREATE POLICY "Creators can delete their own packs" ON prompt_packs
  FOR DELETE
  USING (
    -- Creator can delete their own packs
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    -- Admins can delete all packs
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can view all packs (redundant but explicit)
CREATE POLICY "Admins can view all packs" ON prompt_packs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Public can view all packs (if you want packs to be publicly readable)
-- Uncomment this if you want unauthenticated users to view packs
-- CREATE POLICY "Public can view packs" ON prompt_packs
--   FOR SELECT
--   USING (true);

-- ============================================
-- PROMPT_TEMPLATES TABLE POLICIES
-- ============================================

-- Enable RLS on prompt_templates
ALTER TABLE prompt_templates ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Creators can view their own templates" ON prompt_templates;
DROP POLICY IF EXISTS "Creators can insert their own templates" ON prompt_templates;
DROP POLICY IF EXISTS "Creators can update their own templates" ON prompt_templates;
DROP POLICY IF EXISTS "Creators can delete their own templates" ON prompt_templates;
DROP POLICY IF EXISTS "Admins can view all templates" ON prompt_templates;
DROP POLICY IF EXISTS "Admins can insert templates" ON prompt_templates;
DROP POLICY IF EXISTS "Admins can update all templates" ON prompt_templates;
DROP POLICY IF EXISTS "Admins can delete all templates" ON prompt_templates;
DROP POLICY IF EXISTS "Public can view templates" ON prompt_templates;

-- Policy: Creators can view their own templates
CREATE POLICY "Creators can view their own templates" ON prompt_templates
  FOR SELECT
  USING (
    -- Creator can view their own templates
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    -- Admins can view all templates
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Creators can insert their own templates
CREATE POLICY "Creators can insert their own templates" ON prompt_templates
  FOR INSERT
  WITH CHECK (
    -- Must be authenticated
    auth.role() = 'authenticated'
    AND (
      -- Creator inserting their own template
      (
        creator_id IN (
          SELECT id FROM creators WHERE user_id = auth.uid()
        )
        AND
        -- Template must belong to a pack owned by the creator
        (
          prompt_pack_id IN (
            SELECT id FROM prompt_packs
            WHERE creator_id IN (
              SELECT id FROM creators WHERE user_id = auth.uid()
            )
          )
          OR
          -- Allow if pack doesn't exist yet (for initial creation)
          prompt_pack_id IS NULL
        )
      )
      OR
      -- Admin inserting template
      EXISTS (
        SELECT 1 FROM profiles
        WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
      )
    )
  );

-- Policy: Creators can update their own templates
CREATE POLICY "Creators can update their own templates" ON prompt_templates
  FOR UPDATE
  USING (
    -- Creator can update their own templates
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    -- Admins can update all templates
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    -- Same conditions for the new row
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Creators can delete their own templates
CREATE POLICY "Creators can delete their own templates" ON prompt_templates
  FOR DELETE
  USING (
    -- Creator can delete their own templates
    creator_id IN (
      SELECT id FROM creators WHERE user_id = auth.uid()
    )
    OR
    -- Admins can delete all templates
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can view all templates (redundant but explicit)
CREATE POLICY "Admins can view all templates" ON prompt_templates
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Public can view all templates (if you want templates to be publicly readable)
-- Uncomment this if you want unauthenticated users to view templates
-- CREATE POLICY "Public can view templates" ON prompt_templates
--   FOR SELECT
--   USING (true);

-- ============================================
-- OCCASIONS TABLE POLICIES
-- ============================================

-- Enable RLS on occasions
ALTER TABLE occasions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Everyone can view occasions" ON occasions;
DROP POLICY IF EXISTS "Admins can insert occasions" ON occasions;
DROP POLICY IF EXISTS "Admins can update occasions" ON occasions;
DROP POLICY IF EXISTS "Admins can delete occasions" ON occasions;
DROP POLICY IF EXISTS "Creators can view occasions" ON occasions;

-- Policy: Everyone can view occasions (public read access)
CREATE POLICY "Everyone can view occasions" ON occasions
  FOR SELECT
  USING (true);

-- Policy: Admins can insert occasions
CREATE POLICY "Admins can insert occasions" ON occasions
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can update occasions
CREATE POLICY "Admins can update occasions" ON occasions
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can delete occasions
CREATE POLICY "Admins can delete occasions" ON occasions
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Creators can view occasions (redundant but explicit for authenticated users)
CREATE POLICY "Creators can view occasions" ON occasions
  FOR SELECT
  USING (
    auth.role() = 'authenticated'
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- ============================================
-- VERIFY POLICIES
-- ============================================

SELECT 
  'prompt_packs Policies' as table_name,
  policyname,
  cmd as operation
FROM pg_policies
WHERE tablename = 'prompt_packs'
ORDER BY policyname;

SELECT 
  'prompt_templates Policies' as table_name,
  policyname,
  cmd as operation
FROM pg_policies
WHERE tablename = 'prompt_templates'
ORDER BY policyname;

SELECT 
  'occasions Policies' as table_name,
  policyname,
  cmd as operation
FROM pg_policies
WHERE tablename = 'occasions'
ORDER BY policyname;

-- ============================================
-- NOTES
-- ============================================
-- 1. Creators can only manage their own packs and templates
-- 2. Admins can manage all packs and templates
-- 3. Occasions are publicly readable, but only admins can modify them
-- 4. Templates must belong to packs owned by the creator (enforced in INSERT policy)
-- 5. Policies work with the existing table structure - no modifications needed
-- 6. The main app (using service role) can bypass RLS and insert/update/delete as needed

