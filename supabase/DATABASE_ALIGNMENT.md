# Database Alignment Summary

## ✅ Current Database Structure

Based on your database indexes and `wall_art_orders` table structure, here's what we have:

### **wall_art_orders** Table
- ✅ `id` (uuid, primary key)
- ✅ `status` (varchar, default: 'pending_acceptance')
- ✅ `accepted_by_printer_id` (uuid, nullable)
- ✅ `job_id` (varchar, unique)
- ✅ `delivery_city`, `delivery_address`, `delivery_state`
- ✅ `frame_size` (varchar)
- ✅ `upscaled_image_url` (text)
- ✅ `original_image_url` (text)
- ✅ `credits_used` (integer, default: 0)
- ✅ `created_at`, `updated_at`
- ❓ `price_naira` - **May be missing** (Edge Functions will calculate from `credits_used`)
- ❓ `preview_image_url` - **May be missing** (Edge Functions will use `original_image_url` as fallback)
- ❓ `artwork_name` - **May be missing** (Edge Functions will use `delivery_name` as fallback)

### **Other Tables** (Verified via Indexes)
- ✅ `creators` - Has indexes for `user_id`, `email`, `approval_status`, `is_approved`
- ✅ `printers` - Has indexes for `user_id`, `email`, `cities_served`, `is_active`, `is_approved`
- ✅ `prompt_packs` - Has index for `creator_id`
- ✅ `prompt_templates` - Has indexes for `creator_id`, `prompt_pack_id`
- ✅ `occasions` - Exists

---

## 🔧 Edge Functions Updates

### **1. Printer Jobs Endpoint** (`/jobs`)
**Updated to handle missing columns gracefully:**

```typescript
// Falls back if columns don't exist:
artwork_name: job.artwork_name || job.delivery_name || 'Artwork'
price_naira: job.price_naira || job.credits_used * 700 || 0
preview_image_url: job.preview_image_url || job.original_image_url || job.upscaled_image_url
```

### **2. Printer Stats Endpoint** (`/stats`)
**Updated revenue calculation:**

```typescript
// Uses price_naira if exists, otherwise calculates from credits
totalRevenue = jobs.reduce((sum, job) => {
  if (job.price_naira) return sum + job.price_naira
  else if (job.credits_used) return sum + (job.credits_used * 700)
  return sum
}, 0)
```

---

## 📋 Optional: Add Missing Columns

If you want to add the missing columns for better data consistency, run:

```sql
-- See: supabase/add_missing_columns.sql
```

**This will add:**
1. `price_naira` - Auto-calculated from `credits_used * 700`
2. `preview_image_url` - For job previews (defaults to `original_image_url`)
3. `artwork_name` - For job display (defaults to `delivery_name`)

**Note:** Edge Functions work **without** these columns (using fallbacks), so this is optional.

---

## ✅ Verification Steps

### **1. Check Missing Columns**
Run in Supabase SQL Editor:
```sql
-- See: supabase/verify_table_columns.sql
```

### **2. Test Edge Functions**
1. Deploy Edge Functions:
   ```bash
   supabase functions deploy portal-printers
   supabase functions deploy portal-creators
   ```

2. Test endpoints:
   - `GET /portal-printers/jobs` - Should return jobs with fallback values
   - `GET /portal-printers/stats` - Should calculate revenue correctly
   - `GET /portal-creators/packs` - Should return packs

### **3. Verify Frontend Integration**
- Printer dashboard should show jobs correctly
- Stats should display revenue
- Creator templates should upload and display

---

## 🎯 Next Steps

1. **Run verification SQL** to check which columns exist
2. **Optionally add missing columns** if you want explicit fields
3. **Deploy Edge Functions** to Supabase
4. **Update frontend** to use Edge Functions instead of backend API
5. **Test end-to-end** flow

---

## 📝 Edge Functions Status

✅ **Updated and ready:**
- `portal-printers/index.ts` - Handles missing columns gracefully
- `portal-creators/index.ts` - Uses correct column names

✅ **Fallback logic:**
- Missing `price_naira` → Calculates from `credits_used * 700`
- Missing `preview_image_url` → Uses `original_image_url`
- Missing `artwork_name` → Uses `delivery_name`

---

## 🔗 Related Files

- `supabase/add_missing_columns.sql` - Optional SQL to add columns
- `supabase/verify_table_columns.sql` - Check which columns exist
- `supabase/functions/portal-printers/index.ts` - Printer Edge Function
- `supabase/functions/portal-creators/index.ts` - Creator Edge Function

