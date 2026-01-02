# Deployment Strategy Guide

## 🎯 Recommendation: **Separate Project, Shared Backend**

Since both apps share the same backend, I recommend deploying them as **separate frontend projects** that connect to the **same backend API**.

## ✅ Recommended Approach

### Option 1: Separate Projects (Recommended)

**Why?**
- ✅ Independent deployments (one app can update without affecting the other)
- ✅ Easier to manage different domains/subdomains
- ✅ Better for scaling (can scale each app independently)
- ✅ Clear separation of concerns
- ✅ Easier debugging and monitoring per app

**Structure:**
```
Backend API (Render/Vercel)
├── Handles all database operations
├── Validates Supabase tokens
└── Serves both frontends

Creators Portal (Render/Vercel/Netlify)
├── Creator-specific UI
└── Points to shared backend

Printers Portal (Render/Vercel/Netlify)
├── Printer-specific UI
└── Points to shared backend
```

**Deployment:**
- **Backend**: Deploy to Render/Vercel (one service)
- **Creators Portal**: Deploy to Render/Vercel/Netlify (separate service)
- **Printers Portal**: Deploy to Render/Vercel/Netlify (separate service)

### Option 2: Same Project (Monorepo)

**If you want everything in one repo:**
```
Project Root
├── backend/          # Backend API
├── creators-portal/  # Creators frontend
└── printers-portal/  # Printers frontend
```

**Deploy as:**
- Backend: One service
- Creators Portal: One service
- Printers Portal: One service

## 🚀 Deployment Steps (Render)

### 1. Backend Deployment

**Create Render Service:**
1. Go to Render Dashboard
2. New → Web Service
3. Connect your backend repository
4. Configure:
   - **Build Command**: `npm install && npm run build` (or your build command)
   - **Start Command**: `npm start` (or your start command)
   - **Environment Variables**:
     - `SUPABASE_URL`
     - `SUPABASE_SERVICE_KEY`
     - `DATABASE_URL`
     - `CORS_ORIGIN` (frontend URLs)

### 2. Creators Portal Deployment

**Create Render Static Site or Web Service:**

**Option A: Static Site (Recommended for React apps)**
1. New → Static Site
2. Connect repository
3. Configure:
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
   - **Environment Variables**:
     - `VITE_API_BASE_URL=https://your-backend.onrender.com`
     - `VITE_SUPABASE_URL=https://your-project.supabase.co`
     - `VITE_SUPABASE_ANON_KEY=your-anon-key`

**Option B: Web Service (If you need SSR)**
1. New → Web Service
2. Configure as above but use:
   - **Start Command**: `npm run preview` (for Vite)

### 3. Printers Portal Deployment

**Same as Creators Portal** but:
- Different repository/branch OR
- Different environment variables
- Different service name

## 🔧 Environment Configuration

### Backend (.env)
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-key
DATABASE_URL=your-database-url
CORS_ORIGIN=https://creators-portal.onrender.com,https://printers-portal.onrender.com
PORT=4000
```

### Creators Portal (.env.production)
```env
VITE_API_BASE_URL=https://your-backend.onrender.com
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Printers Portal (.env.production)
```env
VITE_API_BASE_URL=https://your-backend.onrender.com
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## 📋 Render Deployment Checklist

### Backend
- [ ] Repository connected
- [ ] Build command configured
- [ ] Start command configured
- [ ] Environment variables set
- [ ] Database connected (if using Render Postgres)
- [ ] CORS configured for frontend URLs

### Creators Portal
- [ ] Repository connected
- [ ] Build command: `npm install && npm run build`
- [ ] Publish directory: `dist`
- [ ] Environment variables set
- [ ] Custom domain configured (optional)

### Printers Portal
- [ ] Repository connected
- [ ] Build command: `npm install && npm run build`
- [ ] Publish directory: `dist`
- [ ] Environment variables set
- [ ] Custom domain configured (optional)

## 🌐 Domain Setup

### Option 1: Subdomains
```
api.yourdomain.com       → Backend
creators.yourdomain.com  → Creators Portal
printers.yourdomain.com  → Printers Portal
```

### Option 2: Paths (Same Domain)
```
yourdomain.com          → Creators Portal (default)
yourdomain.com/printers → Printers Portal
yourdomain.com/api      → Backend API
```

### Option 3: Different Domains
```
creatorsportal.com      → Creators Portal
printersportal.com      → Printers Portal
api.yourdomain.com      → Backend
```

## 🐛 Common Issues & Solutions

### Issue 1: CORS Errors
**Solution**: Ensure backend `CORS_ORIGIN` includes both frontend URLs
```javascript
// Backend
const corsOptions = {
  origin: [
    'https://creators-portal.onrender.com',
    'https://printers-portal.onrender.com',
    'http://localhost:3000', // For development
    'http://localhost:5173', // For development
  ],
  credentials: true,
};
```

### Issue 2: Environment Variables Not Loading
**Solution**: 
- Restart Render service after adding env vars
- Use `VITE_` prefix for Vite environment variables
- Check build logs for errors

### Issue 3: Build Fails
**Solution**:
- Check Node version (should match local)
- Verify all dependencies are in `package.json`
- Check build logs for specific errors

### Issue 4: API Calls Fail
**Solution**:
- Verify `VITE_API_BASE_URL` is correct
- Check backend is running
- Verify CORS configuration
- Check network tab in browser console

## 📊 Cost Considerations

### Render Free Tier
- ✅ Free static sites
- ✅ Free web services (with limitations)
- ⚠️ Services sleep after 15 minutes of inactivity
- ⚠️ Limited build minutes

### Render Paid Tier
- ✅ No sleep
- ✅ More build minutes
- ✅ Better performance

## 🎯 Final Recommendation

**Deploy as 3 separate services:**
1. **Backend API** → Render Web Service
2. **Creators Portal** → Render Static Site
3. **Printers Portal** → Render Static Site

**Benefits:**
- ✅ Independent scaling
- ✅ Independent deployments
- ✅ Better error isolation
- ✅ Easier maintenance
- ✅ Can use different domains/subdomains

## 🔄 Continuous Deployment

### Automatic Deployments
- Push to `main` branch → Auto-deploy
- Configure in Render dashboard settings

### Manual Deployments
- Use Render dashboard to trigger manual deployments
- Useful for testing before production

## 📝 Post-Deployment Checklist

- [ ] Test authentication flow on production
- [ ] Verify API calls work
- [ ] Check CORS configuration
- [ ] Test on mobile devices
- [ ] Verify environment variables
- [ ] Set up error monitoring (Sentry, etc.)
- [ ] Configure analytics
- [ ] Set up SSL certificates (automatic on Render)

---

**Need help?** Check Render documentation or create deployment issues for troubleshooting.

