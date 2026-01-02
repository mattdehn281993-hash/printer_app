-- ============================================
-- ADD DESCRIPTION COLUMN TO PROMPT_PACKS
-- ============================================
-- This migration adds the optional 'description' column to prompt_packs table
-- The column is nullable (optional) and can store up to 1000 characters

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
    
    -- Add comment for documentation
    COMMENT ON COLUMN prompt_packs.description IS 'Optional description of the prompt pack (max 1000 characters)';
    
    RAISE NOTICE 'Added description column to prompt_packs table';
  ELSE
    RAISE NOTICE 'description column already exists in prompt_packs table';
  END IF;
END $$;

-- Verify the column was added
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_packs' 
  AND column_name = 'description';

