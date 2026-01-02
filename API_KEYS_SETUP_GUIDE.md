# 🔑 API Keys Setup Guide - Step by Step

This guide explains exactly where to get or create each API key needed for the FotoStudio AI Portal.

---

## 📋 Overview

There are **3 environment variables** you need to set:

1. **`PRINTER_APP_API_KEY`** - ✅ **YOU CREATE THIS** (for securing your portal)
2. **`MAIN_APP_URL`** - ✅ **YOU GET THIS** (from your main app URL)
3. **`MAIN_APP_API_KEY`** - ⚠️ **OPTIONAL** (only if main app requires it)

---

## 🔐 1. PRINTER_APP_API_KEY (You Create This)

### **What is it?**
This is a secret key that **you create** to secure your portal's order reception endpoint. The main FotoStudio AI app will use this key to authenticate when sending orders to your portal.

### **Why do you need it?**
Without this key, **anyone** could send fake orders to your portal. This key ensures only your main app can send orders.

### **How to Generate:**

#### **Option 1: Using OpenSSL (Recommended)**
```bash
# Windows (PowerShell)
openssl rand -hex 32

# Mac/Linux
openssl rand -hex 32
```

**Example output:**
```
a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456
```

#### **Option 2: Using Online Generator**
1. Go to: https://www.random.org/strings/
2. Set:
   - Length: 64 characters
   - Characters: `0123456789abcdef`
   - Generate a random string

#### **Option 3: Using Node.js**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### **Option 4: Using PowerShell (Windows)**
```powershell
-join ((48..57) + (97..102) | Get-Random -Count 64 | ForEach-Object {[char]$_})
```

### **Example Generated Key:**
```
sk_live_YOUR_API_KEY_HERE
```

### **Important Notes:**
- ✅ **Keep it secure** - Don't share it publicly
- ✅ **Save it** - You'll need to give it to the main app team
- ✅ **Make it long** - At least 32 characters, preferably 64+
- ✅ **Use random characters** - Mix of letters and numbers

---

## 🌐 2. MAIN_APP_URL (You Get This)

### **What is it?**
This is the **base URL** of your main FotoStudio AI app's API. This is where your portal will send status updates.

### **Where to Find It:**

#### **If you know your main app URL:**
- **Development:** `http://localhost:4000`
- **Staging:** `https://api-staging.fotostudio-ai.com`
- **Production:** `https://api.fotostudio-ai.com`

#### **If you don't know it:**
1. **Check your main app's documentation**
2. **Check your main app's environment variables**
3. **Ask your main app development team**
4. **Check your hosting provider** (if deployed)

### **Example Values:**
```
# Development
MAIN_APP_URL=http://localhost:4000

# Production
MAIN_APP_URL=https://api.fotostudio-ai.com

# Staging
MAIN_APP_URL=https://api-staging.fotostudio-ai.com
```

### **Important Notes:**
- ✅ **No trailing slash** - Use `https://api.example.com` not `https://api.example.com/`
- ✅ **Must be accessible** - The URL must be reachable from the internet (for production)
- ✅ **HTTPS recommended** - Use HTTPS for production

---

## 🔑 3. MAIN_APP_API_KEY (Optional - Get from Main App Team)

### **What is it?**
This is an API key that the **main app provides** to you. It's only needed if the main app's status update endpoint requires authentication.

### **Do you need it?**
- ⚠️ **Check with your main app team**
- ⚠️ **Only required if main app endpoint requires auth**
- ✅ **If not required, you can skip this**

### **Where to Get It:**
1. **Ask your main app development team**
2. **Check main app's API documentation**
3. **Check if main app has an admin panel** with API key generation
4. **Check main app's environment variables** (if you have access)

### **How to Test if You Need It:**
1. Try calling the main app's status update endpoint without an API key
2. If you get `401 Unauthorized`, you need an API key
3. If the request succeeds, you don't need it

### **Example Request (Test):**
```bash
curl -X PUT https://api.fotostudio-ai.com/api/print-job/TEST-123/status \
  -H "Content-Type: application/json" \
  -d '{
    "status": "accepted",
    "printerId": "test-printer-id"
  }'
```

- **If response is 401/403:** You need `MAIN_APP_API_KEY`
- **If response is 200/400 (validation error):** You don't need it

---

## 📝 Step-by-Step Setup Instructions

### **Step 1: Generate PRINTER_APP_API_KEY**

```bash
# Generate a secure key (64 characters)
openssl rand -hex 32
```

**Copy the output** - this is your `PRINTER_APP_API_KEY`

**Example:**
```
a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456
```

---

### **Step 2: Get MAIN_APP_URL**

**If you know it:**
- Use your main app's API URL
- Example: `https://api.fotostudio-ai.com`

**If you don't know it:**
- Ask your main app team
- Check main app documentation
- Check your hosting/deployment settings

