# Environment Variables Configuration Guide

This document explains all environment variables required for the FotoStudio AI Portal application.

---

## 📋 Required Environment Variables

### **Supabase Edge Functions**

These environment variables need to be set in your Supabase project's Edge Functions secrets.

#### 1. `PRINTER_APP_API_KEY` ⚠️ **REQUIRED**

**Purpose:** API key for securing the order reception endpoint (`portal-orders`)

**Description:** This key is used by the main FotoStudio AI app to authenticate when sending orders to the printer app.

**How to Generate:**
- Use a secure random string generator
- Recommended length: 32+ characters
- Example: `openssl rand -hex 32` or use a password generator

**Example Value:**
```
PRINTER_APP_API_KEY=sk_live_YOUR_API_KEY_HERE
```

**Where to Set:**
1. Go to Supabase Dashboard → Project Settings → Edge Functions
2. Add secret: `PRINTER_APP_API_KEY`
3. Paste your generated key

**Security Notes:**
- ⚠️ **NEVER commit this key to version control**
- 🔒 Keep it secure and rotate periodically
- 📝 Share only with the main app team

---

#### 2. `MAIN_APP_URL` ⚠️ **REQUIRED**

**Purpose:** URL of the main FotoStudio AI app API

**Description:** The base URL where the portal app will send status updates.

**Example Values:**
- **Development:** `http://localhost:4000`
- **Staging:** `https://api-staging.fotostudio-ai.com`
- **Production:** `https://api.fotostudio-ai.com`

**Where to Set:**
1. Go to Supabase Dashboard → Project Settings → Edge Functions
2. Add secret: `MAIN_APP_URL`
3. Paste your main app URL

**Important:**
- ⚠️ **No trailing slash** (e.g., use `https://api.fotostudio-ai.com` not `https://api.fotostudio-ai.com/`)
- ✅ Must be accessible from Supabase Edge Functions (public URL)

---

#### 3. `MAIN_APP_API_KEY` ⚠️ **OPTIONAL**

**Purpose:** API key for authenticating status update requests to the main app

**Description:** If the main app requires API key authentication for status updates, set this variable.

**Required:** Only if the main app's `/api/print-job/:jobId/status` endpoint requires authentication.

**Example Value:**
```
MAIN_APP_API_KEY=main_app_secret_key_12345
```

**Where to Set:**
1. Go to Supabase Dashboard → Project Settings → Edge Functions
2. Add secret: `MAIN_APP_API_KEY`
3. Paste the main app's API key

**Note:** If not set, status updates will be sent without authentication (only if main app allows this).

---

#### 4. `SUPABASE_URL` ✅ **AUTO-CONFIGURED**

**Purpose:** Supabase project URL

**Description:** Automatically configured by Supabase Edge Functions. Usually doesn't need to be set manually.

**Default:** Provided by Supabase runtime

---

#### 5. `SUPABASE_SERVICE_ROLE_KEY` ✅ **AUTO-CONFIGURED**

**Purpose:** Supabase service role key for full database access

**Description:** Automatically configured by Supabase Edge Functions. Usually doesn't need to be set manually.

**Default:** Provided by Supabase runtime

**Security Note:** ⚠️ **NEVER expose this key publicly** - it has full database access.

---

## 🚀 Setup Instructions

### **Step 1: Generate API Keys**

```bash
# Generate PRINTER_APP_API_KEY
openssl rand -hex 32

# Or use a password generator
# Recommended: 32+ character random string
```

### **Step 2: Set Environment Variables in Supabase**

#### **Via Supabase Dashboard:**

1. Go to your Supabase project dashboard
2. Navigate to **Project Settings** → **Edge Functions**
3. Scroll to **Secrets** section
4. Add each secret:
   - Click **Add Secret**
   - Enter secret name (e.g., `PRINTER_APP_API_KEY`)
   - Enter secret value
   - Click **Save**

#### **Via Supabase CLI:**

```bash
# Install Supabase CLI (if not installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Set secrets
supabase secrets set PRINTER_APP_API_KEY=your-api-key-here
supabase secrets set MAIN_APP_URL=https://api.fotostudio-ai.com
supabase secrets set MAIN_APP_API_KEY=your-main-app-api-key  # Optional

# Verify secrets are set
supabase secrets list
```

