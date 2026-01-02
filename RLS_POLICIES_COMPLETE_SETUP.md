# Complete RLS Policies Setup Guide

## ✅ What's Been Created

### 1. Creators and Printers Tables
- **File:** `supabase/setup_all_rls_policies.sql`
- **Tables:** `creators`, `printers`
- **Purpose:** Fix signup RLS errors
- **Status:** ✅ Ready to run

### 2. Prompt Tables
- **File:** `supabase/setup_prompt_tables_rls_policies.sql`
- **Tables:** `prompt_packs`, `prompt_templates`, `occasions`
- **Purpose:** Secure pack/template creation
- **Status:** ✅ Ready to run

## 🚀 Setup Steps

### Step 1: Run Creators/Printers RLS Policies

**Run `supabase/setup_all_rls_policies.sql` in Supabase SQL Editor**

This fixes:
- ✅ Creator signup RLS errors
- ✅ Printer signup RLS errors
- ✅ Allows users to create their own profiles

### Step 2: Run Prompt Tables RLS Policies

**Run `supabase/setup_prompt_tables_rls_policies.sql` in Supabase SQL Editor**

This secures:
- ✅ Pack creation (creators and admins)
- ✅ Template creation (creators and admins)
- ✅ Occasions (public read, admin write)

### Step 3: Test Everything

#### Test Creator Signup:
1. Try signing up as a creator
2. Should work without RLS errors ✅

#### Test Creator Pack Creation:
1. Log in as a creator
2. Try creating a pack
3. Should work ✅

#### Test Creator Template Creation:
1. Log in as a creator
2. Try creating a template for your pack
3. Should work ✅

#### Test Admin Access:
1. Log in as an admin (role = 'admin' in profiles table)
2. Try creating/updating/deleting packs
3. Should work ✅

#### Test Main App:
1. Main app should still work (if using service role)
2. Admin page should still be able to insert packs
3. Pack preview should still work ✅

## 📋 Policy Summary

### Creators Table:
- ✅ Users can create their own creator profile
- ✅ Users can view/update their own profile
- ✅ Admins can view/update all profiles

### Printers Table:
- ✅ Users can create their own printer profile
- ✅ Users can view/update their own profile
- ✅ Admins can view/update all profiles

### Prompt Packs Table:
- ✅ Creators can create/view/update/delete their own packs
- ✅ Admins can create/view/update/delete all packs
- ✅ Creators must set `creator_id` and `created_by = 'creator'`

### Prompt Templates Table:
- ✅ Creators can create/view/update/delete their own templates
- ✅ Templates must belong to packs owned by the creator
- ✅ Admins can create/view/update/delete all templates
- ✅ Creators must set `creator_id` and `created_by = 'creator'`

### Occasions Table:
- ✅ Public read access (everyone can view)
- ✅ Admin-only write access (only admins can insert/update/delete)

## 🔒 Security Features

1. **Data Isolation:** Creators can only see/manage their own packs/templates
2. **Admin Access:** Admins can manage all packs/templates
3. **Template-Pack Relationship:** Templates must belong to creator's packs
4. **Role-Based Access:** Uses `profiles.role = 'admin'` for admin identification

## ⚠️ Important Notes

1. **Service Role Bypasses RLS:** If your main app uses the service role key, it will bypass RLS and work as before
2. **No Table Structure Changes:** These policies only add permissions, they don't modify tables
3. **Creator ID Matching:** Creators can only access packs/templates where `creator_id` matches their creator record
4. **Admin Identification:** Admins are identified by `profiles.role = 'admin'`

## 🐛 Troubleshooting

### If creators can't sign up:
- Run `setup_all_rls_policies.sql` first
- Check if RLS is enabled on `creators` table
- Check if policies were created

### If creators can't create packs:
- Run `setup_prompt_tables_rls_policies.sql`
- Check if `creator_id` is set correctly
- Check if `created_by = 'creator'` is set (API does this automatically)

### If admins can't create packs:
- Check if `profiles.role = 'admin'` for the admin user
- Check if the admin user exists in the `profiles` table

### If main app can't insert packs:
- Check if the main app is using the service role key (bypasses RLS)
- If not, check if the user has admin role in profiles table

## ✅ Verification

After running both scripts, verify policies were created:

```sql
-- Check creators policies
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'creators';

-- Check printers policies
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'printers';

-- Check prompt_packs policies
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'prompt_packs';

-- Check prompt_templates policies
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'prompt_templates';

-- Check occasions policies
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'occasions';
```

## 🎯 Summary

**What these policies do:**
- ✅ Fix creator/printer signup RLS errors
- ✅ Allow creators to manage their own packs/templates
- ✅ Allow admins to manage all packs/templates
- ✅ Allow public read access to occasions
- ✅ Enforce data isolation (creators can only see their own data)
- ✅ Don't modify table structures
- ✅ Work with your existing table structure

**What these policies don't do:**
- ❌ Modify table structures
- ❌ Change columns or data types
- ❌ Delete or modify existing data
- ❌ Break your main app (if using service role)

---

**Run both scripts and test! The policies are safe and won't break your main app.** 🚀

