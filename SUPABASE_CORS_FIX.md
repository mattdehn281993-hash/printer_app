# Supabase CORS Fix Guide

## Issue
CORS preflight (OPTIONS) requests are failing with: "Response to preflight request doesn't pass access control check: It does not have HTTP ok status"

## Root Cause
This is likely a **Supabase platform-level configuration issue**, not just code. Supabase Edge Functions require proper CORS configuration.

## Solution Steps

### Step 1: Verify Supabase Dashboard Settings

1. **Go to Supabase Dashboard**
   - URL: https://supabase.com/dashboard/project/dfnedzznfrilmmknnyff

2. **Check Edge Functions Settings**
   - Navigate to: **Edge Functions** → **Settings**
   - Look for CORS settings or allowlisted origins

3. **Check Function Configuration**
   - Go to: **Edge Functions** → **portal-printers**
   - Verify the function is deployed and active
   - Check logs for any errors

### Step 2: Verify Function Deployment

Run this command to check function status:
```bash
supabase functions list
```

### Step 3: Test OPTIONS Request Directly

Test if OPTIONS is working by making a direct request:

**Using curl (PowerShell):**
```powershell
Invoke-WebRequest -Uri "https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-printers/settings" -Method OPTIONS -Headers @{"Origin"="http://localhost:3000"} -Verbose
```

**Using browser console:**
```javascript
fetch('https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-printers/settings', {
  method: 'OPTIONS',
  headers: {
    'Origin': 'http://localhost:3000',
    'Access-Control-Request-Method': 'GET',
    'Access-Control-Request-Headers': 'authorization,content-type'
  }
}).then(r => console.log('Status:', r.status, 'Headers:', [...r.headers.entries()]))
```

### Step 4: Check Supabase Project Settings

1. **API Settings**
   - Go to: **Settings** → **API**
   - Check if there are any CORS restrictions
   - Verify "Allow requests from any origin" is enabled (for development)

2. **Edge Functions CORS**
   - Supabase Edge Functions should handle CORS automatically
   - But verify in: **Settings** → **Edge Functions**

### Step 5: Verify Environment Variables

Check that the function has access to required environment variables:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

These are usually set automatically, but verify in:
- **Edge Functions** → **portal-printers** → **Settings** → **Secrets**

### Step 6: Check Function Logs

1. Go to: **Edge Functions** → **portal-printers** → **Logs**
2. Look for:
   - OPTIONS request logs
   - Any error messages
   - CORS-related errors

### Step 7: Alternative - Disable JWT Verification for OPTIONS

If the issue persists, you might need to handle OPTIONS before JWT verification. However, this might not be possible with Supabase's built-in JWT verification.

**Option A: Use `verify_jwt = false` (NOT RECOMMENDED)**
```toml
[functions.portal-printers]
enabled = true
verify_jwt = false  # Handle auth manually in code
```

**Option B: Handle CORS at Supabase Dashboard Level**
- Some Supabase projects allow CORS configuration in the dashboard
- Check if this option is available in your project

### Step 8: Verify Frontend Configuration

Check that your frontend is making requests correctly:

1. **Check .env.local**
   ```env
   VITE_SUPABASE_URL=https://dfnedzznfrilmmknnyff.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

2. **Verify API Client**
   - Check `utils/apiClient.ts` is using the correct base URL
   - Verify it's appending `/functions/v1` correctly

### Step 9: Test with Different Origins

Try testing from different origins to see if it's origin-specific:
- `http://localhost:3000`
- `http://localhost:5173`
- Your production domain

### Step 10: Contact Supabase Support

If none of the above works, this might be a Supabase platform issue. Contact Supabase support with:
- Project ID: `dfnedzznfrilmmknnyff`
- Function name: `portal-printers`
- Error: CORS preflight failing
- Request details: OPTIONS requests returning non-200 status

## Temporary Workaround

If you need a quick workaround, you can:

1. **Use a proxy** (development only):
   - Set up a local proxy that adds CORS headers
   - Or use a CORS proxy service

2. **Disable CORS checks in browser** (development only):
   - Launch Chrome with `--disable-web-security` (NOT for production!)

## Verification Checklist

- [ ] Function is deployed and active
- [ ] Function logs show OPTIONS requests
- [ ] OPTIONS request returns 204 status
- [ ] CORS headers are present in OPTIONS response
- [ ] Supabase dashboard shows no CORS restrictions
- [ ] Frontend .env is configured correctly
- [ ] API client is using correct base URL

## Next Steps After Verification

Once you verify the Supabase settings, let me know:
1. What you found in the Supabase dashboard
2. The status code returned by OPTIONS requests
3. Any error messages in the function logs

Then I can help you fix the specific issue.

