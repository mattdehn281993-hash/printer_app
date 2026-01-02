# 🚀 Complete Setup Guide

## Step 1: Install Dependencies

Run this command in your terminal:

```bash
npm install
```

This will install:
- ✅ React 19 & React DOM
- ✅ React Router DOM v7
- ✅ Supabase JS Client
- ✅ Lucide React (icons)
- ✅ TypeScript & Vite
- ✅ All dev dependencies

---

## Step 2: Set Up Environment Variables

### Create `.env` file:

1. Copy the example file:
   ```bash
   cp .env.example .env
   ```

2. Open `.env` and add your Supabase credentials:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```

### Get Supabase Credentials:

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon/public key** → `VITE_SUPABASE_ANON_KEY`

---

## Step 3: Verify Files Exist

Make sure these files exist:
- ✅ `index.css` - Base styles (created)
- ✅ `.env` - Environment variables (you need to create)
- ✅ `package.json` - Dependencies (exists)

---

## Step 4: Start Development Server

```bash
npm run dev
```

The app should open at: **http://localhost:3000**

---

## Step 5: Troubleshooting Blank Screen

### If you see a blank purple screen:

1. **Check Browser Console** (F12):
   - Look for errors in the Console tab
   - Common errors:
     - `VITE_SUPABASE_URL is not defined` → Missing `.env` file
     - `Failed to fetch` → Supabase URL is wrong
     - `Module not found` → Run `npm install`

2. **Verify Environment Variables**:
   ```bash
   # Check if .env file exists
   ls -la .env
   
   # On Windows:
   dir .env
   ```

3. **Check Network Tab** (F12 → Network):
   - Are requests to Supabase failing?
   - Are assets loading (CSS, JS)?

4. **Clear Browser Cache**:
   - Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)

---

## Step 6: Test Authentication

1. Go to: `http://localhost:3000`
2. You should see the **Role Selection** page
3. Click **Creator** or **Printer**
4. Try to sign up or log in

---

## Common Issues & Fixes

### Issue: `Cannot find module 'react'`
**Fix:**
```bash
npm install
```

### Issue: `VITE_SUPABASE_URL is not defined`
**Fix:**
- Create `.env` file with Supabase credentials
- Restart dev server: `npm run dev`

### Issue: Blank screen with no errors
**Fix:**
- Check browser console for React errors
- Verify `index.css` exists
- Check if `index.tsx` is loading

### Issue: `Failed to load resource`
**Fix:**
- Check Supabase URL is correct
- Verify network connection
- Check Supabase project is active

---

## 📋 Quick Checklist

- [ ] Run `npm install`
- [ ] Create `.env` file with Supabase credentials
- [ ] Verify `index.css` exists
- [ ] Run `npm run dev`
- [ ] Open browser console (F12) to check for errors
- [ ] Test authentication flow

---

## 🆘 Still Having Issues?

1. **Check terminal output** - Look for error messages
2. **Check browser console** - Look for JavaScript errors
3. **Verify Supabase project** - Make sure it's active and credentials are correct
4. **Check file structure** - Make sure all files are in the right place

---

## Next Steps After Setup

1. ✅ Run database dependencies: `supabase/run_dependencies.sql`
2. ✅ Create storage bucket: `template-images`
3. ✅ Deploy Edge Functions (optional)
4. ✅ Test the full flow

