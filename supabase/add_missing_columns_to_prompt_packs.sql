-- ============================================
-- ADD MISSING COLUMNS TO PROMPT_PACKS TABLE
-- ============================================
-- This migration adds all missing columns that are expected by the application
-- Based on the error: gender and description columns are missing

-- Add gender column if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'gender'
  ) THEN
    ALTER TABLE prompt_packs 
    ADD COLUMN gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'unisex'));
    
    COMMENT ON COLUMN prompt_packs.gender IS 'Gender target for the prompt pack: male, female, or unisex';
    
    RAISE NOTICE 'Added gender column to prompt_packs table';
  ELSE
    RAISE NOTICE 'gender column already exists in prompt_packs table';
  END IF;
END $$;

-- Add description column if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'description'
  ) THEN
    ALTER TABLE prompt_packs 
    ADD COLUMN description TEXT;
    
    COMMENT ON COLUMN prompt_packs.description IS 'Optional description of the prompt pack';
    
    RAISE NOTICE 'Added description column to prompt_packs table';
  ELSE
    RAISE NOTICE 'description column already exists in prompt_packs table';
  END IF;
END $$;

-- Add occasion_id if missing (if not already added by other migrations)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'occasion_id'
  ) THEN
    ALTER TABLE prompt_packs 
    ADD COLUMN occasion_id UUID REFERENCES occasions(id);
    
    COMMENT ON COLUMN prompt_packs.occasion_id IS 'Reference to the occasion this pack belongs to';
    
    RAISE NOTICE 'Added occasion_id column to prompt_packs table';
  ELSE
    RAISE NOTICE 'occasion_id column already exists in prompt_packs table';
  END IF;
END $$;

-- Verify all columns were added
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_packs' 
  AND column_name IN ('gender', 'description', 'occasion_id', 'creator_id', 'created_by', 'template_count')
ORDER BY column_name;

