# Verify Table Structure - Are We Using Same Tables?

## ⚠️ Important Question

**Are the portal app and main app using the same database tables?**

If the main app has different table structures, that could explain the signup errors.

## 🔍 Step 1: Check Actual Table Structure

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

## 📋 Step 2: Compare with Expected Structure

### Expected Creators Table:
```
- id (UUID, PRIMARY KEY)
- user_id (UUID, nullable, references auth.users)
- name (VARCHAR, NOT NULL)
- email (VARCHAR, NOT NULL)
- bio (TEXT, nullable)
- website_url (TEXT, nullable)  ← Note: website_url, not website
- approval_status (VARCHAR, default 'pending')
- is_approved (BOOLEAN, default false)
- created_at (TIMESTAMPTZ, default NOW())
- updated_at (TIMESTAMPTZ, default NOW())
```

### Expected Printers Table:
```
- id (UUID, PRIMARY KEY)
- user_id (UUID, nullable, references auth.users)
- business_name (VARCHAR, NOT NULL)
- email (VARCHAR, NOT NULL)
- phone (VARCHAR, nullable)
- cities_served (TEXT, nullable)
- approval_status (VARCHAR, default 'pending')
- is_approved (BOOLEAN, default false)
- is_active (BOOLEAN, default false)
- created_at (TIMESTAMPTZ, default NOW())
- updated_at (TIMESTAMPTZ, default NOW())
```

## 🔧 Step 3: Common Differences

### Issue 1: Column Names
- ❌ `website` → ✅ `website_url`
- ❌ `user_id` might not exist
- ❌ Column names might be different

### Issue 2: Missing Columns
- ❌ `website_url` might not exist
- ❌ `approval_status` might not exist
- ❌ `is_approved` might not exist

### Issue 3: Different Constraints
- ❌ `user_id` might be required (NOT NULL)
- ❌ `name` might allow NULL
- ❌ `email` might allow NULL

### Issue 4: Different Data Types
- ❌ `approval_status` might be ENUM instead of VARCHAR
- ❌ `created_at` might be TIMESTAMP instead of TIMESTAMPTZ

## 🚀 Step 4: Run Flexible Fix

**Run `supabase/fix_signup_with_actual_structure.sql`** - This version:
- ✅ Checks what columns actually exist
- ✅ Handles missing columns gracefully
- ✅ Doesn't fail if structure is different
- ✅ Works with various table structures

## 🔍 Step 5: Check Supabase Logs

1. Go to **Supabase Dashboard** → **Logs** → **Postgres Logs**
2. Filter by: `handle_new_user` or `creators`
3. Look for the exact error message
4. The error will tell you which column is missing or wrong

## 📊 Step 6: Share Results

**If tables are different, we need to:**
1. **Option A**: Update trigger to match actual table structure
2. **Option B**: Update table structure to match expected structure
3. **Option C**: Use frontend fallback only (disable trigger)

## ✅ Quick Test

**Try signing up and check the error in Supabase logs:**
- Error will show which column is the problem
- Example: `column "website_url" does not exist` → Table uses `website` instead
- Example: `null value in column "user_id" violates not-null constraint` → user_id is required

## 🎯 Next Steps

1. **Run the table structure check** (Step 1)
2. **Compare with expected structure** (Step 2)
3. **Run the flexible fix script** (Step 4)
4. **Check Supabase logs** for exact error (Step 5)
5. **Share the results** - We'll fix it based on the actual structure!

---

**The key is to verify what the actual table structure is - it might be different from what we expect!**

**Run the diagnostic script first, then we'll fix it based on the actual structure.**

