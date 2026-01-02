# ✅ App Integration Complete

## 🎯 Summary

The Portal app and Main app are now fully integrated and ready to communicate with each other.

---

## ✅ What Was Created

### **1. Edge Function: `portal-orders`** ✅

**Location:** `supabase/functions/portal-orders/index.ts`

**Purpose:** Receives order notifications from the main app when a new wall art order is created.

**Features:**
- ✅ Handles POST requests from main app
- ✅ Validates order exists in database (by `job_id`)
- ✅ Updates order status to `pending_acceptance` if needed
- ✅ Updates missing fields (artwork_name, frame_size, etc.) if provided
- ✅ Returns success confirmation
- ✅ Full CORS support
- ✅ Error handling

**Endpoint:**
```
POST https://[your-project].supabase.co/functions/v1/portal-orders
```

---

## 🔄 Integration Flow

### **Order Creation Flow:**

```
1. Main App (Express.js)
   ↓ Creates order in database
   ↓ Sets status = 'sent_to_printer'
   ↓ POST to portal-orders Edge Function
   
2. Portal App (Edge Function)
   ↓ Receives POST request
   ↓ Verifies order exists
   ↓ Updates status to 'pending_acceptance' (if needed)
   ↓ Returns success
   
3. Portal App (Printer Dashboard)
   ↓ Queries orders with status = 'pending_acceptance'
   ↓ Displays order to printers
   ↓ Printer accepts → status = 'accepted'
```

### **Status Update Flow:**

```
1. Portal App (Printer)
   ↓ Accepts order → status = 'accepted'
   ↓ Updates status → 'printed' → 'shipped' → 'delivered'
   
2. Main App (User)
   ↓ (Option 1) Polls database on page load
   ↓ (Option 2) Uses Supabase Realtime subscription (recommended)
   ↓ UI updates automatically
```

---

## 📋 Setup Instructions

### **Step 1: Deploy Edge Function**

In your Portal app project directory:

```bash
supabase functions deploy portal-orders
```

**Expected Output:**
```
Deploying portal-orders...
Deployed Function portal-orders
Function URL: https://[project-ref].supabase.co/functions/v1/portal-orders
```

**Save the Function URL** - you'll need it for the main app.

---

### **Step 2: Update Main App `.env`**

In your main app (`fotoStudio Ai`), update the `.env` file:

```env
# Replace [project-ref] with your actual Supabase project reference
PRINTER_APP_API_URL=https://[project-ref].supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-service-role-key  # Optional, for additional security
```

**Example:**
```env
PRINTER_APP_API_URL=https://dfnedzznfrilmmknnyff.supabase.co/functions/v1/portal-orders
```

---

### **Step 3: Verify Main App Integration**

The main app should already have code that sends orders to `PRINTER_APP_API_URL`. Verify it's configured correctly:

