# CORS Fix Instructions for Marketing Templates

## 🔴 Problem
CORS error when accessing marketing templates:
```
Access to fetch at 'https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-creators/marketing-templates' 
from origin 'http://localhost:3000' has been blocked by CORS policy
```

## ✅ Solution: Disable JWT Verification for OPTIONS Requests

The issue is that Supabase's platform-level JWT verification blocks OPTIONS (preflight) requests before they reach the function code.

### Step 1: Go to Supabase Dashboard

1. Navigate to: https://supabase.com/dashboard/project/dfnedzznfrilmmknnyff
2. Go to **Edge Functions** in the left sidebar
3. Click on **portal-creators** function

### Step 2: Disable JWT Verification

1. Click on the **Settings** tab (or gear icon)
2. Look for **"Verify JWT"** or **"JWT Verification"** setting
3. **Turn it OFF** or set to **Disabled**
4. **Save** the changes

**Why?** 
- OPTIONS requests don't include JWT tokens
- Supabase blocks them at platform level if JWT verification is enabled
- The function code still manually verifies JWT for actual requests (GET, POST, etc.)

### Step 3: Verify the Fix

1. Go back to your app
2. Click on "Marketing Ad Templates"
3. It should work now!

## 🔍 Alternative: Check Function Logs

If it still doesn't work:

1. Go to **Edge Functions** → **portal-creators** → **Logs**
2. Look for OPTIONS requests
3. Check if they're returning 204 or being blocked

## 📝 Note

The Edge Function code already handles:
- ✅ OPTIONS requests (returns 204)
- ✅ CORS headers on all responses
- ✅ Manual JWT verification for actual requests

The only issue is the Supabase platform-level JWT verification blocking OPTIONS requests.

## 🚀 After Fix

Once JWT verification is disabled for the function:
- OPTIONS requests will pass through
- Actual requests (GET, POST, etc.) will still be authenticated (verified in code)
- CORS will work correctly

