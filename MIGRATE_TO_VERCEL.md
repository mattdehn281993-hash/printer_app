# Migrate Portal to Vercel (Free & Separate)

## 🎯 The Problem

- Render free tier = **only 1 web service**
- Portal and main app conflict on same Render project
- URL confusion - can't tell which app you're accessing

## ✅ The Solution: Move Portal to Vercel

**Vercel is FREE and completely separate!**

### New Architecture:
```
Main App → Render (your existing service)
Portal → Vercel (NEW, separate, free)
Backend → Render (your existing service)
```

---

## 🚀 Step-by-Step Migration to Vercel

### Step 1: Create Vercel Account

1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub (free)
3. Connect your GitHub account

### Step 2: Deploy Portal to Vercel

1. **In Vercel Dashboard:**
   - Click "Add New Project"
   - Select your repository (or create new repo for portal)
   - Choose the branch/folder with portal code

2. **Configure Project:**
   - **Framework Preset**: Vite
   - **Root Directory**: (leave empty if portal is in root, or enter folder name)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist` (or `build` if that's what you're using)

3. **Environment Variables:**
   Add these in Vercel:
   ```
   VITE_API_BASE_URL=https://your-backend.onrender.com
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

4. **Deploy!**
   - Click "Deploy"
   - Wait 2-3 minutes
   - Get your new URL: `https://your-portal.vercel.app`

### Step 3: Update Backend CORS

In your **Backend Render service**, update CORS:

```
CORS_ORIGIN=https://your-main-app.onrender.com,https://your-portal.vercel.app
```

Restart backend.

### Step 4: Remove Portal from Render

1. Go to Render dashboard
2. Delete the portal static site (if you created one)
3. Keep only:
   - Main App
   - Backend API

---

## ✅ Benefits

- ✅ **Completely separate** - No confusion
- ✅ **Free** - Vercel free tier is generous
- ✅ **Fast** - Vercel CDN is very fast
- ✅ **Easy** - Automatic deployments from GitHub
- ✅ **Different URL** - Clear separation

---

## 🌐 Your URLs After Migration

```
Main App:    https://your-main-app.onrender.com
Portal:      https://your-portal.vercel.app  (NEW!)
Backend:     https://your-backend.onrender.com
```

**No confusion - completely separate!**

---

## 📋 Quick Checklist

- [ ] Create Vercel account
- [ ] Deploy portal to Vercel
- [ ] Add environment variables
- [ ] Get new portal URL
- [ ] Update backend CORS
- [ ] Test portal on Vercel
- [ ] Remove portal from Render (if exists)
- [ ] Share new portal URL with users

---

## 🎯 Alternative: Netlify

If you prefer Netlify instead of Vercel:

1. Go to [netlify.com](https://netlify.com)
2. Sign up with GitHub
3. "Add new site" → "Import from Git"
4. Same configuration as Vercel
5. Get URL: `https://your-portal.netlify.app`

**Both Vercel and Netlify are free and work great!**

---

**Ready to migrate?** Follow the steps above and you'll have a completely separate portal with no confusion!

