# Fix Storage RLS Policy Error

## Problem
Getting error: "new row violates row-level security policy" when uploading template images.

## Solution

### Step 1: Run Storage Setup Script

Run this SQL in Supabase SQL Editor:

```sql
-- File: supabase/setup_template_images_storage.sql
```

This will:
1. ✅ Create `template-images` bucket if it doesn't exist
2. ✅ Enable RLS on storage.objects
3. ✅ Create proper RLS policies for authenticated users
4. ✅ Allow public read access
5. ✅ Allow authenticated users to upload/delete/update

### Step 2: Verify Bucket Exists

After running the script, verify with:

```sql
SELECT id, name, public, file_size_limit
FROM storage.buckets
WHERE id = 'template-images';
```

### Step 3: Verify Policies

Check that policies were created:

```sql
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'objects'
  AND schemaname = 'storage'
  AND policyname LIKE '%template%';
```

## Bucket Details

**Bucket Name:** `template-images`

**Path Structure:**
```
template-images/
  └── template-images/
      └── {timestamp}-{random}.{ext}
```

**File Path in Code:**
```typescript
const filePath = `template-images/${fileName}`;
```

## RLS Policies Created

1. **"Authenticated can upload template images"**
   - Allows any authenticated user to INSERT into `template-images` bucket

2. **"Public can view template images"**
   - Allows anyone to SELECT (read) from `template-images` bucket

3. **"Creators can delete own template images"**
   - Allows authenticated users to DELETE from `template-images` bucket

4. **"Creators can update own template images"**
   - Allows authenticated users to UPDATE in `template-images` bucket

## Alternative: Make Bucket Public (Simpler)

If you want to skip RLS policies entirely:

1. Go to Supabase Dashboard → Storage
2. Find `template-images` bucket
3. Click **Settings**
4. Enable **Public bucket**
5. This allows anyone to read/write (less secure but simpler)

## Troubleshooting

### Still getting RLS error?

1. **Check if bucket exists:**
   ```sql
   SELECT * FROM storage.buckets WHERE id = 'template-images';
   ```

2. **Check if user is authenticated:**
   - Make sure you're logged in
   - Check browser console for auth errors

3. **Check policies:**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'objects' 
   AND schemaname = 'storage';
   ```

4. **Try making bucket public:**
   - Supabase Dashboard → Storage → template-images → Settings
   - Enable "Public bucket"

