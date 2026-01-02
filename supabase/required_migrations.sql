-- ============================================
-- REQUIRED DATABASE MIGRATIONS
-- ============================================
-- Run these in Supabase SQL Editor if tables/columns are missing
-- Check your database first using inspect_database.sql

-- ============================================
-- 1. Ensure creators table has required columns
-- ============================================
-- Run this only if columns are missing

-- Add user_id if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'creators' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE creators ADD COLUMN user_id UUID REFERENCES auth.users(id);
  END IF;
END $$;

-- Add approval_status if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'creators' AND column_name = 'approval_status'
  ) THEN
    ALTER TABLE creators ADD COLUMN approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected'));
  END IF;
END $$;

-- Add is_approved if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'creators' AND column_name = 'is_approved'
  ) THEN
    ALTER TABLE creators ADD COLUMN is_approved BOOLEAN DEFAULT false;
  END IF;
END $$;

-- ============================================
-- 2. Ensure printers table has required columns
-- ============================================

-- Add user_id if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'printers' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE printers ADD COLUMN user_id UUID REFERENCES auth.users(id);
  END IF;
END $$;

-- Add cities_served if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'printers' AND column_name = 'cities_served'
  ) THEN
    ALTER TABLE printers ADD COLUMN cities_served TEXT[] DEFAULT ARRAY[]::TEXT[];
  END IF;
END $$;

-- Add print_sizes if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'printers' AND column_name = 'print_sizes'
  ) THEN
    ALTER TABLE printers ADD COLUMN print_sizes TEXT[] DEFAULT ARRAY[]::TEXT[];
  END IF;
END $$;

-- Add base_price_per_sqft if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'printers' AND column_name = 'base_price_per_sqft'
  ) THEN
    ALTER TABLE printers ADD COLUMN base_price_per_sqft DECIMAL(10,2) DEFAULT 0;
  END IF;
END $$;

-- Add offers if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'printers' AND column_name = 'offers'
  ) THEN
    ALTER TABLE printers ADD COLUMN offers TEXT DEFAULT '';
  END IF;
END $$;

-- ============================================
-- 3. Ensure prompt_packs table has required columns
-- ============================================

-- Add creator_id if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'prompt_packs' AND column_name = 'creator_id'
  ) THEN
    ALTER TABLE prompt_packs ADD COLUMN creator_id UUID REFERENCES creators(id);
  END IF;
END $$;

-- Add created_by if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'prompt_packs' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE prompt_packs ADD COLUMN created_by TEXT DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator'));
  END IF;
END $$;

-- Add template_count if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'prompt_packs' AND column_name = 'template_count'
  ) THEN
    ALTER TABLE prompt_packs ADD COLUMN template_count INTEGER DEFAULT 0;
  END IF;
END $$;

-- Add description if missing (optional field)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'description'
  ) THEN
    ALTER TABLE prompt_packs ADD COLUMN description TEXT;
    COMMENT ON COLUMN prompt_packs.description IS 'Optional description of the prompt pack';
  END IF;
END $$;

-- Add gender if missing (required field)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'gender'
  ) THEN
    ALTER TABLE prompt_packs ADD COLUMN gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'unisex'));
    COMMENT ON COLUMN prompt_packs.gender IS 'Gender target for the prompt pack: male, female, or unisex';
  END IF;
END $$;

-- Add occasion_id if missing (required field)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'occasion_id'
  ) THEN
    ALTER TABLE prompt_packs ADD COLUMN occasion_id UUID REFERENCES occasions(id);
    COMMENT ON COLUMN prompt_packs.occasion_id IS 'Reference to the occasion this pack belongs to';
  END IF;
END $$;

-- ============================================
-- 4. Ensure prompt_templates table has required columns
-- ============================================

-- Add creator_id if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'prompt_templates' AND column_name = 'creator_id'
  ) THEN
    ALTER TABLE prompt_templates ADD COLUMN creator_id UUID REFERENCES creators(id);
  END IF;
END $$;

-- Add created_by if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'prompt_templates' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE prompt_templates ADD COLUMN created_by TEXT DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator'));
  END IF;
END $$;

-- ============================================
-- 5. Ensure wall_art_orders table has required columns
-- ============================================

-- Add accepted_by_printer_id if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'wall_art_orders' AND column_name = 'accepted_by_printer_id'
  ) THEN
    ALTER TABLE wall_art_orders ADD COLUMN accepted_by_printer_id UUID REFERENCES printers(id);
  END IF;
END $$;

-- Ensure status enum includes required values
-- Note: This might require recreating the enum if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'order_status_enum'
  ) THEN
    CREATE TYPE order_status_enum AS ENUM (
      'pending_acceptance',
      'accepted',
      'printed',
      'shipped',
      'delivered'
    );
    
    -- If status column exists as text, you may need to convert it
    -- This is a simplified version - adjust based on your actual schema
  END IF;
END $$;

-- ============================================
-- 6. Create template-images storage bucket (if needed)
-- ============================================
-- Note: This needs to be done in Supabase Dashboard > Storage
-- Or via API, but SQL can't create buckets directly
-- Go to Storage > Create Bucket > Name: template-images > Public: Yes

-- ============================================
-- 7. Create indexes for performance
-- ============================================

-- Index on creators.user_id
CREATE INDEX IF NOT EXISTS idx_creators_user_id ON creators(user_id);

-- Index on printers.user_id
CREATE INDEX IF NOT EXISTS idx_printers_user_id ON printers(user_id);

-- Index on prompt_packs.creator_id
CREATE INDEX IF NOT EXISTS idx_prompt_packs_creator_id ON prompt_packs(creator_id);

-- Index on prompt_templates.creator_id
CREATE INDEX IF NOT EXISTS idx_prompt_templates_creator_id ON prompt_templates(creator_id);

-- Index on prompt_templates.prompt_pack_id
CREATE INDEX IF NOT EXISTS idx_prompt_templates_pack_id ON prompt_templates(prompt_pack_id);

-- Index on wall_art_orders.status
CREATE INDEX IF NOT EXISTS idx_wall_art_orders_status ON wall_art_orders(status);

-- Index on wall_art_orders.accepted_by_printer_id
CREATE INDEX IF NOT EXISTS idx_wall_art_orders_printer_id ON wall_art_orders(accepted_by_printer_id);

-- Index on wall_art_orders.delivery_city
CREATE INDEX IF NOT EXISTS idx_wall_art_orders_city ON wall_art_orders(delivery_city);

