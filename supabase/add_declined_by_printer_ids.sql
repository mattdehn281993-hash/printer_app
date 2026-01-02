-- ============================================
-- ADD declined_by_printer_ids COLUMN TO wall_art_orders
-- ============================================
-- This column tracks which printers have declined a job
-- so they don't see it again in their available jobs list

-- Add declined_by_printer_ids column if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'wall_art_orders' 
      AND column_name = 'declined_by_printer_ids'
  ) THEN
    ALTER TABLE wall_art_orders 
    ADD COLUMN declined_by_printer_ids TEXT[] DEFAULT '{}';
    
    COMMENT ON COLUMN wall_art_orders.declined_by_printer_ids IS 'Array of printer IDs who have declined this job. Prevents declined jobs from showing in their available jobs list.';
  END IF;
END $$;

-- Add index for faster filtering (optional, but recommended)
CREATE INDEX IF NOT EXISTS idx_wall_art_orders_declined_by_printer_ids 
ON wall_art_orders USING GIN(declined_by_printer_ids)
WHERE declined_by_printer_ids IS NOT NULL AND array_length(declined_by_printer_ids, 1) > 0;

-- Verify column was added
SELECT 
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'wall_art_orders' 
  AND column_name = 'declined_by_printer_ids';

