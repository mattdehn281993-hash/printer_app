# 🔗 PRINTER_APP_API_URL Explanation

**Quick Answer:** `PRINTER_APP_API_URL` is the URL of your portal-orders Edge Function that the **main app** uses to send orders to the portal app.

---

## 📍 What is PRINTER_APP_API_URL?

`PRINTER_APP_API_URL` is the **full URL** to your `portal-orders` Edge Function endpoint.

**Format:**
```
https://[your-project-ref].supabase.co/functions/v1/portal-orders
```

**Example:**
```
https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-orders
```

---

## 🎯 Where is it Used?

**PRINTER_APP_API_URL is used in the MAIN APP** (not the portal app).

The main app needs this URL to send orders to the portal app.

---

## 🔍 How to Find It

### **Step 1: Find Your Supabase Project Reference**

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Settings** → **API**
4. Look for **Project URL** - it contains your project ref

**Example Project URL:**
```
https://dfnedzznfrilmmknnyff.supabase.co
```

**Project Ref:** `dfnedzznfrilmmknnyff` (the part before `.supabase.co`)

---

### **Step 2: Build the API URL**

Use this format:
```
https://[project-ref].supabase.co/functions/v1/portal-orders
```

**Replace `[project-ref]`** with your actual project reference.

**Example:**
- Project URL: `https://dfnedzznfrilmmknnyff.supabase.co`
- Project Ref: `dfnedzznfrilmmknnyff`
- **API URL:** `https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-orders`

---

### **Step 3: Verify After Deployment**

After deploying the Edge Function, you can verify the URL:

```bash
# List all Edge Functions
supabase functions list

# Output will show:
# portal-orders  https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-orders
```

---

## 📝 Where to Set It

**This is set in the MAIN APP's `.env` file** (not the portal app).

**Main App `.env` file:**
```env
# Portal App Integration
PRINTER_APP_API_URL=https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-generated-api-key-here
```

---

## 🔄 Complete Flow

```
┌─────────────┐                                    ┌─────────────────┐
│  Main App   │                                    │   Portal App    │
│             │                                    │                 │
│  Creates    │  POST to PRINTER_APP_API_URL      │  Receives       │
│  Order      │  ────────────────────────────────> │  Order          │
│             │  Authorization: Bearer {API_KEY}  │                 │
│             │                                    │                 │
│  .env:      │                                    │  Supabase       │
│  PRINTER_   │                                    │  Dashboard:     │
│  APP_API_   │                                    │  PRINTER_APP_   │
│  URL=...    │                                    │  API_KEY=...    │
└─────────────┘                                    └─────────────────┘
```

---

## ✅ Quick Checklist

- [ ] Found your Supabase project reference
- [ ] Built the API URL: `https://[project-ref].supabase.co/functions/v1/portal-orders`
- [ ] Deployed the `portal-orders` Edge Function
- [ ] Verified the URL works (can test with curl)
- [ ] Set `PRINTER_APP_API_URL` in main app's `.env` file
- [ ] Set `PRINTER_APP_API_KEY` in main app's `.env` file

---

## 🧪 Test the URL

After deployment, test the URL:

```bash
# Test with curl (should return 401 - missing API key, which is expected)
curl -X POST https://[your-project-ref].supabase.co/functions/v1/portal-orders \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Expected response:**
```json
{
  "success": false,
  "error": "Authorization header is required",
  "code": "MISSING_AUTH"
}
```

This confirms the URL is correct! The 401 is expected because we didn't send the API key.

---

## 📚 Related Documentation

- [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md) - Complete environment variables guide
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) - How to deploy Edge Functions
- [DEVELOPMENT_SETUP.md](./DEVELOPMENT_SETUP.md) - Development setup guide

---

## ❓ Common Questions

**Q: Do I set this in the portal app or main app?**  
A: **Main app** - This is where the main app sends orders TO the portal app.

**Q: What if I haven't deployed the Edge Function yet?**  
A: Deploy first, then use the URL that Supabase gives you after deployment.

**Q: Can I use a different port for development?**  
A: Edge Functions don't use ports - they're cloud functions with fixed URLs. The URL is the same for dev and production.

**Q: What if the URL doesn't work?**  
A: 
1. Check you deployed the function: `supabase functions list`
2. Verify the project ref is correct
3. Make sure the function name is `portal-orders` (not `portal_orders` or `portalOrders`)

