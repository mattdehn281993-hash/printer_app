# 🔐 Environment Variables Setup Guide

**Status:** ⚠️ **REQUIRED BEFORE DEPLOYMENT**

This guide walks you through setting up all required environment variables for the Portal App.

---

## 📋 Required Environment Variables

### **1. Frontend Environment Variables** (.env.local)

Create a `.env.local` file in the project root:

```env
# Supabase Configuration (REQUIRED)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

# Optional: Environment identifier
VITE_ENVIRONMENT=production
```

**Where to find these:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon/public key** → `VITE_SUPABASE_ANON_KEY`

---

### **2. Supabase Edge Functions Secrets**

These are set in the Supabase Dashboard, NOT in `.env.local`.

**Location:** Supabase Dashboard → **Edge Functions** → **Secrets**

#### **Required Secrets:**

##### **A. PRINTER_APP_API_KEY** ⚠️ **CRITICAL**

**Purpose:** API key for authenticating requests from the main app to the portal-orders Edge Function.

**Generate:**

**Option 1: Using OpenSSL (Windows/Mac/Linux)**
```bash
# Open Terminal/PowerShell/Command Prompt and run:
openssl rand -hex 32
```

**Option 2: Using Node.js**
```bash
# Make sure Node.js is installed, then run:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Option 3: Using PowerShell (Windows)**
```powershell
# Generate random hex string (works on PowerShell 5.1+)
$bytes = New-Object byte[] 32
$rng = New-Object System.Security.Cryptography.RNGCryptoServiceProvider
$rng.GetBytes($bytes)
-join ($bytes | ForEach-Object { $_.ToString("x2") })
```

**Alternative PowerShell (if above doesn't work):**
```powershell
# Simple PowerShell alternative
$bytes = @()
for ($i = 0; $i -lt 32; $i++) {
    $bytes += Get-Random -Minimum 0 -Maximum 256
}
-join ($bytes | ForEach-Object { $_.ToString("x2") })
```

**Copy the output** - that's your `PRINTER_APP_API_KEY`!

**Example output:**
```
a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456
```

**Set in Supabase:**
1. Go to **Supabase Dashboard** → **Edge Functions** → **Secrets**
2. Click **Add Secret**
3. Name: `PRINTER_APP_API_KEY`
4. Value: (paste the generated key)
5. Click **Save**

**⚠️ IMPORTANT:** 
- Save this key securely - you'll need it in your main app configuration
- Never commit this key to Git
- Share it securely with your main app team

##### **B. MAIN_APP_URL** (Optional but Recommended)

**Purpose:** URL of your main app for CORS validation and webhook callbacks.

**Set in Supabase:**
1. Go to **Edge Functions** → **Secrets**
2. Click **Add Secret**
3. Name: `MAIN_APP_URL`
4. Value: `https://your-main-app-domain.com`
5. Click **Save**

##### **C. ENVIRONMENT** (Optional)

**Purpose:** Environment identifier (development/production) for conditional logic.

**Set in Supabase:**
1. Go to **Edge Functions** → **Secrets**
2. Click **Add Secret**
3. Name: `ENVIRONMENT`
4. Value: `production` (or `development` for staging)
5. Click **Save**

---

## 🔒 Automatic Secrets

The following are automatically available in Edge Functions (no need to set manually):

- `SUPABASE_URL` - Your project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Service role key (full access)

These are injected by Supabase automatically.

---

## ✅ Verification Steps

### **1. Verify Frontend Variables**

After creating `.env.local`:

```bash
# Restart your dev server
npm run dev

# Check if variables are loaded (in browser console)
console.log(import.meta.env.VITE_SUPABASE_URL)
```

### **2. Verify Edge Function Secrets**

After deploying Edge Functions, you can verify secrets are set:

```bash
# List all Edge Functions
supabase functions list

# Test portal-orders function (should return 401 if API key is missing)
curl -X POST https://your-project.supabase.co/functions/v1/portal-orders \
  -H "Content-Type: application/json" \
  -d '{}'
```

---

## 🚨 Security Checklist

- [ ] `.env.local` is in `.gitignore` (never commit!)
- [ ] `PRINTER_APP_API_KEY` is generated using cryptographically secure method
- [ ] `PRINTER_APP_API_KEY` is shared securely with main app team
- [ ] Edge Function secrets are set in Supabase Dashboard
- [ ] Production URLs are used (not localhost)
- [ ] All sensitive keys are stored securely (password manager, etc.)

---

## 📝 Example .env.local File

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://abcdefghijklmnop.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTYzODk2ODAwMCwiZXhwIjoxOTU0NTQ0MDAwfQ.example-key

# Environment
VITE_ENVIRONMENT=production
```

---

## 🔗 Next Steps

1. ✅ Set up frontend variables (`.env.local`)
2. ✅ Set up Edge Function secrets (Supabase Dashboard)
3. ⏭️ [Deploy Edge Functions](./DEPLOYMENT_GUIDE.md)
4. ⏭️ [Verify Database Setup](./DATABASE_VERIFICATION.md)

---

## ❓ Troubleshooting

### **"Supabase not configured" error**

- Check `.env.local` exists in project root
- Verify variable names start with `VITE_`
- Restart dev server after creating/modifying `.env.local`

### **"PRINTER_APP_API_KEY is not configured" error**

- Verify secret is set in Supabase Dashboard → Edge Functions → Secrets
- Check secret name is exactly `PRINTER_APP_API_KEY` (case-sensitive)
- Redeploy Edge Function after adding secret

### **CORS errors**

- Verify `MAIN_APP_URL` secret is set correctly
- Check CORS configuration in `supabase/functions/_shared/cors.ts`
- Ensure production domains are added to allowed origins list

