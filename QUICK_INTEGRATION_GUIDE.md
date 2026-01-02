# 🚀 Quick Integration Guide

## What Was Created

✅ **Edge Function: `portal-orders`**
- Location: `supabase/functions/portal-orders/index.ts`
- Purpose: Receives orders from main app
- Status: Ready to deploy

---

## Quick Setup (3 Steps)

### **Step 1: Deploy Edge Function**

```bash
supabase functions deploy portal-orders
```

**Save the URL:** `https://[project-ref].supabase.co/functions/v1/portal-orders`

---

### **Step 2: Update Main App `.env`**

```env
PRINTER_APP_API_URL=https://[project-ref].supabase.co/functions/v1/portal-orders
```

**Replace `[project-ref]`** with your actual Supabase project reference.

---

### **Step 3: Update Main App Code**

**✅ CORRECT:**
```javascript
// Send to root Edge Function URL
const response = await fetch(`${process.env.PRINTER_APP_API_URL}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jobId: order.job_id,
    upscaledImageUrl: order.upscaled_image_url,
    // ... other fields
  })
})
```

**❌ WRONG:**
```javascript
// Don't append /api/orders
const response = await fetch(`${process.env.PRINTER_APP_API_URL}/api/orders`, {
  // ...
})
```

---

## How It Works

```
Main App → Creates Order → POST to Edge Function
Edge Function → Verifies Order → Updates Status
Portal App → Queries Orders → Shows to Printers
```

---

## Test It

1. Create order in main app
2. Check portal app printer dashboard
3. Order should appear in "Available Jobs"

---

## Full Documentation

- `INTEGRATION_COMPLETE.md` - Complete integration guide
- `APP_SYNC_ANALYSIS.md` - Architecture analysis
- `INTEGRATION_SETUP_GUIDE.md` - Detailed setup steps

---

**Status:** ✅ Ready to Deploy

