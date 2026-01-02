# Storage Bucket Setup

## Required Storage Bucket

The Edge Functions need a storage bucket for template images:

**Bucket Name:** `template-images`

## Setup Steps

### Option 1: Via Supabase Dashboard

1. Go to **Storage** in your Supabase Dashboard
2. Click **New bucket**
3. Name: `template-images`
4. **Public bucket**: ✅ Yes (or configure RLS policies)
5. Click **Create bucket**

### Option 2: Via SQL (if you have storage admin access)

```sql
-- Create storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('template-images', 'template-images', true);

-- Set up RLS policies (optional, for private buckets)
CREATE POLICY "Public Access" ON storage.objects
FOR SELECT USING (bucket_id = 'template-images');

CREATE POLICY "Authenticated Upload" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'template-images' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Creator Delete Own Files" ON storage.objects
FOR DELETE USING (
  bucket_id = 'template-images'
  AND auth.role() = 'authenticated'
);
```

## Verify Bucket Exists

Run this in Supabase SQL Editor:

```sql
SELECT 
    id as bucket_id,
    name as bucket_name,
    public as is_public,
    CASE 
        WHEN id = 'template-images' THEN '✅ Required bucket exists'
        ELSE '⚠️ Other bucket'
    END as status
FROM storage.buckets
WHERE id = 'template-images';
```

## Edge Function Usage

The `portal-creators` Edge Function uses this bucket to:
- Upload template images when creating templates
- Delete template images when deleting templates
- Generate public URLs for template previews

---

**Note:** If the bucket doesn't exist, template creation will fail with a storage error.

