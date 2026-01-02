-- ============================================
-- SETUP TEMPLATE-IMAGES STORAGE BUCKET
-- ============================================
-- This script creates the template-images bucket and sets up RLS policies
-- for creators to upload template images

-- Step 1: Create the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'template-images',
  'template-images',
  true, -- Public bucket for easy access
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET 
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

-- Step 2: Enable RLS on storage.objects (if not already enabled)
-- Note: RLS is usually enabled by default on storage.objects
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND rowsecurity = true
  ) THEN
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Step 3: Drop existing policies for template-images (to avoid conflicts)
DROP POLICY IF EXISTS "Authenticated can upload template images" ON storage.objects;
DROP POLICY IF EXISTS "Public can view template images" ON storage.objects;
DROP POLICY IF EXISTS "Creators can delete own template images" ON storage.objects;
DROP POLICY IF EXISTS "Creators can update own template images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload" ON storage.objects;
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Creator Delete Own Files" ON storage.objects;

-- Step 4: Create RLS policies for template-images bucket

-- Policy 1: Allow authenticated users to upload images to template-images bucket
CREATE POLICY "Authenticated can upload template images"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'template-images'
  AND auth.role() = 'authenticated'
);

-- Policy 2: Allow public to view template images (since bucket is public)
CREATE POLICY "Public can view template images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'template-images');

-- Policy 3: Allow authenticated users to delete template images
CREATE POLICY "Creators can delete own template images"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'template-images'
  AND auth.role() = 'authenticated'
);

-- Policy 4: Allow authenticated users to update template images
CREATE POLICY "Creators can update own template images"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'template-images'
  AND auth.role() = 'authenticated'
);

-- Step 5: Verify bucket and policies
SELECT 
  id as bucket_id,
  name as bucket_name,
  public as is_public,
  file_size_limit,
  allowed_mime_types,
  CASE 
    WHEN id = 'template-images' THEN '✅ Bucket exists and configured'
    ELSE '⚠️ Other bucket'
  END as status
FROM storage.buckets
WHERE id = 'template-images';

-- Show all policies for template-images
SELECT 
  policyname,
  cmd as operation,
  CASE 
    WHEN qual IS NOT NULL THEN 'Has USING clause'
    ELSE 'No USING clause'
  END as has_using,
  CASE 
    WHEN with_check IS NOT NULL THEN 'Has WITH CHECK clause'
    ELSE 'No WITH CHECK clause'
  END as has_with_check
FROM pg_policies
WHERE tablename = 'objects'
  AND schemaname = 'storage'
  AND (
    policyname LIKE '%template%' 
    OR policyname LIKE '%image%'
    OR policyname LIKE '%authenticated%'
  )
ORDER BY policyname;
