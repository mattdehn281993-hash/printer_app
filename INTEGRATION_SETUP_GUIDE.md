
## Quick Start

This guide helps you connect the main fotoStudio AI app with the separate Portal app (Creators/Printers).

---

## Step 1: Deploy Edge Function (Portal App)

### 1.1 Create the Function

In your Portal app project directory:

```bash
supabase functions new portal-orders
```

### 1.2 Copy the Template

Copy the code from `PORTAL_EDGE_FUNCTION_TEMPLATE.ts` to:
```
supabase/functions/portal-orders/index.ts
```

### 1.3 Deploy

```bash
supabase functions deploy portal-orders
```

### 1.4 Get the Function URL

After deployment, you'll get a URL like:
```
https://[your-project-ref].supabase.co/functions/v1/portal-orders
```

**Save this URL** - you'll need it for the main app.

---

## Step 2: Update Main App Configuration

### 2.1 Update `.env` File

In your main app (`fotoStudio Ai`), add/update:

```env
# Printer App Integration
PRINTER_APP_API_URL=https://[your-project-ref].supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-service-role-key  # Optional, for additional security
```

**Replace `[your-project-ref]`** with your actual Supabase project reference.

### 2.2 Verify Environment Variables

The main app already uses these variables in `backend/server.js`:
- `PRINTER_APP_API_URL` - ✅ Already implemented
- `PRINTER_APP_API_KEY` - ✅ Already implemented (optional)

---

## Step 3: Test the Integration

### 3.1 Test Order Creation

1. **In Main App:**
   - Create a wall art order
   - Complete purchase flow
   - Check backend logs for: `✅ Order sent to printer app successfully`

2. **In Portal App:**
   - Log in as a printer
   - Check dashboard for new order
   - Verify order appears with correct details

### 3.2 Test Status Updates

1. **In Portal App:**
   - Accept an order
   - Update status to "Printed" → "Shipped" → "Delivered"

2. **In Main App:**
   - Navigate to Wall Art → Purchased
   - Verify status updates reflect (may need page refresh until Realtime is implemented)

---

## Step 4: Implement Realtime Status Updates (Optional but Recommended)

### 4.1 Install Supabase Realtime (if not already)

The main app already uses Supabase, so Realtime should be available.

### 4.2 Add Realtime Subscription

In `src/components/WallArtDetail.tsx` or `src/components/WallArt.tsx`:

```typescript
import { useEffect } from 'react'
import { supabase } from '../path/to/supabase'

// Inside component
useEffect(() => {
  if (!userId || !artworkId) return

  const channel = supabase
    .channel(`order-status-${userId}-${artworkId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'wall_art_orders',
        filter: `user_id=eq.${userId} AND artwork_id=eq.${artworkId}`
      },
      (payload) => {
        console.log('Order status updated:', payload.new)
        setOrderStatus(payload.new.status)
        // Update any other relevant state
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [userId, artworkId])
```

### 4.3 Enable Realtime in Supabase

In Supabase Dashboard:
1. Go to **Database** → **Replication**
2. Enable replication for `wall_art_orders` table
3. Select columns: `id`, `status`, `accepted_by_printer_id`, `acceptance_timestamp`

---

## Step 5: Verify Database Alignment

### 5.1 Check Required Tables

Run these queries in Supabase SQL Editor:

```sql
-- Check wall_art_orders structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'wall_art_orders'
ORDER BY ordinal_position;

-- Check printers table
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'printers'
ORDER BY ordinal_position;

-- Check creators table
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'creators'
ORDER BY ordinal_position;
```

### 5.2 Verify Required Columns

**wall_art_orders:**
- ✅ `job_id` (VARCHAR, UNIQUE)
- ✅ `status` (ENUM or VARCHAR)
- ✅ `accepted_by_printer_id` (UUID, nullable)
- ✅ `acceptance_timestamp` (TIMESTAMPTZ, nullable)

**printers:**
- ✅ `is_approved` (BOOLEAN)
- ✅ `approval_status` (VARCHAR)
- ✅ `is_active` (BOOLEAN)
- ✅ `cities_served` (TEXT[])

**creators:**
- ✅ `is_approved` (BOOLEAN)
- ✅ `approval_status` (VARCHAR)
- ✅ `is_active` (BOOLEAN)

### 5.3 Run Migrations (if needed)

If any columns are missing, run the migration files:
- `printer_approval_migration.sql`
- `creators_table.sql`
- `update_order_status_enum.sql`

---

## Step 6: Test Approval Flow

### 6.1 Test Printer Approval

1. **In Portal App:**
   - Register a new printer account
   - Verify status is "pending"

2. **In Portal App (Admin):**
   - Go to Admin → Printer Approvals
   - Approve the printer

3. **In Main App:**
   - Verify approved printers appear in job matching
   - Create a test order
   - Verify order is visible to approved printer

### 6.2 Test Creator Approval

1. **In Portal App:**
   - Register a new creator account
   - Upload a prompt pack
   - Verify pack is not visible in main app yet

2. **In Portal App (Admin):**
   - Go to Admin → Creator Approvals
   - Approve the creator

3. **In Main App:**
   - Verify approved creator's prompt packs appear
   - Test using the prompt pack

---

## Troubleshooting

### Issue: "Order not found in database"

**Cause**: Order wasn't saved by main app before calling Edge Function.

**Solution**: 
- Check main app logs for order creation errors
- Verify `wall_art_orders` table has the order
- Check `job_id` matches between main app and Edge Function

### Issue: "CORS error"

**Cause**: Edge Function CORS headers not set correctly.

**Solution**: 
- Verify `corsHeaders` in Edge Function
- Check Supabase project CORS settings
- Ensure `Access-Control-Allow-Origin` includes main app domain

### Issue: "Printer not seeing orders"

**Cause**: 
- Printer not approved
- Order status not `'sent_to_printer'`
- City mismatch (printer's `cities_served` doesn't match order's `delivery_city`)

**Solution**:
- Verify printer `is_approved = true` and `is_active = true`
- Check order `status = 'sent_to_printer'`
- Verify `delivery_city` matches printer's `cities_served` array

### Issue: "Status not updating in main app"

**Cause**: No Realtime subscription or polling.

**Solution**:
- Implement Realtime subscription (Step 4)
- Or add polling: Refresh order status every 30 seconds
- Or add manual refresh button

---

## Environment Variables Summary

### Main App (`.env`):
```env
# Existing
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key

# New/Update
PRINTER_APP_API_URL=https://[project-ref].supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-service-role-key  # Optional
```

### Portal App (Supabase Dashboard):
- `SUPABASE_URL` - Auto-set
- `SUPABASE_SERVICE_ROLE_KEY` - Auto-set
- No additional env vars needed (uses same Supabase project)

---

## Next Steps

1. ✅ Deploy Edge Function
2. ✅ Update main app `.env`
3. ✅ Test order creation flow
4. ⚠️ Implement Realtime status updates (optional but recommended)
5. ✅ Test approval flows
6. ✅ Monitor logs for errors

---

## Support

If you encounter issues:
1. Check Supabase Edge Function logs
2. Check main app backend logs
3. Verify database schema matches
4. Test API endpoints with Postman/curl
5. Review `APP_SYNC_ANALYSIS.md` for detailed architecture

---

**Last Updated**: Based on current codebase
**Status**: Ready for implementation

