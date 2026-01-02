# Debug Signup Issue - Table Structure Mismatch

## Problem

Getting `500 Internal Server Error` with "Database error saving new user" when signing up.

**Possible Causes:**
1. Table structure is different from what we expect
2. Required columns are missing or have different names
3. Constraints are different
4. Foreign key relationships are different
5. Trigger function is failing silently

## Solution

### Step 1: Check Actual Table Structure

**Run this in Supabase SQL Editor:**

```sql
-- Check creators table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'creators'
ORDER BY ordinal_position;

-- Check printers table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'printers'
ORDER BY ordinal_position;
```

### Step 2: Compare with Expected Structure

**Expected Creators Table:**
- `id` (UUID, PRIMARY KEY)
- `user_id` (UUID, references auth.users)
- `name` (VARCHAR, NOT NULL)
- `email` (VARCHAR, NOT NULL)
- `bio` (TEXT, nullable)
- `website_url` (TEXT, nullable) - **Note: website_url, not website**
- `approval_status` (VARCHAR, default 'pending')
- `is_approved` (BOOLEAN, default false)
- `created_at` (TIMESTAMPTZ, default NOW())
- `updated_at` (TIMESTAMPTZ, default NOW())

**Expected Printers Table:**
- `id` (UUID, PRIMARY KEY)
- `user_id` (UUID, references auth.users)
- `business_name` (VARCHAR, NOT NULL)
- `email` (VARCHAR, NOT NULL)
- `phone` (VARCHAR, nullable)
- `cities_served` (TEXT, nullable)
- `approval_status` (VARCHAR, default 'pending')
- `is_approved` (BOOLEAN, default false)
- `is_active` (BOOLEAN, default false)
- `created_at` (TIMESTAMPTZ, default NOW())
- `updated_at` (TIMESTAMPTZ, default NOW())

### Step 3: Check for Differences

**Common Issues:**
1. **Column name differences:**
   - `website` vs `website_url`
   - `user_id` might not exist
   - `approval_status` might be named differently

2. **Missing columns:**
   - `website_url` might not exist
   - `user_id` might not exist
   - `approval_status` might not exist

3. **Different constraints:**
   - `user_id` might be required (NOT NULL)
   - `name` might allow NULL
   - `email` might allow NULL

### Step 4: Run Flexible Fix Script

**Run `supabase/fix_signup_with_actual_structure.sql`** - This version:
- ✅ Checks what columns actually exist
- ✅ Handles missing columns gracefully
- ✅ Doesn't fail if columns are different
- ✅ Logs errors without failing signup

### Step 5: Check Supabase Logs

1. Go to **Supabase Dashboard** → **Logs** → **Postgres Logs**
2. Look for errors related to:
   - `handle_new_user`
   - `creators` table
   - `printers` table
3. The error message will show exactly what's wrong

### Step 6: Verify Trigger Function

```sql
-- Check if trigger exists
SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';

-- Check trigger function
SELECT proname, prosrc FROM pg_proc WHERE proname = 'handle_new_user';
```

## Alternative: Disable Trigger Temporarily

If the trigger keeps failing, you can disable it and create profiles manually:

```sql
-- Disable trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- The frontend will create the profile after signup (fallback we added)
```

## Quick Fix: Use Frontend Fallback Only

The frontend code already has a fallback that creates the creator profile after signup. If the trigger is causing issues:

1. **Disable the trigger:**
```sql
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
```

2. **Let the frontend handle it** - The `AuthPage.tsx` already creates the profile after signup if the trigger fails.

## What to Share

When asking for help, share:
1. **Table structure** (run the check query)
2. **Error message** from Supabase logs
3. **Trigger function** source code
4. **Any foreign key constraints**

## Next Steps

1. **Run the table structure check** (`supabase/check_actual_table_structure.sql`)
2. **Compare with expected structure**
3. **Run the flexible fix script** (`supabase/fix_signup_with_actual_structure.sql`)
4. **Check Supabase logs** for exact error
5. **Share results** if issue persists

---

**The key is to check what the actual table structure is - it might be different from what we expect!**

