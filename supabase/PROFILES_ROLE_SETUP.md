# Profiles Role Setup Guide

## Problem
When users sign up as creators or printers, their role in the `profiles` table stays as "user" instead of being automatically set to "creator" or "printer".

## Solution
Update the existing database trigger to automatically set the role in the `profiles` table based on the `user_type` in the signup metadata.

---

## Step 1: Check Your Profiles Table Structure

First, run this to see what columns your `profiles` table has:

```sql
-- Run in Supabase SQL Editor
\i supabase/check_profiles_structure.sql
```

Or manually:
```sql
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;
```

---

## Step 2: Update the Trigger

### Option A: Simple Version (Recommended)
If your `profiles` table already has records and you just need to update roles:

```sql
-- Run in Supabase SQL Editor
\i supabase/simple_update_profiles_role.sql
```

### Option B: Full Version
If you want more error handling and checks:

```sql
-- Run in Supabase SQL Editor
\i supabase/update_profiles_role_trigger.sql
```

---

## Step 3: Test the Setup

1. **Sign up as a Creator:**
   - Go to `/auth/creator`
   - Fill in the signup form
   - Check the `profiles` table - role should be `'creator'`

2. **Sign up as a Printer:**
   - Go to `/auth/printer`
   - Fill in the signup form
   - Check the `profiles` table - role should be `'printer'`

---

## How It Works

1. When a user signs up via Supabase Auth, the `on_auth_user_created` trigger fires
2. The trigger function `handle_new_user()` reads the `user_type` from `raw_user_meta_data`
3. It sets the `role` in the `profiles` table:
   - `user_type = 'creator'` → `role = 'creator'`
   - `user_type = 'printer'` → `role = 'printer'`
   - Otherwise → `role = 'user'`
4. It also creates entries in `creators` or `printers` tables if they exist

---

## Frontend Signup Flow

The frontend (`pages/AuthPage.tsx`) already sends the correct metadata:

```typescript
// For creators
metadata = {
  name: creatorName,
  bio: bio || null,
  website: website || null,
  user_type: 'creator',  // ← This is what the trigger reads
};

// For printers
metadata = {
  business_name: businessName,
  phone: phone || null,
  cities_served: cities,
  user_type: 'printer',  // ← This is what the trigger reads
};
```

---

## Troubleshooting

### Trigger doesn't fire
- Check if trigger exists: `SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';`
- Check function exists: `SELECT * FROM pg_proc WHERE proname = 'handle_new_user';`

### Role not updating
- Verify `raw_user_meta_data` has `user_type`: 
  ```sql
  SELECT id, email, raw_user_meta_data 
  FROM auth.users 
  ORDER BY created_at DESC LIMIT 5;
  ```

### Profile doesn't exist
- The trigger will create a profile if it doesn't exist
- Make sure `profiles` table has `id`, `email`, and `role` columns

---

## Manual Role Update (If Needed)

If you need to update existing users' roles manually:

```sql
-- Update creators
UPDATE profiles p
SET role = 'creator'
FROM creators c
WHERE p.id = c.user_id;

-- Update printers
UPDATE profiles p
SET role = 'printer'
FROM printers pr
WHERE p.id = pr.user_id;
```

