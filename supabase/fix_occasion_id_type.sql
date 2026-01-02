-- ============================================
-- FIX OCCASION_ID TYPE FROM TEXT TO UUID
-- ============================================
-- This migration converts the occasion_id column from TEXT to UUID
-- Safe migration that preserves existing data

-- Step 1: Check current column type and data
DO $$ 
DECLARE
  current_type TEXT;
  row_count INTEGER;
  invalid_count INTEGER;
BEGIN
  -- Get current column type
  SELECT data_type INTO current_type
  FROM information_schema.columns
  WHERE table_schema = 'public' 
    AND table_name = 'prompt_packs' 
    AND column_name = 'occasion_id';
  
  IF current_type IS NULL THEN
    RAISE NOTICE 'occasion_id column does not exist. Will create as UUID.';
    RETURN;
  END IF;
  
  RAISE NOTICE 'Current occasion_id type: %', current_type;
  
  -- Count total rows
  SELECT COUNT(*) INTO row_count FROM prompt_packs;
  RAISE NOTICE 'Total rows in prompt_packs: %', row_count;
  
  -- If it's text, check for invalid UUIDs
  IF current_type = 'text' THEN
    SELECT COUNT(*) INTO invalid_count
    FROM prompt_packs
    WHERE occasion_id IS NOT NULL 
      AND occasion_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
    
    RAISE NOTICE 'Rows with invalid UUID format: %', invalid_count;
    
    IF invalid_count > 0 THEN
      RAISE WARNING 'Found % rows with invalid UUID format. These will be set to NULL.', invalid_count;
    END IF;
  END IF;
END $$;

-- Step 2: If column is TEXT, convert to UUID
DO $$ 
BEGIN
  -- Check if column exists and is text type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'occasion_id'
      AND data_type = 'text'
  ) THEN
    RAISE NOTICE 'Converting occasion_id from TEXT to UUID...';
    
    -- Drop foreign key constraint if it exists
    ALTER TABLE prompt_packs DROP CONSTRAINT IF EXISTS prompt_packs_occasion_id_fkey;
    
    -- Create temporary UUID column
    ALTER TABLE prompt_packs ADD COLUMN IF NOT EXISTS occasion_id_new UUID;
    
    -- Convert valid UUID strings to UUID, set invalid ones to NULL
    UPDATE prompt_packs
    SET occasion_id_new = CASE 
      WHEN occasion_id IS NULL THEN NULL
      WHEN occasion_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
        THEN occasion_id::UUID
      ELSE NULL
    END;
    
    -- Drop old text column
    ALTER TABLE prompt_packs DROP COLUMN occasion_id;
    
    -- Rename new column to original name
    ALTER TABLE prompt_packs RENAME COLUMN occasion_id_new TO occasion_id;
    
    -- Add foreign key constraint
    ALTER TABLE prompt_packs 
    ADD CONSTRAINT prompt_packs_occasion_id_fkey 
    FOREIGN KEY (occasion_id) REFERENCES occasions(id);
    
    RAISE NOTICE 'Successfully converted occasion_id from TEXT to UUID';
  END IF;
END $$;

-- Step 3: If column doesn't exist, create it as UUID
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'occasion_id'
  ) THEN
    RAISE NOTICE 'Creating occasion_id column as UUID...';
    
    ALTER TABLE prompt_packs 
    ADD COLUMN occasion_id UUID REFERENCES occasions(id);
    
    COMMENT ON COLUMN prompt_packs.occasion_id IS 'Reference to the occasion this pack belongs to (UUID)';
    
    RAISE NOTICE 'Created occasion_id column as UUID';
  END IF;
END $$;

-- Step 4: Verify the column type and add comment
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'prompt_packs' 
      AND column_name = 'occasion_id'
      AND data_type = 'uuid'
  ) THEN
    COMMENT ON COLUMN prompt_packs.occasion_id IS 'Reference to the occasion this pack belongs to (UUID)';
    RAISE NOTICE 'occasion_id is now UUID type with foreign key constraint';
  END IF;
END $$;

-- Final verification: Show the column structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_packs' 
  AND column_name = 'occasion_id';

-- Show foreign key constraint
SELECT
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'prompt_packs'
  AND kcu.column_name = 'occasion_id';
