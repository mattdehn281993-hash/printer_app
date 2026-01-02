-- Add timestamp columns to wall_art_orders table for tracking status changes
-- Run this in Supabase SQL Editor if you want to track when jobs were printed, shipped, or delivered

ALTER TABLE wall_art_orders 
ADD COLUMN IF NOT EXISTS printed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

-- Add comments for documentation
COMMENT ON COLUMN wall_art_orders.printed_at IS 'Timestamp when job was marked as printed';
COMMENT ON COLUMN wall_art_orders.shipped_at IS 'Timestamp when job was marked as shipped';
COMMENT ON COLUMN wall_art_orders.delivered_at IS 'Timestamp when job was marked as delivered';

