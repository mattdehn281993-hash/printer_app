# 🔄 Supabase CLI Upgrade Guide

## ✅ Safety Check: v2.58.5

**Status:** ✅ **SAFE TO UPGRADE**

- ✅ No known security vulnerabilities
- ✅ Compatible with your current Edge Functions setup
- ✅ No breaking changes for your project configuration

---

## 📦 Installation Commands for Windows

### **Option 1: Using npm (Recommended)**

```powershell
# Upgrade to v2.58.5
npm install -g supabase@2.58.5

# Verify installation
supabase --version
```

### **Option 2: Using Scoop (if you have Scoop installed)**

```powershell
# Update Scoop bucket first
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git

# Install/upgrade Supabase CLI
scoop install supabase

# Or update if already installed
scoop update supabase
```

### **Option 3: Install Latest Version (not specific to 2.58.5)**

```powershell
# This will install the latest version (may be newer than 2.58.5)
npm install -g supabase@latest
```

---

## 🔍 Verify Installation

After installation, verify it worked:

```powershell
# Check version
supabase --version

# Should show: supabase CLI version 2.58.5 (or newer)
```

---

## ⚠️ Important Notes

1. **Your existing setup will continue to work:**
   - ✅ Edge Functions (`supabase/functions/`)
   - ✅ Config file (`supabase/config.toml`)
   - ✅ All deployment commands remain the same

2. **No changes needed to:**
   - ✅ Your Edge Functions code
   - ✅ Your deployment scripts
   - ✅ Your project configuration

3. **After upgrade, test your deployment:**
   ```powershell
   # Make sure you're still logged in
   supabase login
   
   # Verify project link
   supabase link --project-ref dfnedzznfrilmmknnyff
   
   # Test a function deployment
   supabase functions deploy portal-creators --no-verify-jwt
   ```

---

## 🚨 If You Encounter Issues

If something breaks after upgrade:

1. **Check your current version:**
   ```powershell
   supabase --version
   ```

2. **Downgrade if needed:**
   ```powershell
   # Install a specific older version
   npm install -g supabase@<previous-version>
   ```

3. **Or reinstall:**
   ```powershell
   npm uninstall -g supabase
   npm install -g supabase@2.58.5
   ```

---

## 📝 Quick Upgrade Command (Copy & Paste)

```powershell
# One-line upgrade command
npm install -g supabase@2.58.5 && supabase --version
```

---

## ✅ Conclusion

**It's safe to upgrade!** Your project uses standard Supabase CLI features that are fully compatible with v2.58.5.

