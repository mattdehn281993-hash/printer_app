# Quick Check: Prompt Tables Structure

## 📋 SQL Queries to Check Table Structures

### Option 1: Run Complete Check Script
**File: `supabase/check_prompt_tables_structure.sql`**

This script checks:
- ✅ `prompt_packs` table structure
- ✅ `prompt_templates` table structure
- ✅ `occasions` table structure
- ✅ RLS status on these tables
- ✅ Existing RLS policies
- ✅ Foreign key constraints

### Option 2: Individual Queries

#### Check prompt_packs table:
```sql
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default,
  ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_packs'
ORDER BY ordinal_position;
```

#### Check prompt_templates table:
```sql
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default,
  ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'prompt_templates'
ORDER BY ordinal_position;
```

#### Check occasions table:
```sql
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable,
  column_default,
  ordinal_position
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'occasions'
ORDER BY ordinal_position;
```

## 🔍 What to Look For

### For prompt_packs:
- `id` column (uuid or serial?)
- `creator_id` column (references creators table?)
- `name` column
- `occasion_id` column (references occasions table?)
- `gender` column
- `template_count` column
- `created_at` column
- Other columns?

### For prompt_templates:
- `id` column (uuid or serial?)
- `prompt_pack_id` column (references prompt_packs table?)
- `name` column
- `base_prompt` column
- `props` column (jsonb or text?)
- `category` column
- `gender` column
- `image_url` or `sample_image_url` column
- `created_at` column
- Other columns?

### For occasions:
- `id` column (uuid or serial?)
- `name` column
- `description` column (if exists)
- Other columns?

## 📊 After Running the Queries

**Share the results with me and I'll:**
1. ✅ Create safe RLS policies for these tables
2. ✅ Ensure creators and admins can insert/update/delete
3. ✅ Ensure policies don't break your main app
4. ✅ Match the exact table structure

## 🎯 Next Steps

1. **Run the check script** in Supabase SQL Editor
2. **Share the results** with me
3. **I'll create safe RLS policies** that match your table structure
4. **Test** to ensure everything works

---

**Run the script and share the results!** 🚀

