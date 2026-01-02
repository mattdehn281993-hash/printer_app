# Complete Vercel Deployment Guide

## 🎯 Why Vercel?

- ✅ **FREE** - No credit card needed
- ✅ **Separate from Render** - No conflicts
- ✅ **Fast CDN** - Global edge network
- ✅ **Auto-deploy** - Deploys on every Git push
- ✅ **Easy setup** - 5 minutes to deploy

---

## 📝 Step 1: Prepare Your Code

### Option A: Portal in Same Repo (Subfolder)

If portal is in a subfolder like `creators-portal/`:

1. **In Vercel:**
   - Root Directory: `creators-portal`
   - Build Command: `cd creators-portal && npm install && npm run build`
   - Output Directory: `dist` (or `build`)

### Option B: Portal in Separate Repo (Recommended)

**Best for clarity:**

1. **Create new GitHub repo:**
   - Name: `fotostudio-portal` (or any name)
   - Make it public or private

2. **Push portal code:**
   ```bash
   # In your portal folder
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/fotostudio-portal.git
   git push -u origin main
   ```

3. **In Vercel:**
   - Connect this new repo
   - Root Directory: (empty)
   - Build Command: `npm install && npm run build`
   - Output Directory: `dist` (or `build`)

---

## 🚀 Step 2: Deploy to Vercel

### Via Vercel Dashboard:

1. **Go to vercel.com** and sign in with GitHub

2. **Click "Add New Project"**

3. **Import Git Repository:**
   - Select your repo (new repo or existing)
   - Click "Import"

4. **Configure Project:**
   ```
   Framework Preset: Vite
   Root Directory: (empty or folder name)
   Build Command: npm run build
   Output Directory: dist
   Install Command: npm install
   ```

5. **Environment Variables:**
   Click "Environment Variables" and add:
   ```
   VITE_API_BASE_URL = https://your-backend.onrender.com
   VITE_SUPABASE_URL = https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY = your-anon-key
   ```

6. **Deploy:**
   - Click "Deploy"
   - Wait 2-3 minutes
   - Get your URL: `https://your-portal.vercel.app`

---

## 🔧 Step 3: Configure Settings

### Build Settings:

```
Framework Preset: Vite
Root Directory: (empty or folder name)
Build Command: npm run build
Output Directory: dist (or build if that's what you use)
Install Command: npm install
```

### Node Version:

Vercel auto-detects, but you can set:
- Node.js Version: `18.x` or `20.x`

---

## 🌐 Step 4: Update Backend CORS

In your **Backend Render service**:

1. Go to Environment Variables
2. Update `CORS_ORIGIN`:
   ```
   CORS_ORIGIN=https://your-main-app.onrender.com,https://your-portal.vercel.app
   ```
3. Restart backend service

---

## ✅ Step 5: Test

1. **Visit your Vercel URL:**
   - Should see portal (not main app!)
   - No confusion!

2. **Test Authentication:**
   - Sign up as creator
   - Sign up as printer
   - Login works

3. **Test API Calls:**
   - Check browser console
   - Should connect to backend
   - No CORS errors

---

## 🔄 Step 6: Auto-Deployments

Vercel automatically:
- ✅ Deploys on every push to `main` branch
- ✅ Creates preview deployments for PRs
- ✅ Shows deployment status

**No manual deployment needed!**

---

## 🎯 Step 7: Custom Domain (Optional)

If you want a custom domain:

1. **In Vercel Dashboard:**
   - Go to your project
   - Settings → Domains
   - Add your domain

2. **Update DNS:**
   - Add CNAME record pointing to Vercel
   - Wait for DNS propagation

3. **Update Backend CORS:**
   - Add new domain to `CORS_ORIGIN`

---

## 📊 Final Architecture

```
┌─────────────────────────────────┐
│   Main App (Render)             │
│   https://main-app.onrender.com │
└─────────────────────────────────┘
              │
              │
              ▼
┌─────────────────────────────────┐
│   Backend API (Render)          │
│   https://backend.onrender.com  │
└─────────────────────────────────┘
              ▲
              │
              │
┌─────────────────────────────────┐
│   Portal (Vercel)               │
│   https://portal.vercel.app     │
└─────────────────────────────────┘
```

**All three are separate and clear!**

---

## 🐛 Troubleshooting

### Build Fails?

- Check build logs in Vercel
- Verify `Output Directory` matches your build output
- Check Node version

### CORS Errors?

- Update backend `CORS_ORIGIN` with Vercel URL
- Restart backend
- Check environment variables

### Wrong App Shows?

- Make sure you're visiting Vercel URL, not Render URL
- Clear browser cache
- Check you deployed the right repo/folder

---

## ✅ Success Checklist

- [ ] Portal deployed to Vercel
- [ ] Got new Vercel URL
- [ ] Environment variables set
- [ ] Backend CORS updated
- [ ] Portal loads correctly
- [ ] Authentication works
- [ ] API calls work
- [ ] No confusion with main app!

---

**You're done!** Your portal is now completely separate from your main app with no confusion!