### **Step 3: Share API Key with Main App Team**

1. Share `PRINTER_APP_API_KEY` with the main FotoStudio AI app team
2. They need to configure it in their app as `PRINTER_APP_API_KEY`
3. They will use it in requests: `Authorization: Bearer {PRINTER_APP_API_KEY}`

---

## 🔍 Verification

### **Check if Secrets are Set:**

```bash
# Via Supabase CLI
supabase secrets list

# Or check in Supabase Dashboard
# Project Settings → Edge Functions → Secrets
```

### **Test Configuration:**

1. **Test Order Reception:**
   ```bash
   curl -X POST https://your-project.supabase.co/functions/v1/portal-orders \
     -H "Authorization: Bearer YOUR_PRINTER_APP_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "jobId": "WA-TEST-123",
       "upscaledImageUrl": "https://example.com/image.jpg",
       "deliveryDetails": {
         "name": "Test User",
         "phone": "08012345678",
         "address": "123 Test St",
         "city": "Lagos"
       }
     }'
   ```

2. **Check Logs:**
   ```bash
   # View Edge Function logs
   supabase functions logs portal-orders --tail
   supabase functions logs portal-printers --tail
   ```

---

## 📝 Environment Variables Summary

| Variable | Required | Purpose | Where to Get |
|----------|----------|---------|--------------|
| `PRINTER_APP_API_KEY` | ✅ Yes | Secure order reception endpoint | Generate (see above) |
| `MAIN_APP_URL` | ✅ Yes | Main app API URL | From main app team |
| `MAIN_APP_API_KEY` | ⚠️ Optional | Authenticate status updates | From main app team (if required) |
| `SUPABASE_URL` | ✅ Auto | Supabase project URL | Auto-configured |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ Auto | Database access | Auto-configured |

---

## 🔒 Security Best Practices

1. **Never commit secrets to version control**
   - Use `.env.example` for documentation
   - Add `.env` to `.gitignore`
   - Use Supabase secrets for production

2. **Rotate keys periodically**
   - Rotate `PRINTER_APP_API_KEY` every 90 days
   - Update in both portal app and main app

3. **Use different keys for different environments**
   - Development: `PRINTER_APP_API_KEY_DEV`
   - Staging: `PRINTER_APP_API_KEY_STAGING`
   - Production: `PRINTER_APP_API_KEY_PROD`

4. **Monitor usage**
   - Check Edge Function logs regularly
   - Set up alerts for authentication failures
   - Monitor API usage patterns

---

## 🆘 Troubleshooting

### **Error: "PRINTER_APP_API_KEY is not configured"**

**Solution:**
1. Check if secret is set in Supabase Dashboard
2. Verify secret name is exactly `PRINTER_APP_API_KEY`
3. Redeploy Edge Functions after setting secrets
4. Check logs: `supabase functions logs portal-orders`

### **Error: "MAIN_APP_URL is not configured"**

**Solution:**
1. Set `MAIN_APP_URL` in Supabase secrets
2. Verify URL is correct (no trailing slash)
3. Test URL is accessible: `curl https://api.fotostudio-ai.com`

### **Error: "Status update failed"**

**Solution:**
1. Check if `MAIN_APP_URL` is correct
2. Verify main app endpoint exists: `PUT /api/print-job/:jobId/status`
3. Check if `MAIN_APP_API_KEY` is required and set correctly
4. Check main app logs for errors
5. Verify network connectivity from Supabase to main app

---

## 📚 Additional Resources

- [Supabase Edge Functions Secrets](https://supabase.com/docs/guides/functions/secrets)
- [Supabase CLI Documentation](https://supabase.com/docs/reference/cli)
- [Environment Variables Best Practices](https://12factor.net/config)

---

## ✅ Checklist

Before going to production, ensure:

- [ ] `PRINTER_APP_API_KEY` is set and secure
- [ ] `MAIN_APP_URL` is set to production URL
- [ ] `MAIN_APP_API_KEY` is set (if required by main app)
- [ ] API key is shared with main app team
- [ ] Main app is configured to use the API key
- [ ] Test order reception endpoint works
- [ ] Test status update endpoint works
- [ ] Logs are being monitored
- [ ] Secrets are not committed to version control

---

**Last Updated:** 2024-01-15  
**Maintained by:** Development Team

