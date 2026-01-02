# 🗄️ Database Verification Guide

**Status:** ⚠️ **REQUIRED BEFORE PRODUCTION**

This guide helps you verify all database tables, RLS policies, and storage buckets are properly configured.

---

## 📋 Prerequisites

1. ✅ Access to Supabase Dashboard
2. ✅ SQL Editor access (or Supabase CLI)

---

## ✅ Step 1: Verify Tables Exist

### **Required Tables:**

1. `creators` - Creator profiles
2. `printers` - Printer profiles
3. `wall_art_orders` - Orders from main app
4. `prompt_packs` - Prompt packs created by creators
5. `prompt_templates` - Templates within packs
6. `marketing_ad_templates` - Marketing ad templates
7. `occasions` - Occasion types (birthday, wedding, etc.)

### **Verification Query:**

Run this in Supabase SQL Editor:

```sql
-- Check all tables exist
SELECT 
    table_name,
    table_type
FROM 
    information_schema.tables
WHERE 
    table_schema = 'public'
    AND table_name IN (
        'creators',
        'printers',
        'wall_art_orders',
        'prompt_packs',
        'prompt_templates',
        'marketing_ad_templates',
        'occasions'
    )
ORDER BY 
    table_name;
```

**Expected:** All 7 tables should be listed.

---

## ✅ Step 2: Verify RLS is Enabled

### **Check RLS Status:**

```sql
-- Check if RLS is enabled on all tables
SELECT 
    tablename,
    rowsecurity as rls_enabled
FROM 
    pg_tables
WHERE 
    schemaname = 'public'
    AND tablename IN (
        'creators',
        'printers',
        'wall_art_orders',
        'prompt_packs',
        'prompt_templates',
        'marketing_ad_templates',
        'occasions'
    )
ORDER BY 
    tablename;
```

**Expected:** `rls_enabled` should be `true` for all tables.

### **If RLS is NOT enabled:**

```sql
-- Enable RLS on each table
ALTER TABLE creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE printers ENABLE ROW LEVEL SECURITY;
ALTER TABLE wall_art_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_ad_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE occasions ENABLE ROW LEVEL SECURITY;
```

---

## ✅ Step 3: Verify RLS Policies

### **Check Existing Policies:**

```sql
-- List all RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM 
    pg_policies
WHERE 
    schemaname = 'public'
ORDER BY 
    tablename, policyname;
```

### **Required Policies:**

**Creators Table:**
- ✅ Creators can read own profile
- ✅ Creators can update own profile
- ✅ Admins can read all creators
- ✅ Admins can update all creators

**Printers Table:**
- ✅ Printers can read own profile
- ✅ Printers can update own profile
- ✅ Printers can read all printers (for job assignment)
- ✅ Admins can read all printers
- ✅ Admins can update all printers

**Wall Art Orders Table:**
- ✅ Printers can read orders with matching city
- ✅ Printers can update own accepted orders
- ✅ Admins can read all orders
- ✅ Admins can update all orders

**Prompt Packs Table:**
- ✅ Creators can read own packs
- ✅ Creators can create packs
- ✅ Creators can update own packs
- ✅ Creators can delete own packs
- ✅ Public can read approved packs

**Prompt Templates Table:**
- ✅ Creators can read own templates
- ✅ Creators can create templates in own packs
- ✅ Creators can update own templates
- ✅ Creators can delete own templates
- ✅ Public can read approved templates

**Marketing Ad Templates Table:**
- ✅ Creators can read own templates
- ✅ Creators can create templates
- ✅ Creators can update own templates
- ✅ Creators can delete own templates
- ✅ Admins can read all templates
- ✅ Admins can update all templates

**Occasions Table:**
- ✅ Public can read all occasions
- ✅ Admins can create/update/delete occasions

---

## ✅ Step 4: Verify Storage Buckets

### **Required Buckets:**

1. `template-images` - Template images uploaded by creators
2. `marketing-templates` - Marketing ad template images (optional)

### **Verification Steps:**

1. Go to **Supabase Dashboard** → **Storage**
2. Verify buckets exist:
   - ✅ `template-images`
   - ✅ `marketing-templates` (if used)

