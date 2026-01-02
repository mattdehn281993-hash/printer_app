# RLS Policy Fix - Creator Signup

## ✅ Good News!

**The signup is working!** The trigger function successfully creates the creator profile.

The error you're seeing is just from the **frontend fallback** trying to create the profile again (but the trigger already created it).

## 🔧 The Issue

**Error:** `new row violates row-level security policy for table "creators"`

**Cause:** Row Level Security (RLS) is enabled on the `creators` table, and the frontend doesn't have permission to insert.

**Solution:** Create RLS policies that allow users to create their own creator profile.

## 🚀 Quick Fix

### Option 1: Create RLS Policies (Recommended)

**Run `supabase/setup_all_rls_policies.sql` in Supabase SQL Editor**

This will:
- ✅ Allow users to create their own creator profile
- ✅ Allow users to view/update their own profile
- ✅ Allow admins to view/update all profiles
- ✅ Set up policies for both creators and printers tables

### Option 2: Disable RLS Temporarily (For Testing Only)

If you just want to test quickly:

```sql
ALTER TABLE creators DISABLE ROW LEVEL SECURITY;
ALTER TABLE printers DISABLE ROW LEVEL SECURITY;
```

**⚠️ Warning:** Only for testing! Re-enable RLS and add proper policies for production.

### Option 3: Remove Frontend Fallback (Since Trigger Works)

Since the trigger is working, we can remove the frontend fallback to avoid the error:

**In `pages/AuthPage.tsx`**, you can comment out the profile creation code since the trigger handles it.

## 📋 What the RLS Policies Do

### For Creators:
1. **Insert Policy:** Users can create their own creator profile (when `user_id` matches their auth user ID)
2. **Select Policy:** Users can view their own creator profile
3. **Update Policy:** Users can update their own creator profile
4. **Admin Policies:** Admins can view and update all creator profiles

### For Printers:
Same policies for printers table.

## ✅ After Running the Script

1. **Signup should work** (trigger creates profile)
2. **Frontend fallback should work** (RLS allows insert)
3. **No more RLS errors** ✅
4. **Users can view/update their own profiles** ✅
5. **Admins can view/update all profiles** ✅

## 🔍 Verify Policies

After running the script, verify policies were created:

```sql
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'creators';
```

You should see:
- `Users can create their own creator profile` (INSERT)
- `Users can view their own creator profile` (SELECT)
- `Users can update their own creator profile` (UPDATE)
- `Admins can view all creator profiles` (SELECT)
- `Admins can update creator profiles` (UPDATE)

## 🎯 Summary

**The signup is working!** The RLS error is just the frontend fallback being blocked.

**Solution:** Run `supabase/setup_all_rls_policies.sql` to allow users to create their own profiles.

**After that:**
- ✅ Signup works (trigger creates profile)
- ✅ Frontend fallback works (RLS allows insert)
- ✅ No more errors!
- ✅ Proper security in place

---

**Run the RLS policies script and you're all set!** 🚀

