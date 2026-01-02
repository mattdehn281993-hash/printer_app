# Quick Start: Run Dependencies

## 🚀 Step-by-Step Setup

### **Step 1: Run Main Dependencies Script**

Copy and paste this entire file into **Supabase SQL Editor** and run:

📄 **File:** `supabase/run_dependencies.sql`

**This will:**
- ✅ Create 3 required database functions
- ✅ Add missing columns (if any)
- ✅ Create performance indexes
- ✅ Show verification report

---

### **Step 2: Verify Everything Works**

Run this to check status:

📄 **File:** `supabase/verify_dependencies.sql`

**Expected output:**
- ✅ All 3 functions exist
- ✅ All required columns exist
- ✅ All indexes created
- ✅ All tables exist

---

### **Step 3: Create Storage Bucket**

**Via Dashboard:**
1. Go to **Storage** → **New bucket**
2. Name: `template-images`
3. Public: ✅ **Yes**
4. Click **Create**

**Or see:** `supabase/STORAGE_SETUP.md` for SQL method

---

### **Step 4: Deploy Edge Functions**

```bash
# Deploy printer functions
supabase functions deploy portal-printers

# Deploy creator functions
supabase functions deploy portal-creators
```

---

## 📋 What Gets Created

### **Database Functions:**
1. `increment_template_count(pack_id)` - Updates pack template count
2. `decrement_template_count(pack_id)` - Decrements pack template count
3. `accept_print_job(job_id, printer_id)` - Handles job acceptance with race condition protection

### **Optional Columns (if missing):**
- `wall_art_orders.price_naira` - Price in Naira
- `wall_art_orders.preview_image_url` - Preview image URL
- `wall_art_orders.artwork_name` - Artwork name

### **Indexes:**
- `idx_wall_art_orders_printer_id` - Fast printer stats queries
- `idx_wall_art_orders_status_printer` - Fast job filtering

---

## ✅ Verification Checklist

After running scripts, verify:

- [ ] All 3 database functions exist
- [ ] Storage bucket `template-images` exists
- [ ] Edge Functions deployed successfully
- [ ] Can create templates (tests storage)
- [ ] Can accept jobs (tests functions)

---

## 🆘 Troubleshooting

**If functions fail:**
- Check you have `SECURITY DEFINER` permissions
- Verify tables exist: `creators`, `printers`, `prompt_packs`, `wall_art_orders`

**If storage fails:**
- Verify bucket `template-images` exists
- Check bucket is public or RLS policies are set

**If Edge Functions fail:**
- Check function logs in Supabase Dashboard
- Verify environment variables are set

---

## 📁 Files Reference

- `supabase/run_dependencies.sql` - **Main setup script** ⭐
- `supabase/verify_dependencies.sql` - Verification script
- `supabase/STORAGE_SETUP.md` - Storage bucket guide
- `supabase/DATABASE_ALIGNMENT.md` - Database structure details

