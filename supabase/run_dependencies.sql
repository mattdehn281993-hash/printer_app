-- ============================================
-- COMPLETE DEPENDENCY SETUP & VERIFICATION
-- ============================================
-- Run this entire script in Supabase SQL Editor
-- It will check and create all required dependencies

-- ============================================
-- 1. CHECK & CREATE DATABASE FUNCTIONS
-- ============================================

-- Function 1: Increment template count
CREATE OR REPLACE FUNCTION increment_template_count(pack_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE prompt_packs
  SET template_count = COALESCE(template_count, 0) + 1
  WHERE id = pack_id;
END;
$$;

-- Function 2: Decrement template count
CREATE OR REPLACE FUNCTION decrement_template_count(pack_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE prompt_packs
  SET template_count = GREATEST(COALESCE(template_count, 0) - 1, 0)
  WHERE id = pack_id;
END;
$$;

-- Function 3: Accept print job (with race condition handling)
CREATE OR REPLACE FUNCTION accept_print_job(
  p_job_id TEXT,
  p_printer_id UUID
)
RETURNS TABLE(
  success BOOLEAN,
  id UUID,
  job_id TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_job_id UUID;
  v_job_record RECORD;
BEGIN
  -- Find job by job_id (not UUID)
  SELECT id INTO v_job_id
  FROM wall_art_orders
  WHERE job_id = p_job_id;

  IF v_job_id IS NULL THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::TEXT;
    RETURN;
  END IF;

  -- Lock the row and check status
  SELECT * INTO v_job_record
  FROM wall_art_orders
  WHERE id = v_job_id
  FOR UPDATE;

  -- Check if job is still available
  IF v_job_record.status != 'pending_acceptance' OR v_job_record.accepted_by_printer_id IS NOT NULL THEN
    RETURN QUERY SELECT false, NULL::UUID, NULL::TEXT;
    RETURN;
  END IF;

  -- Update job
  UPDATE wall_art_orders
  SET 
    status = 'accepted',
    accepted_by_printer_id = p_printer_id,
    acceptance_timestamp = NOW(),
    updated_at = NOW()
  WHERE id = v_job_id;

  -- Return success
  RETURN QUERY SELECT true, v_job_id, v_job_record.job_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION increment_template_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION decrement_template_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION accept_print_job(TEXT, UUID) TO authenticated;

-- ============================================
-- 2. CHECK & ADD MISSING COLUMNS
-- ============================================

-- Add price_naira if missing (calculated column)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'wall_art_orders' AND column_name = 'price_naira'
  ) THEN
    ALTER TABLE wall_art_orders 
    ADD COLUMN price_naira DECIMAL(10,2);
    
    -- Calculate from credits_used for existing records
    UPDATE wall_art_orders 
    SET price_naira = credits_used * 700 
    WHERE price_naira IS NULL;
    
    COMMENT ON COLUMN wall_art_orders.price_naira IS 'Price in Naira (700 naira per credit)';
  END IF;
END $$;

-- Add preview_image_url if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'wall_art_orders' AND column_name = 'preview_image_url'
  ) THEN
    ALTER TABLE wall_art_orders 
    ADD COLUMN preview_image_url TEXT;
    
    -- Set default to original_image_url for existing records
    UPDATE wall_art_orders 
    SET preview_image_url = original_image_url 
    WHERE preview_image_url IS NULL;
    
    COMMENT ON COLUMN wall_art_orders.preview_image_url IS 'Preview image URL for printer dashboard';
  END IF;
END $$;

-- Add artwork_name if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'wall_art_orders' AND column_name = 'artwork_name'
  ) THEN
    ALTER TABLE wall_art_orders 
    ADD COLUMN artwork_name VARCHAR(200);
    
    -- Set default to delivery_name for existing records
    UPDATE wall_art_orders 
    SET artwork_name = delivery_name 
    WHERE artwork_name IS NULL;
    
    COMMENT ON COLUMN wall_art_orders.artwork_name IS 'Name/title of the artwork';
  END IF;
END $$;

-- ============================================
-- 3. CHECK & CREATE INDEXES
-- ============================================

-- Index on accepted_by_printer_id for faster stats queries
CREATE INDEX IF NOT EXISTS idx_wall_art_orders_printer_id 
ON wall_art_orders(accepted_by_printer_id) 
WHERE accepted_by_printer_id IS NOT NULL;

-- Index on status for faster job filtering
CREATE INDEX IF NOT EXISTS idx_wall_art_orders_status_printer 
ON wall_art_orders(status, accepted_by_printer_id) 
WHERE status IN ('pending_acceptance', 'accepted', 'delivered');

-- ============================================
-- 4. VERIFY FOREIGN KEY RELATIONSHIPS
-- ============================================

-- Check if foreign keys exist (informational)
SELECT 
    'Foreign Key Check' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name LIKE '%prompt_packs_creator_id%' 
            AND constraint_type = 'FOREIGN KEY'
        ) THEN '✅ prompt_packs.creator_id → creators.id'
        ELSE '⚠️ prompt_packs.creator_id FK missing (optional)'
    END as prompt_packs_creator_fk,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name LIKE '%prompt_templates_pack_id%' 
            AND constraint_type = 'FOREIGN KEY'
        ) THEN '✅ prompt_templates.prompt_pack_id → prompt_packs.id'
        ELSE '⚠️ prompt_templates.prompt_pack_id FK missing (optional)'
    END as prompt_templates_pack_fk,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name LIKE '%prompt_templates_creator_id%' 
            AND constraint_type = 'FOREIGN KEY'
        ) THEN '✅ prompt_templates.creator_id → creators.id'
        ELSE '⚠️ prompt_templates.creator_id FK missing (optional)'
    END as prompt_templates_creator_fk;

-- ============================================
-- 5. VERIFY STORAGE BUCKET EXISTS
-- ============================================
-- Note: Storage buckets must be created via Supabase Dashboard or API
-- This is just a reminder comment

-- ============================================
-- 6. SUMMARY REPORT
-- ============================================

SELECT 
    '✅ Database Functions' as dependency_type,
    CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'increment_template_count') 
         THEN '✅ Created' ELSE '❌ Missing' END as increment_template_count,
    CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'decrement_template_count') 
         THEN '✅ Created' ELSE '❌ Missing' END as decrement_template_count,
    CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'accept_print_job') 
         THEN '✅ Created' ELSE '❌ Missing' END as accept_print_job
UNION ALL
SELECT 
    '✅ Table Columns' as dependency_type,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'price_naira') 
         THEN '✅ Exists' ELSE '❌ Missing' END,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'preview_image_url') 
         THEN '✅ Exists' ELSE '❌ Missing' END,
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wall_art_orders' AND column_name = 'artwork_name') 
         THEN '✅ Exists' ELSE '❌ Missing' END
UNION ALL
SELECT 
    '✅ Indexes' as dependency_type,
    CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_wall_art_orders_printer_id') 
         THEN '✅ Created' ELSE '❌ Missing' END,
    CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_wall_art_orders_status_printer') 
         THEN '✅ Created' ELSE '❌ Missing' END,
    'N/A' as col3;

-- ============================================
-- 7. NEXT STEPS REMINDER
-- ============================================
-- After running this script:
-- 1. Create storage bucket 'template-images' in Supabase Dashboard (Storage section)
-- 2. Set bucket to PUBLIC or configure RLS policies
-- 3. Deploy Edge Functions:
--    - supabase functions deploy portal-printers
--    - supabase functions deploy portal-creators
-- 4. Test endpoints

