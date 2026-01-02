# Fix Missing Columns in prompt_packs Table

## Problem
The `prompt_packs` table is missing required columns (`gender`, `description`, `occasion_id`) that the application expects. This causes errors when trying to create packs.

## Solution

### Step 1: Check Current Table Structure

Run this query in Supabase SQL Editor to see what columns exist:

```sql
-- File: supabase/check_prompt_packs_structure.sql
```

This will show you:
- All existing columns
- Which required columns are missing (marked with ❌)

### Step 2: Add Missing Columns

**Option A: Run the comprehensive migration**
```sql
-- File: supabase/add_missing_columns_to_prompt_packs.sql
```

**Option B: Run the updated required_migrations.sql**
```sql
-- File: supabase/required_migrations.sql
```

Both will add:
- ✅ `gender` - VARCHAR(20) with CHECK constraint (male, female, unisex)
- ✅ `description` - TEXT (optional)
- ✅ `occasion_id` - UUID reference to occasions table
- ✅ `creator_id` - UUID reference to creators table (if missing)
- ✅ `created_by` - TEXT (admin/creator) (if missing)
- ✅ `template_count` - INTEGER (if missing)

### Step 3: Verify Columns Were Added

After running the migration, verify with:

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_packs'
ORDER BY column_name;
```

## Why This Happened

The table structure in your database doesn't match what the application code expects. This can happen if:
1. The table was created manually without all columns
2. Migrations weren't run in order
3. The table structure differs between environments

## Expected Table Structure

The `prompt_packs` table should have these columns:

```sql
CREATE TABLE prompt_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  description TEXT,                    -- Optional
  occasion_id UUID REFERENCES occasions(id),  -- Required
  gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'unisex')),  -- Required
  creator_id UUID REFERENCES creators(id),
  created_by TEXT DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator')),
  template_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## After Running Migration

Once the columns are added, try creating a pack again. The error should be resolved.

## If Other App Works

If the other app works fine, it might be:
1. Using Edge Functions (which handle schema differences)
2. Using a different table structure
3. Using different column names

Check what the other app is actually sending to the database to compare.