---

### **Step 3: Check if MAIN_APP_API_KEY is Needed**

**Test the main app endpoint:**
```bash
curl -X PUT {MAIN_APP_URL}/api/print-job/TEST-123/status \
  -H "Content-Type: application/json" \
  -d '{"status": "accepted"}'
```

- **401/403 error?** → You need `MAIN_APP_API_KEY` (ask main app team)
- **200/400 error?** → You don't need it (skip this step)

---

### **Step 4: Set Secrets in Supabase**

#### **Via Supabase Dashboard:**

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard/project/dfnedzznfrilmmknnyff/functions

2. **Navigate to Secrets:**
   - Click **Project Settings** (gear icon)
   - Click **Edge Functions** (left sidebar)
   - Scroll to **Secrets** section

3. **Add PRINTER_APP_API_KEY:**
   - Click **Add Secret**
   - Name: `PRINTER_APP_API_KEY`
   - Value: Paste your generated key
   - Click **Save**

4. **Add MAIN_APP_URL:**
   - Click **Add Secret**
   - Name: `MAIN_APP_URL`
   - Value: Your main app URL (e.g., `https://api.fotostudio-ai.com`)
   - Click **Save**

5. **Add MAIN_APP_API_KEY (if needed):**
   - Click **Add Secret**
   - Name: `MAIN_APP_API_KEY`
   - Value: API key from main app team
   - Click **Save**

#### **Via Supabase CLI (Alternative):**

```bash
# Set PRINTER_APP_API_KEY
supabase secrets set PRINTER_APP_API_KEY=a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456

# Set MAIN_APP_URL
supabase secrets set MAIN_APP_URL=https://api.fotostudio-ai.com

# Set MAIN_APP_API_KEY (if needed)
supabase secrets set MAIN_APP_API_KEY=your-main-app-api-key

# Verify secrets are set
supabase secrets list
```

---

### **Step 5: Share PRINTER_APP_API_KEY with Main App Team**

**Important:** The main app needs your `PRINTER_APP_API_KEY` to send orders to your portal.

1. **Share the key securely:**
   - Use a secure communication channel (encrypted email, password manager, etc.)
   - Don't share it in public channels (Slack, GitHub, etc.)

2. **Tell them where to use it:**
   - They need to set it in their app as `PRINTER_APP_API_KEY`
   - They'll use it in requests: `Authorization: Bearer {PRINTER_APP_API_KEY}`

3. **Tell them your portal endpoint:**
   - URL: `https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-orders`
   - Method: `POST`
   - Header: `Authorization: Bearer {PRINTER_APP_API_KEY}`

---

## ✅ Verification Checklist

After setting up, verify:

- [ ] `PRINTER_APP_API_KEY` is set in Supabase secrets
- [ ] `MAIN_APP_URL` is set in Supabase secrets
- [ ] `MAIN_APP_API_KEY` is set (if required)
- [ ] `PRINTER_APP_API_KEY` is shared with main app team
- [ ] Main app team has configured the key
- [ ] Test order reception endpoint works
- [ ] Test status update endpoint works

---

## 🧪 Testing

### **Test 1: Order Reception Endpoint**

```bash
curl -X POST https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-orders \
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

**Expected Response:**
```json
{
  "success": true,
  "message": "Order received successfully",
  "orderId": "uuid-here",
  "jobId": "WA-TEST-123"
}
```

### **Test 2: Check Logs**

```bash
# View Edge Function logs
supabase functions logs portal-orders --tail
supabase functions logs portal-printers --tail
```

---

## 🆘 Troubleshooting

### **Error: "PRINTER_APP_API_KEY is not configured"**

**Solution:**
1. Check if secret is set in Supabase Dashboard
2. Verify secret name is exactly `PRINTER_APP_API_KEY`
3. Redeploy functions after setting secrets

### **Error: "MAIN_APP_URL is not configured"**

**Solution:**
1. Set `MAIN_APP_URL` in Supabase secrets
2. Verify URL is correct (no trailing slash)
3. Test URL is accessible

### **Error: "Status update failed"**

**Solution:**
1. Check if `MAIN_APP_URL` is correct
2. Verify main app endpoint exists
3. Check if `MAIN_APP_API_KEY` is required and set correctly
4. Check main app logs for errors

---

## 📚 Summary

| Key | Who Creates | Where to Get | Required |
|-----|-------------|--------------|----------|
| `PRINTER_APP_API_KEY` | **You** | Generate using OpenSSL/online tool | ✅ Yes |
| `MAIN_APP_URL` | Main app | Get from main app team/URL | ✅ Yes |
| `MAIN_APP_API_KEY` | Main app | Get from main app team (if needed) | ⚠️ Optional |

---

**Need Help?** Check the main `ENVIRONMENT_VARIABLES.md` file for more details.

