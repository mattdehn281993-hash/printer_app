# 🛠️ Development Setup Guide

**Quick Start:** Get the portal app running on a different port without conflicts.

---

## 🔑 Part 1: Generate API Key

### **Option A: Using OpenSSL (Windows/Mac/Linux)**

1. **Open Terminal/PowerShell/Command Prompt**

2. **Run this command:**
   ```bash
   openssl rand -hex 32
   ```

3. **Copy the output** - this is your `PRINTER_APP_API_KEY`

**Example output:**
```
a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456
```

---

### **Option B: Using Node.js**

1. **Open Terminal/PowerShell**

2. **Run this command:**
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Copy the output** - this is your `PRINTER_APP_API_KEY`

---

### **Option C: Using PowerShell (Windows)**

**Working PowerShell command (use this):**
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

**Note:** The Node.js method (Option B) is the most reliable and already worked for you!

---

## 🚀 Part 2: Fix Port Conflict & Redirect Issue

### **Problem:**
- Main app uses ports 3000 and 3001
- Portal app is trying to use port 3000 (conflict!)
- Redirects happening because of port/URL mismatch

### **Solution: Change Portal App Port**

The portal app is currently set to port 3000. Let's change it to **5173** (Vite's default) to avoid conflicts.

---

## 📝 Step-by-Step Fix

### **Step 1: Update Vite Config**

The app is configured to use port 3000. We'll change it to 5173:

**File:** `vite.config.ts`

```typescript
server: {
  port: 5173,  // Changed from 3000 to 5173
  host: '0.0.0.0',
},
```

---

### **Step 2: Update Supabase Redirect URLs**

1. Go to **Supabase Dashboard** → **Authentication** → **URL Configuration**

2. **Add these redirect URLs** (if not already there):
   ```
   http://localhost:5173/#/auth/callback
   http://localhost:3000/#/auth/callback
   http://127.0.0.1:5173/#/auth/callback
   ```

3. **Remove or keep** the main app URLs (they won't interfere if both are listed)

---

### **Step 3: Update Google OAuth Redirect URI (if using Google Auth)**

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to **APIs & Services** → **Credentials**
3. Find your OAuth 2.0 Client ID
4. Add to **Authorized redirect URIs**:
   ```
   https://[your-project-ref].supabase.co/auth/v1/callback
   ```
   (This is the Supabase callback - it handles redirects to your app)

---

### **Step 4: Start the Portal App**

```bash
# Make sure you're in the portal app directory
cd "C:\Users\HP\Downloads\fotostudio-ai-portal (1)"

# Install dependencies (if not done)
npm install

# Start dev server
npm run dev
```

**Expected output:**
```
  VITE v6.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

---

### **Step 5: Access the Portal App**

Open in browser:
```
http://localhost:5173
```

**NOT** `http://localhost:3000` (that's the main app)

---

## 🔍 Verify It's Working

1. **Open browser:** `http://localhost:5173`
2. **Should see:** Portal app home page (role selection)
3. **Should NOT redirect** to main app
4. **Try signing in:** Should work without redirects

---

## 🐛 Troubleshooting

### **Still redirecting to main app?**

**Check 1: Port conflict**
```bash
# Check what's running on port 5173
netstat -ano | findstr :5173

# If something is using it, kill it or use a different port
```

**Check 2: Browser cache**
- Clear browser cache
- Use incognito/private window
- Hard refresh: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)

**Check 3: Environment variables**
- Make sure `.env.local` exists in portal app directory
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set
- These should be DIFFERENT from main app's Supabase project (if using separate projects)

**Check 4: Supabase redirect URLs**
- Verify `http://localhost:5173/#/auth/callback` is in Supabase allowed redirect URLs
- Check Supabase Dashboard → Authentication → URL Configuration

---

### **"Cannot connect to Supabase" error?**

1. Check `.env.local` file exists
2. Verify variables are correct:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
3. Restart dev server after changing `.env.local`

---

### **Port 5173 already in use?**

Change to a different port in `vite.config.ts`:
```typescript
server: {
  port: 5174,  // or any other available port
  host: '0.0.0.0',
},
```

Then update Supabase redirect URL to match:
```
http://localhost:5174/#/auth/callback
```

---

## 📋 Quick Checklist

- [ ] Generated `PRINTER_APP_API_KEY` using one of the methods above
- [ ] Changed `vite.config.ts` port to 5173 (or another available port)
- [ ] Added `http://localhost:5173/#/auth/callback` to Supabase redirect URLs
- [ ] Started portal app: `npm run dev`
- [ ] Opened `http://localhost:5173` in browser
- [ ] App loads without redirecting to main app
- [ ] Can sign in/up without issues

---

## 🎯 Port Summary

| App | Port | URL |
|-----|------|-----|
| **Main App (Backend)** | 3001 | `http://localhost:3001` |
| **Main App (Frontend)** | 3000 | `http://localhost:3000` |
| **Portal App** | **5173** | `http://localhost:5173` |

**Keep them separate!** Each app on its own port.

---

## 🔗 Next Steps

1. ✅ Fix port conflict (change to 5173)
2. ✅ Update Supabase redirect URLs
3. ✅ Test portal app on `http://localhost:5173`
4. ⏭️ Set up environment variables (see `ENVIRONMENT_SETUP.md`)
5. ⏭️ Deploy Edge Functions (see `DEPLOYMENT_GUIDE.md`)