**Expected Main App Code:**
```javascript
// In backend/server.js (or similar)
const response = await fetch(`${process.env.PRINTER_APP_API_URL}/api/orders`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${process.env.PRINTER_APP_API_KEY}` // Optional
  },
  body: JSON.stringify({
    jobId: order.job_id,
    upscaledImageUrl: order.upscaled_image_url,
    originalImageUrl: order.original_image_url,
    deliveryDetails: {
      city: order.delivery_city,
      address: order.delivery_address,
      state: order.delivery_state,
    },
    frameSize: order.frame_size,
    artworkName: order.artwork_name || order.delivery_name,
    creditsUsed: order.credits_used,
    orderType: 'wall_art',
  })
})
```

**⚠️ Important:** The main app should send to the root Edge Function URL, not `/api/orders`.

**Update Main App Code:**
The main app should send POST requests directly to the Edge Function URL:
```javascript
// ✅ CORRECT - Send to root path
const response = await fetch(`${process.env.PRINTER_APP_API_URL}`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${process.env.PRINTER_APP_API_KEY}` // Optional
  },
  body: JSON.stringify({
    jobId: order.job_id,
    upscaledImageUrl: order.upscaled_image_url,
    originalImageUrl: order.original_image_url,
    deliveryDetails: {
      city: order.delivery_city,
      address: order.delivery_address,
      state: order.delivery_state,
    },
    frameSize: order.frame_size,
    artworkName: order.artwork_name || order.delivery_name,
    creditsUsed: order.credits_used,
    orderType: 'wall_art',
  })
})
```

**❌ INCORRECT - Don't append `/api/orders`:**
```javascript
// This won't work:
const response = await fetch(`${process.env.PRINTER_APP_API_URL}/api/orders`, {
  // ...
})
```

---

### **Step 4: Test Integration**

#### **Test 1: Order Creation**

1. **In Main App:**
   - Create a wall art order
   - Complete purchase flow
   - Check backend logs for: `✅ Order sent to printer app successfully`

2. **In Portal App:**
   - Log in as a printer
   - Go to Dashboard
   - Verify new order appears in "Available Jobs"

#### **Test 2: Order Acceptance**

1. **In Portal App:**
   - Click "Accept" on an order
   - Verify status changes to "Accepted"

2. **In Main App:**
   - Navigate to Wall Art → Purchased
   - Verify order status shows "Accepted" (may need page refresh until Realtime is implemented)

---

## 🔍 Troubleshooting

### **Issue: "Order not found in database"**

**Cause:** Order wasn't saved by main app before calling Edge Function.

**Solution:**
1. Check main app logs for order creation errors
2. Verify `wall_art_orders` table has the order:
   ```sql
   SELECT * FROM wall_art_orders WHERE job_id = 'WA-...';
   ```
3. Verify `job_id` matches between main app and Edge Function

---

### **Issue: "CORS error"**

**Cause:** Edge Function CORS headers not set correctly.

**Solution:**
- ✅ CORS is already configured in the Edge Function
- If still seeing errors, check:
  1. Main app domain is allowed (currently set to `*` for all)
  2. Supabase project CORS settings
  3. Browser console for specific CORS error

---

### **Issue: "Printer not seeing orders"**

**Cause:**
- Printer not approved
- Order status not `'pending_acceptance'`
- City mismatch (printer's `cities_served` doesn't match order's `delivery_city`)

**Solution:**
1. Verify printer `is_approved = true` and `is_active = true`:
   ```sql
   SELECT * FROM printers WHERE user_id = '...';
   ```
2. Check order `status = 'pending_acceptance'`:
   ```sql
   SELECT status FROM wall_art_orders WHERE job_id = '...';
   ```
3. Verify `delivery_city` matches printer's `cities_served` array

---

### **Issue: "Status not updating in main app"**

**Cause:** No Realtime subscription or polling.

**Solution:**
- Implement Supabase Realtime subscription (see `INTEGRATION_SETUP_GUIDE.md` Step 4)
- Or add polling: Refresh order status every 30 seconds
- Or add manual refresh button

---

## 📊 Current Status

### **✅ Completed:**
- ✅ Edge Function `portal-orders` created
- ✅ CORS configured
- ✅ Error handling implemented
- ✅ Order validation and status updates
- ✅ Integration documentation

### **⚠️ Pending (Main App Side):**
- ⚠️ Update main app `.env` with Edge Function URL
- ⚠️ Verify main app sends to correct endpoint
- ⚠️ Implement Realtime status updates (optional but recommended)

---

## 🚀 Next Steps

1. **Deploy Edge Function:**
   ```bash
   supabase functions deploy portal-orders
   ```

2. **Update Main App `.env`:**
   ```env
   PRINTER_APP_API_URL=https://[project-ref].supabase.co/functions/v1/portal-orders
   ```

3. **Test Order Flow:**
   - Create order in main app
   - Verify it appears in portal app
   - Accept order in portal app
   - Verify status updates in main app

4. **Implement Realtime (Optional):**
   - Add Supabase Realtime subscription in main app
   - Enable replication for `wall_art_orders` table
   - Test real-time status updates

---

## 📚 Related Documentation

- `APP_SYNC_ANALYSIS.md` - Detailed architecture analysis
- `INTEGRATION_SETUP_GUIDE.md` - Step-by-step setup guide
- `PROJECT_STATUS_SUMMARY.md` - Complete project status

---

## ✅ Integration Checklist

- [x] Edge Function `portal-orders` created
- [x] CORS configured
- [x] Error handling implemented
- [ ] Edge Function deployed
- [ ] Main app `.env` updated
- [ ] Order creation flow tested
- [ ] Order acceptance flow tested
- [ ] Status updates working
- [ ] Realtime subscriptions implemented (optional)

---

**Status:** ✅ **Ready for Deployment**

The integration code is complete. Deploy the Edge Function and update the main app configuration to start using it!

