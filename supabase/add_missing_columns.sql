-- ============================================
-- ADD MISSING COLUMNS TO wall_art_orders
-- ============================================
-- Run this ONLY if columns are missing
-- Check first with: supabase/check_missing_columns.sql

-- Add price_naira if missing (for pricing)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'wall_art_orders' AND column_name = 'price_naira'
  ) THEN
    ALTER TABLE wall_art_orders 
    ADD COLUMN price_naira DECIMAL(10,2) 
    GENERATED ALWAYS AS (credits_used * 700) STORED; -- Auto-calculate from credits
    
    COMMENT ON COLUMN wall_art_orders.price_naira IS 'Price in Naira, calculated from credits_used (700 naira per credit)';
  END IF;
END $$;

-- Add preview_image_url if missing (for job preview)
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

-- Add artwork_name if missing (for job display)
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

-- Add index on accepted_by_printer_id if missing
CREATE INDEX IF NOT EXISTS idx_wall_art_orders_printer_id 
ON wall_art_orders(accepted_by_printer_id);

