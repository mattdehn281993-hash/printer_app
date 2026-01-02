# 🚀 Edge Functions Deployment Guide

**Status:** ⚠️ **REQUIRED BEFORE PRODUCTION**

This guide walks you through deploying all Edge Functions to Supabase.

---

## 📋 Prerequisites

1. ✅ Supabase CLI installed: `npm install -g supabase`
2. ✅ Logged in to Supabase: `supabase login`
3. ✅ Linked to your project: `supabase link --project-ref your-project-ref`
4. ✅ Environment variables set (see [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md))

---

## 🔧 Setup Steps

### **1. Install Supabase CLI (if not already installed)**

```bash
npm install -g supabase
```

### **2. Login to Supabase**

```bash
supabase login
```

This will open a browser window for authentication.

### **3. Link to Your Project**

```bash
supabase link --project-ref your-project-ref
```

**Find your project ref:**
- Go to Supabase Dashboard → **Settings** → **General**
- Look for **Reference ID** (e.g., `abcdefghijklmnop`)

### **4. Verify Link**

```bash
supabase status
```

You should see your project details.

---

## 📦 Deploy Edge Functions

### **Available Functions:**

1. **portal-orders** - Receives orders from main app
2. **portal-creators** - Creator-specific endpoints (if used)
3. **portal-printers** - Printer-specific endpoints (if used)
4. **portal-admin** - Admin endpoints (if used)

### **Deploy All Functions**

```bash
# Deploy all functions at once
supabase functions deploy

# Or deploy individually
supabase functions deploy portal-orders
supabase functions deploy portal-creators
supabase functions deploy portal-printers
supabase functions deploy portal-admin
```

### **Deploy with Environment Variables**

Secrets set in Supabase Dashboard are automatically available. To set secrets:

```bash
# Set a secret
supabase secrets set PRINTER_APP_API_KEY=your-generated-key-here

# Set multiple secrets
supabase secrets set PRINTER_APP_API_KEY=key1 MAIN_APP_URL=https://your-app.com ENVIRONMENT=production
```

---

## ✅ Verification Steps

### **1. List Deployed Functions**

```bash
supabase functions list
```

You should see all your functions listed.

### **2. Test portal-orders Function**

```bash
# Test with valid API key (should return 400 - missing required fields, not 401)
curl -X POST https://your-project.supabase.co/functions/v1/portal-orders \
  -H "Authorization: Bearer YOUR_PRINTER_APP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "jobId": "test-123",
    "upscaledImageUrl": "https://example.com/image.jpg",
    "deliveryDetails": {
      "name": "Test User",
      "phone": "+1234567890",
      "address": "123 Test St",
      "city": "Test City"
    }
  }'
```

**Expected response:** 
- ✅ `200` with success message = API key is correct
- ✅ `401` = API key is wrong or missing
- ✅ `400` = Missing required fields (this is OK - means authentication passed!)

### **3. Test CORS Preflight**

```bash
curl -X OPTIONS https://your-project.supabase.co/functions/v1/portal-orders \
  -H "Origin: https://your-main-app.com" \
  -v
```

**Expected:** 
- ✅ `204 No Content` with CORS headers
- ✅ `Access-Control-Allow-Origin` header present

---

## 🔍 Function URLs

After deployment, your functions will be available at:

```
https://your-project-ref.supabase.co/functions/v1/portal-orders
https://your-project-ref.supabase.co/functions/v1/portal-creators
https://your-project-ref.supabase.co/functions/v1/portal-printers
https://your-project-ref.supabase.co/functions/v1/portal-admin
```

**Save these URLs** - you'll need them in your main app configuration.

---

## 📝 Main App Configuration

After deployment, update your main app with:

```env
# Main App .env
PRINTER_APP_API_URL=https://your-project-ref.supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-generated-api-key-here
```

---

## 🐛 Troubleshooting

### **"Function not found" error**

- Verify function is deployed: `supabase functions list`
- Check function name matches exactly (case-sensitive)
- Ensure you're using the correct project ref

### **"PRINTER_APP_API_KEY is not configured"**

- Verify secret is set: Check Supabase Dashboard → Edge Functions → Secrets
- Or set via CLI: `supabase secrets set PRINTER_APP_API_KEY=your-key`
- Redeploy function after setting secret

### **CORS errors**

- Verify `MAIN_APP_URL` secret is set (if using origin validation)
- Check `supabase/functions/_shared/cors.ts` configuration
- Ensure your production domain is in allowed origins list

### **"Module not found" errors**

- Check all imports in Edge Function code
- Verify `_shared/` files are accessible
- Re-deploy after fixing imports

---

## 📋 Deployment Checklist

- [ ] Supabase CLI installed and logged in
- [ ] Project linked: `supabase link`
- [ ] All Edge Functions deployed
- [ ] Secrets set (PRINTER_APP_API_KEY, MAIN_APP_URL, etc.)
- [ ] Functions tested and responding correctly
- [ ] CORS configured and working
- [ ] Function URLs saved for main app configuration
- [ ] Main app configured with correct URLs and API keys

---

## 🔗 Next Steps

1. ✅ Deploy all Edge Functions
2. ⏭️ [Verify Database Setup](./DATABASE_VERIFICATION.md)
3. ⏭️ [Verify RLS Policies](./RLS_VERIFICATION.md)
4. ⏭️ [Final Security Review](./DEPLOYMENT_READINESS_REVIEW.md)

