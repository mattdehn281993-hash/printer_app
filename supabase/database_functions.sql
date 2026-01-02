-- ============================================
-- SUPABASE DATABASE FUNCTIONS
-- ============================================
-- Run these in Supabase SQL Editor

-- ============================================
-- 1. Function to increment template count
-- ============================================
CREATE OR REPLACE FUNCTION increment_template_count(pack_id UUID)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE prompt_packs
  SET template_count = COALESCE(template_count, 0) + 1
  WHERE id = pack_id;
END;
$$;

-- ============================================
-- 2. Function to decrement template count
-- ============================================
CREATE OR REPLACE FUNCTION decrement_template_count(pack_id UUID)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE prompt_packs
  SET template_count = GREATEST(COALESCE(template_count, 0) - 1, 0)
  WHERE id = pack_id;
END;
$$;

-- ============================================
-- 3. Function to accept print job (with race condition handling)
-- ============================================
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
    updated_at = NOW()
  WHERE id = v_job_id;

  -- Return success
  RETURN QUERY SELECT true, v_job_id, v_job_record.job_id;
END;
$$;

-- ============================================
-- 4. Grant execute permissions
-- ============================================
GRANT EXECUTE ON FUNCTION increment_template_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION decrement_template_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION accept_print_job(TEXT, UUID) TO authenticated;

