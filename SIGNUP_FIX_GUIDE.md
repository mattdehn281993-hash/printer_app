# Fix Creator Signup Issue

## Problem
Getting `500 Internal Server Error` with message "Database error saving new user" when trying to sign up as a creator.

## Root Cause
The database trigger `handle_new_user()` is failing when trying to create the creator profile. This could be due to:
1. Missing or broken trigger function
2. Missing columns in `creators` table
3. RLS policies blocking the insert
4. Permission issues
5. Constraint violations (NOT NULL, UNIQUE, etc.)

## Solution

### Step 1: Run the Fix Script

1. Go to **Supabase Dashboard** → **SQL Editor**
2. Copy and paste the contents of `supabase/fix_creator_signup.sql`
3. Run the script
4. Check the output for any errors

### Step 2: Check Creators Table Structure

Run this query to see the creators table structure:

```sql
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'creators'
ORDER BY ordinal_position;
```

### Step 3: Check for Required Columns

The `creators` table should have at minimum:
- `user_id` (UUID, NOT NULL, UNIQUE) - Foreign key to auth.users
- `email` (TEXT or VARCHAR, NOT NULL)
- `name` (TEXT or VARCHAR)
- `bio` (TEXT, nullable)
- `website` (TEXT, nullable)
- `approval_status` (TEXT, default 'pending')
- `is_approved` (BOOLEAN, default false)
- `created_at` (TIMESTAMPTZ, default NOW())

### Step 4: Check RLS Policies

If Row Level Security (RLS) is enabled on the `creators` table, the trigger function should still work because it runs as `SECURITY DEFINER`. However, if there are issues:

1. Check if RLS is enabled:
```sql
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'creators';
```

2. If RLS is blocking, you can temporarily disable it for testing:
```sql
ALTER TABLE creators DISABLE ROW LEVEL SECURITY;
```

3. Or create a policy that allows the function to insert:
```sql
CREATE POLICY "Allow trigger to insert creators" ON creators
  FOR INSERT
  WITH CHECK (true);
```

### Step 5: Test the Trigger Manually

Test if the trigger function works by simulating a user creation:

```sql
-- Check if function exists
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname = 'handle_new_user';

-- Check if trigger exists
SELECT * 
FROM pg_trigger 
WHERE tgname = 'on_auth_user_created';
```

### Step 6: Check Recent Errors

Check Supabase logs for detailed error messages:
1. Go to **Supabase Dashboard** → **Logs** → **Postgres Logs**
2. Look for errors related to `handle_new_user` or `creators` table

### Step 7: Alternative Solution - Create Profile After Signup

If the trigger continues to fail, you can create the creator profile manually after signup in the frontend:

**Option A: Create in Frontend After Signup**

Modify `pages/AuthPage.tsx` to create the creator profile after successful signup:

```typescript
// After successful signup
if (userType === 'creator') {
  try {
    const { supabase } = await import('../services/supabase');
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      // Create creator profile
      const { error: creatorError } = await supabase
        .from('creators')
        .insert({
          user_id: user.id,
          name: creatorName,
          email: user.email || email,
          bio: bio || null,
          website: website || null,
          approval_status: 'pending',
          is_approved: false,
        });
      
      if (creatorError) {
        console.error('Failed to create creator profile:', creatorError);
        // Don't fail the signup, just log the error
      }
    }
  } catch (error) {
    console.error('Error creating creator profile:', error);
  }
}
```

**Option B: Use Edge Function (if trigger fails)**

Create an Edge Function that creates the profile after signup:

1. Create `supabase/functions/create-creator-profile/index.ts`
2. Call it from the frontend after signup

## Quick Fix (Recommended)

1. **Run the fix script** (`supabase/fix_creator_signup.sql`)
2. **Check the output** for any errors
3. **Try signing up again**
4. If it still fails, check the **Supabase logs** for the exact error message

## Common Issues

### Issue 1: Missing Columns
**Error**: `column "xxx" does not exist`
**Fix**: Add the missing column to the `creators` table

### Issue 2: NOT NULL Constraint
**Error**: `null value in column "xxx" violates not-null constraint`
**Fix**: Make the column nullable or provide a default value

### Issue 3: Unique Constraint
**Error**: `duplicate key value violates unique constraint`
**Fix**: The trigger uses `ON CONFLICT DO UPDATE`, so this should be handled

### Issue 4: Permission Denied
**Error**: `permission denied for table creators`
**Fix**: Grant permissions to the trigger function (already handled in the fix script)

### Issue 5: RLS Policy Blocking
**Error**: `new row violates row-level security policy`
**Fix**: The function runs as `SECURITY DEFINER`, so it should bypass RLS. If not, check RLS policies.

## Verification

After running the fix script, verify:

1. ✅ Trigger exists: `SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';`
2. ✅ Function exists: `SELECT proname FROM pg_proc WHERE proname = 'handle_new_user';`
3. ✅ Try signing up as a creator
4. ✅ Check if creator profile was created: `SELECT * FROM creators WHERE email = 'test@example.com';`

## Next Steps

If the issue persists:
1. Check Supabase logs for the exact error
2. Share the error message for further diagnosis
3. Consider using the frontend approach (Option A) as a workaround

---

**The fix script should resolve most issues. Run it first and let me know if you still encounter problems!**

