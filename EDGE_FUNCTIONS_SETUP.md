# Edge Functions Setup Guide

## 📋 Step 1: Inspect Your Database

**Before creating Edge Functions, check your database structure:**

1. **Go to Supabase Dashboard** → SQL Editor
2. **Run these SQL files** (in order):

   ```
   supabase/inspect_database.sql          → See all tables
   supabase/required_tables_check.sql     → Check what's missing
   supabase/show_table_structure.sql      → See detailed structure
   ```

3. **Review the results** - Note which tables/columns exist

---

## 🔧 Step 2: Run Required Migrations

**If tables/columns are missing, run:**

```
supabase/required_migrations.sql
```

This will:
- Add missing columns
- Create indexes
- Set up constraints

**Note:** Only run if columns are actually missing!

---

## 📦 Step 3: Create Database Functions

**Run this SQL:**

```
supabase/database_functions.sql
```

This creates:
- `increment_template_count()` - Updates pack template count
- `decrement_template_count()` - Decreases pack template count
- `accept_print_job()` - Handles job acceptance with race condition protection

---

## 🚀 Step 4: Set Up Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Initialize (in your project root)
supabase init

# Link to your project
supabase link --project-ref your-project-ref
```

**Get project-ref from:** Supabase Dashboard → Settings → General → Reference ID

---

## 📁 Step 5: Edge Functions Structure

I've created these files:

```
supabase/functions/
├── portal-creators/
│   └── index.ts          # All creator endpoints
├── portal-printers/
│   └── index.ts          # All printer endpoints
├── shared-occasions/
│   └── index.ts          # Occasions (shared)
└── _shared/
    └── cors.ts           # CORS headers
```

---

## 🚀 Step 6: Deploy Edge Functions

```bash
# Deploy all functions
supabase functions deploy portal-creators
supabase functions deploy portal-printers
supabase functions deploy shared-occasions

# Or deploy all at once
supabase functions deploy
```

---

## 🔐 Step 7: Set Up Storage Bucket

**In Supabase Dashboard:**

1. Go to **Storage**
2. Click **"New bucket"**
3. Name: `template-images`
4. **Public bucket**: ✅ Yes
5. Click **"Create bucket"**

---

## ✅ Step 8: Update Portal to Use Edge Functions

**Next, I'll update `services/api.ts` to call Edge Functions instead of backend API.**

---

## 📝 Quick Reference

### Edge Function URLs:

After deployment, your functions will be at:
```
https://your-project.supabase.co/functions/v1/portal-creators
https://your-project.supabase.co/functions/v1/portal-printers
https://your-project.supabase.co/functions/v1/shared-occasions
```

### Environment Variables (for portal):

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

**No need for VITE_API_BASE_URL anymore!**

---

## 🎯 Next Steps

1. ✅ Run inspection SQL to see your database
2. ✅ Run migrations if needed
3. ✅ Create database functions
4. ✅ Deploy Edge Functions
5. ✅ Update portal code (I'll do this next)

**Share the results of the inspection SQL and I'll help you proceed!**