### **Check via SQL:**

```sql
-- List all storage buckets
SELECT 
    id,
    name,
    public,
    created_at
FROM 
    storage.buckets
ORDER BY 
    name;
```

### **If Buckets Don't Exist:**

**Via Dashboard:**
1. Go to **Storage** → **Buckets**
2. Click **New bucket**
3. Name: `template-images`
4. **Public bucket:** ✅ Yes (recommended)
5. Click **Create bucket**

**Via SQL:**

```sql
-- Create template-images bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('template-images', 'template-images', true)
ON CONFLICT (id) DO NOTHING;

-- Create marketing-templates bucket (if needed)
INSERT INTO storage.buckets (id, name, public)
VALUES ('marketing-templates', 'marketing-templates', true)
ON CONFLICT (id) DO NOTHING;
```

---

## ✅ Step 5: Verify Storage Policies

### **Check Storage Policies:**

```sql
-- List storage policies
SELECT 
    name,
    bucket_id,
    definition
FROM 
    storage.policies
WHERE 
    bucket_id IN ('template-images', 'marketing-templates')
ORDER BY 
    bucket_id, name;
```

### **Required Storage Policies:**

**template-images bucket:**
- ✅ Public can read all images (SELECT)
- ✅ Authenticated creators can upload (INSERT)
- ✅ Creators can delete own images (DELETE)

**Example Policies:**

```sql
-- Allow public read access
CREATE POLICY "Public can view template images"
ON storage.objects FOR SELECT
USING (bucket_id = 'template-images');

-- Allow creators to upload
CREATE POLICY "Creators can upload template images"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'template-images'
    AND auth.role() = 'authenticated'
);

-- Allow creators to delete own images
CREATE POLICY "Creators can delete own template images"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'template-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
);
```

---

## ✅ Step 6: Verify Required Columns

### **Check Critical Columns:**

```sql
-- Verify creators table has required columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'creators'
ORDER BY ordinal_position;

-- Verify printers table has cities_served as array type
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_name = 'printers'
AND column_name = 'cities_served';
-- Expected: data_type should show array type

-- Verify wall_art_orders table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'wall_art_orders'
ORDER BY ordinal_position;
```

---

## 🔍 Step 7: Test Data Access

### **Test as Creator:**

1. Sign in as a creator
2. Try to create a pack - should succeed
3. Try to read another creator's pack - should fail (if RLS working)
4. Try to upload template image - should succeed

### **Test as Printer:**

1. Sign in as a printer
2. Try to read orders - should only see orders in your cities
3. Try to accept an order - should succeed
4. Try to update another printer's order - should fail

### **Test as Admin:**

1. Sign in as admin
2. Try to read all creators - should succeed
3. Try to approve/reject - should succeed

---

## 📋 Verification Checklist

- [ ] All 7 required tables exist
- [ ] RLS is enabled on all tables
- [ ] RLS policies are configured for all tables
- [ ] Storage buckets exist (template-images, marketing-templates)
- [ ] Storage policies are configured
- [ ] `cities_served` column is array type in printers table
- [ ] Can create creator profile (RLS allows)
- [ ] Can create printer profile (RLS allows)
- [ ] Can upload template images (storage policies allow)
- [ ] Cannot access other users' data (RLS blocks)

---

## 🐛 Common Issues

### **"Permission denied" errors**

- Check RLS is enabled on table
- Verify policies exist for the operation
- Check policy conditions match user requirements

### **"Bucket not found" errors**

- Verify bucket exists in Storage
- Check bucket name matches exactly
- Verify bucket is public or policies allow access

### **"Column does not exist" errors**

- Run migration to add missing columns
- Check column names match exactly (case-sensitive)
- Verify table structure matches expected schema

---

## 🔗 Next Steps

1. ✅ Verify all tables exist
2. ✅ Verify RLS is enabled and policies configured
3. ✅ Verify storage buckets and policies
4. ⏭️ [Test RLS Policies](./RLS_VERIFICATION.md)
5. ⏭️ [Final Security Review](./DEPLOYMENT_READINESS_REVIEW.md)

