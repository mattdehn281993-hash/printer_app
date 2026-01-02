# Quick Fix for Creator Signup Error

## Problem
`500 Internal Server Error` when signing up as creator: "Database error saving new user"

## Immediate Solution

### Option 1: Run the Database Fix Script (Recommended)

1. **Go to Supabase Dashboard** → **SQL Editor**
2. **Copy and paste** the contents of `supabase/fix_creator_signup.sql`
3. **Run the script**
4. **Try signing up again**

The script will:
- ✅ Fix the trigger function with better error handling
- ✅ Ensure proper permissions
- ✅ Handle edge cases

### Option 2: Frontend Fallback (Already Implemented)

The frontend code has been updated to create the creator profile **after** signup if the trigger fails. However, this requires:
- ✅ RLS policies that allow authenticated users to insert into `creators` table
- ✅ OR disabling RLS temporarily for testing

## Why This Happens

The database trigger `handle_new_user()` runs when a user signs up and tries to:
1. Create a profile in the `profiles` table
2. Create a creator record in the `creators` table

If any of these steps fail (missing columns, constraints, permissions), the entire signup fails.

## What to Check

### 1. Check if Trigger Exists
```sql
SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
```

### 2. Check Creators Table Structure
```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'creators';
```

### 3. Check RLS Policies
```sql
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'creators';
```

### 4. Check Recent Errors
Go to **Supabase Dashboard** → **Logs** → **Postgres Logs** to see the exact error

## Most Likely Issues

### Issue 1: Missing Trigger
**Fix**: Run `supabase/fix_creator_signup.sql`

### Issue 2: Missing Columns in Creators Table
**Fix**: Ensure `creators` table has all required columns (see `SIGNUP_FIX_GUIDE.md`)

### Issue 3: RLS Blocking Insert
**Fix**: 
- Either disable RLS temporarily: `ALTER TABLE creators DISABLE ROW LEVEL SECURITY;`
- OR create a policy that allows inserts: 
```sql
CREATE POLICY "Allow authenticated to insert creators" ON creators
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');
```

### Issue 4: Constraint Violation
**Fix**: Check for NOT NULL constraints or UNIQUE constraints that might be violated

## Quick Test

After running the fix script, test signup:

1. Try signing up as a creator
2. Check if creator profile was created:
```sql
SELECT * FROM creators ORDER BY created_at DESC LIMIT 1;
```

## If It Still Fails

1. **Check Supabase Logs** for the exact error message
2. **Share the error** so we can diagnose further
3. **Try the frontend approach** by ensuring RLS allows inserts

---

**Run the fix script first - it should resolve the issue!** 🚀

