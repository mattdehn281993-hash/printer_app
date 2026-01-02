# RLS Policies for Prompt Tables - Setup Guide

## ✅ What Was Created

Based on your actual table structures, I've created safe RLS policies for:
- ✅ `prompt_packs` table
- ✅ `prompt_templates` table
- ✅ `occasions` table

## 📋 Table Structures Used

### prompt_packs:
- `id` (uuid, PK)
- `name` (text, NOT NULL)
- `occasion_id` (text, nullable)
- `creator_id` (uuid, FK to creators.id)
- `created_by` (varchar(20), default 'admin')
- `created_at` (timestamp)

### prompt_templates:
- `id` (uuid, PK)
- `name` (text, NOT NULL)
- `prompt_pack_id` (uuid, FK to prompt_packs.id)
- `category` (text, default 'pack')
- `gender` (text, default 'unisex')
- `base_prompt` (text, NOT NULL)
- `props` (jsonb, default '[]')
- `sample_image_url` (text, nullable)
- `preview_image_url` (text, nullable)
- `creator_id` (uuid, FK to creators.id)
- `created_by` (varchar(20), default 'admin')
- `created_at` (timestamp)

### occasions:
- `id` (uuid, PK)
- `name` (text, NOT NULL)
- `created_at` (timestamp)
- `updated_at` (timestamp)

## 🔒 RLS Policies Created

### For prompt_packs:
1. **Creators can view their own packs** - SELECT policy
2. **Creators can insert their own packs** - INSERT policy (requires creator_id match)
3. **Creators can update their own packs** - UPDATE policy
4. **Creators can delete their own packs** - DELETE policy
5. **Admins can view all packs** - SELECT policy
6. **Admins can insert/update/delete all packs** - Full access

### For prompt_templates:
1. **Creators can view their own templates** - SELECT policy
2. **Creators can insert their own templates** - INSERT policy (must belong to creator's pack)
3. **Creators can update their own templates** - UPDATE policy
4. **Creators can delete their own templates** - DELETE policy
5. **Admins can view all templates** - SELECT policy
6. **Admins can insert/update/delete all templates** - Full access

### For occasions:
1. **Everyone can view occasions** - Public SELECT policy
2. **Admins can insert/update/delete occasions** - Full access for admins only
3. **Creators can view occasions** - SELECT policy for authenticated users

## 🚀 How to Apply

### Step 1: Run the RLS Policies Script

**Run `supabase/setup_prompt_tables_rls_policies.sql` in Supabase SQL Editor**

This will:
- ✅ Enable RLS on all three tables
- ✅ Create policies for creators and admins
- ✅ Verify policies were created
- ✅ Show policy summary

### Step 2: Test the Policies

#### Test Creator Access:
1. Log in as a creator
2. Try creating a pack - should work
3. Try creating a template for your pack - should work
4. Try viewing your packs - should work
5. Try updating your pack - should work
6. Try deleting your pack - should work

#### Test Admin Access:
1. Log in as an admin (role = 'admin' in profiles table)
2. Try creating a pack - should work
3. Try creating a template - should work
4. Try viewing all packs - should work
5. Try updating any pack - should work
6. Try deleting any pack - should work

#### Test Main App:
1. The main app should still work (if using service role, it bypasses RLS)
2. Admin page should still be able to insert packs
3. Pack preview should still work

## 🔍 Policy Details

### Creator Policies:
- **Creators can only manage their own packs/templates** (based on creator_id)
- **Templates must belong to packs owned by the creator** (enforced in INSERT policy)
- **Creators must set `created_by = 'creator'` when inserting** (enforced in INSERT policy)

### Admin Policies:
- **Admins can manage all packs/templates** (no creator_id restriction)
- **Admins identified by `profiles.role = 'admin'`**
- **Admins can set `created_by = 'admin'` when inserting**

### Occasions Policies:
- **Public read access** - anyone can view occasions
- **Admin-only write access** - only admins can insert/update/delete

## ⚠️ Important Notes

1. **Service Role Bypasses RLS** - If your main app uses the service role key, it will bypass RLS and work as before
2. **No Table Structure Changes** - These policies only add permissions, they don't modify tables
3. **Creator ID Matching** - Creators can only access packs/templates where `creator_id` matches their creator record
4. **Template-Pack Relationship** - Templates must belong to packs owned by the creator (enforced in INSERT policy)
5. **Admin Identification** - Admins are identified by `profiles.role = 'admin'`

## 🐛 Troubleshooting

### If creators can't insert packs:
- Check if `creator_id` is set correctly
- Check if `created_by = 'creator'` is set
- Check if the creator record exists in the `creators` table

### If admins can't insert packs:
- Check if `profiles.role = 'admin'` for the admin user
- Check if the admin user exists in the `profiles` table

### If main app can't insert packs:
- Check if the main app is using the service role key (bypasses RLS)
- If not, check if the user has admin role in profiles table

### If templates can't be inserted:
- Check if the pack belongs to the creator (`prompt_pack_id` must match creator's pack)
- Check if `creator_id` is set correctly
- Check if `created_by = 'creator'` is set

## ✅ Verification

After running the script, verify policies were created:

```sql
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

**Run the script and test! The policies are safe and won't break your main app.** 🚀

