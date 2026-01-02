# 📊 Supabase Tables & Connection Guide

## 🔍 Required Tables

Your Supabase database needs these tables for the portal to work:

### **1. Authentication Tables (Supabase Auto-Created)**
- ✅ `auth.users` - User accounts (auto-managed by Supabase)
- ✅ `auth.sessions` - User sessions (auto-managed)

### **2. Creator Tables**
- ✅ `creators` - Creator profiles
  - Required columns: `id`, `user_id`, `name`, `email`, `bio`, `website`, `approval_status`, `is_approved`, `created_at`
  
### **3. Printer Tables**
- ✅ `printers` - Printer profiles
  - Required columns: `id`, `user_id`, `business_name`, `email`, `phone`, `cities_served`, `base_price_per_sqft`, `print_sizes`, `is_active`, `is_approved`, `approval_status`, `created_at`

### **4. Content Tables**
- ✅ `occasions` - Occasions for packs
  - Required columns: `id`, `name`, `description`, `created_at`
  
- ✅ `prompt_packs` - Creator packs
  - Required columns: `id`, `creator_id`, `occasion_id`, `name`, `description`, `gender`, `template_count`, `created_at`
  
- ✅ `prompt_templates` - Templates in packs
  - Required columns: `id`, `prompt_pack_id`, `creator_id`, `name`, `description`, `base_prompt`, `category`, `gender`, `props`, `sample_image_url`, `preview_image_url`, `created_at`

### **5. Job Tables**
- ✅ `wall_art_orders` - Print jobs
  - Required columns: `id`, `job_id`, `user_id`, `artwork_id`, `status`, `accepted_by_printer_id`, `delivery_city`, `delivery_address`, `delivery_state`, `frame_size`, `upscaled_image_url`, `preview_image_url`, `price_naira`, `artwork_name`, `credits_used`, `created_at`

---

## 🔗 How Tables Connect

### **User → Creator/Printer Flow:**
```
auth.users (Supabase Auth)
    ↓ (user_id)
creators OR printers (Profile tables)
    ↓ (creator_id / printer_id)
prompt_packs / wall_art_orders (Content/Jobs)
```

### **Creator → Content Flow:**
```
creators
    ↓ (creator_id)
prompt_packs
    ↓ (prompt_pack_id)
prompt_templates
```

### **Printer → Jobs Flow:**
```
printers
    ↓ (accepted_by_printer_id)
wall_art_orders
```

---

## ⚠️ CORS Error - Root Cause

**The CORS error is happening because:**

1. **Edge Functions are NOT deployed yet** - The updated CORS code exists locally but hasn't been deployed to Supabase
2. **OPTIONS preflight is failing** - Browser sends OPTIONS request first, but function isn't responding correctly
3. **Functions might not exist** - If functions aren't deployed, all requests fail

---

## ✅ Solution: Deploy Edge Functions

### **Step 1: Verify Functions Exist Locally**

Check if functions are in your project:
```bash
# Should see these directories:
ls supabase/functions/
# portal-creators/
# portal-printers/
# portal-admin/
# shared-occasions/
```

### **Step 2: Deploy All Functions**

```bash
# Deploy each function
supabase functions deploy portal-creators
supabase functions deploy portal-printers
supabase functions deploy portal-admin
supabase functions deploy shared-occasions
```

**Expected output:**
```
Deploying portal-printers...
Function portal-printers deployed successfully
```

### **Step 3: Verify Deployment**

```bash
# List deployed functions
supabase functions list
```

You should see all 4 functions listed.

---

## 🔧 If Functions Still Don't Work

### **Check Function Logs:**

```bash
# View function logs
supabase functions logs portal-printers
```

### **Test Function Directly:**

```bash
# Test with curl
curl -X OPTIONS https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-printers/settings \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: GET" \
  -v
```

**Expected:** Should return 200 OK with CORS headers

---

## 📋 Database Setup Checklist

### **1. Verify Tables Exist**

Run in Supabase SQL Editor:
```sql
-- Check if all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'creators', 
    'printers', 
    'occasions', 
    'prompt_packs', 
    'prompt_templates', 
    'wall_art_orders'
  );
```

### **2. Run Database Scripts**

Run `supabase/run_dependencies.sql` in Supabase SQL Editor:
- Creates database functions
- Adds missing columns
- Creates indexes

### **3. Verify Storage Bucket**

- Go to Supabase Dashboard → Storage
- Check if `template-images` bucket exists
- If not, create it (public)

---

## 🔍 Why CORS is Happening

### **Browser CORS Flow:**

1. **Browser sends OPTIONS request** (preflight)
   - Checks if server allows cross-origin requests
   - Origin: `http://localhost:3000`
   - Target: `https://dfnedzznfrilmmknnyff.supabase.co`

2. **Server must respond with:**
   - Status: `200 OK`
   - Headers: `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, etc.

3. **If OPTIONS fails:**
   - Browser blocks the actual request
   - Shows CORS error

### **Current Issue:**

The Edge Functions are **not deployed** or **not responding correctly** to OPTIONS requests.

---

## 🚀 Quick Fix Steps

### **1. Deploy Functions (CRITICAL)**

```bash
supabase functions deploy portal-creators
supabase functions deploy portal-printers
supabase functions deploy portal-admin
supabase functions deploy shared-occasions
```

### **2. Verify Deployment**

```bash
supabase functions list
```

### **3. Test in Browser**

1. Open browser console (F12)
2. Try making a request
3. Check Network tab for OPTIONS request
4. Should see 200 OK response

### **4. If Still Failing:**

Check function logs:
```bash
supabase functions logs portal-printers --tail
```

---

## 📊 Table Structure Reference

See these files for table structures:
- `supabase/required_migrations.sql` - Table creation scripts
- `supabase/verify_table_columns.sql` - Column verification
- `supabase/show_table_structure.sql` - Table structure queries

---

## 🎯 Summary

**The CORS error is because:**
- ❌ Edge Functions are NOT deployed
- ❌ Functions can't respond to OPTIONS requests
- ❌ Browser blocks all requests

**Fix:**
1. ✅ Deploy all Edge Functions
2. ✅ Verify deployment
3. ✅ Test in browser

**Tables are already in Supabase** - you just need to deploy the functions!

