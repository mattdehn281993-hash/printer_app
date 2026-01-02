# 🚀 Edge Functions Deployment Guide

## ✅ Code Migration Complete!

All API endpoints have been updated to use Supabase Edge Functions:
- ✅ `utils/apiClient.ts` - Now points to Edge Functions
- ✅ `services/api.ts` - All endpoints updated

---

## 📋 Deployment Steps

### **Step 1: Install Supabase CLI** (if not already installed)

```bash
npm install -g supabase
```

Or use npx:
```bash
npx supabase --version
```

### **Step 2: Login to Supabase**

```bash
supabase login
```

This will open your browser to authenticate.

### **Step 3: Link Your Project**

```bash
# Get your project reference ID from Supabase Dashboard
# Go to: Settings → General → Reference ID

supabase link --project-ref dfnedzznfrilmmknnyff
```

### **Step 4: Deploy Edge Functions**

```bash
# Deploy creator functions
supabase functions deploy portal-creators

# Deploy printer functions
supabase functions deploy portal-printers

# Deploy occasions function
supabase functions deploy shared-occasions
```

**Expected output:**
```
Deploying portal-creators...
Function portal-creators deployed successfully
```

---

## 🗄️ Database Setup

### **Step 5: Run Database Scripts**

1. Open **Supabase Dashboard** → **SQL Editor**
2. Run `supabase/run_dependencies.sql`
   - Creates database functions
   - Adds missing columns (if needed)
   - Creates indexes

3. Verify with `supabase/verify_dependencies.sql`

---

## 📦 Storage Setup

### **Step 6: Create Storage Bucket**

1. Go to **Supabase Dashboard** → **Storage**
2. Click **New bucket**
3. Name: `template-images`
4. **Public bucket**: ✅ Yes
5. Click **Create**

**Or via SQL:**
```sql
-- See: supabase/STORAGE_SETUP.md
INSERT INTO storage.buckets (id, name, public)
VALUES ('template-images', 'template-images', true);
```

---

## ✅ Verification

### **Step 7: Test the Integration**

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Test Authentication:**
   - Sign up as Creator
   - Sign up as Printer
   - Login/logout

3. **Test Creator Features:**
   - View dashboard
   - Create pack
   - Add template (with image upload)
   - View templates

4. **Test Printer Features:**
   - View jobs
   - Accept job
   - View stats
   - Update settings

---

## 🔍 Troubleshooting

### **Error: "Function not found"**
**Fix:** Make sure functions are deployed:
```bash
supabase functions list
```

### **Error: "Unauthorized"**
**Fix:** Check authentication token is being sent:
- Open browser console (F12)
- Check Network tab for API calls
- Verify `Authorization` header is present

### **Error: "Storage bucket not found"**
**Fix:** Create the `template-images` bucket in Supabase Dashboard

### **Error: "Database function not found"**
**Fix:** Run `supabase/run_dependencies.sql` in SQL Editor

---

## 📝 Environment Variables

Make sure your `.env` file has:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

**Note:** `VITE_API_BASE_URL` is no longer needed! ✅

---

## 🎯 Next Steps After Deployment

1. ✅ Test all features end-to-end
2. ✅ Verify image uploads work
3. ✅ Check error handling
4. ✅ Test with real data

---

## 📊 Edge Functions Endpoints

### **portal-creators:**
- `GET /portal-creators/me` - Get creator profile
- `GET /portal-creators/stats` - Get stats
- `GET /portal-creators/packs` - List packs
- `POST /portal-creators/packs` - Create pack
- `PUT /portal-creators/packs/:id` - Update pack
- `DELETE /portal-creators/packs/:id` - Delete pack
- `GET /portal-creators/packs/:id/templates` - Get templates
- `POST /portal-creators/templates` - Create template
- `PUT /portal-creators/templates/:id` - Update template
- `DELETE /portal-creators/templates/:id` - Delete template

### **portal-printers:**
- `GET /portal-printers/jobs` - List jobs
- `POST /portal-printers/jobs/:jobId/accept` - Accept job
- `GET /portal-printers/stats` - Get stats
- `GET /portal-printers/settings` - Get settings
- `PUT /portal-printers/settings` - Update settings

### **shared-occasions:**
- `GET /shared-occasions/` - List occasions
- `POST /shared-occasions/` - Create occasion

---

## 🎉 You're Ready!

Once deployed, your app will be fully functional with Edge Functions! 🚀

