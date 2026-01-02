# 🚨 CORS Fix - URGENT

## Problem
CORS errors when accessing Edge Functions from `http://localhost:5173`:
- "Response to preflight request doesn't pass access control check"
- OPTIONS requests not handled properly

## Solution Applied
Updated `supabase/functions/portal-printers/index.ts` to:
1. ✅ Properly handle OPTIONS preflight requests with status 204
2. ✅ Include all required CORS headers in OPTIONS response
3. ✅ Use request origin dynamically (not hardcoded wildcard)

## Action Required

### **Deploy Updated Edge Function:**

```bash
supabase functions deploy portal-printers
```

This will deploy the CORS fix to production.

---

## What Was Fixed

### **Before:**
```typescript
if (req.method === 'OPTIONS') {
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders, // May not include localhost
      'Access-Control-Allow-Origin': req.headers.get('Origin') || '*',
    },
  })
}
```

### **After:**
```typescript
if (req.method === 'OPTIONS') {
  const origin = req.headers.get('Origin') || '*'
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Max-Age': '86400',
    },
  })
}
```

---

## After Deployment

1. **Clear browser cache** (Ctrl+Shift+R)
2. **Refresh the page**
3. **CORS errors should be resolved**

---

## Verification

After deploying, test:
- [ ] Open browser console (F12)
- [ ] Navigate to printer dashboard
- [ ] Verify no CORS errors
- [ ] Verify API calls succeed

---

## Note

The WebSocket errors (`ws://localhost:5173/`) are from Vite's HMR (Hot Module Replacement). These are **not critical** and won't affect functionality. They happen when the dev server is restarting or disconnected.

---

**Deploy now to fix CORS issues!**

