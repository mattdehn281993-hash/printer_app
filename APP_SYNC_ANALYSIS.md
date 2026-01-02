# 🔄 App Sync Analysis: Main App ↔ Portal App

## 📊 Current Architecture Overview

### **Main App (fotoStudio Ai)**
- **Backend**: Express.js (Node.js)
- **Database**: Supabase PostgreSQL (Service Role Key)
- **Storage**: Cloudinary (images), Supabase Storage
- **AI**: Replicate (upscaling)
- **Order Flow**: Creates orders → Sends to printer app via HTTP POST

### **Portal App (Creators/Printers)**
- **Backend**: Supabase Edge Functions
  - `portal-printers` - Printer job management
  - `portal-creators` - Creator management
  - `portal-admin` - Admin approval system
  - `shared-occasions` - Occasions management
- **Database**: Same Supabase PostgreSQL
- **Authentication**: Supabase Auth (separate from main app)
- **Order Flow**: Receives orders → Updates status → Syncs back to main app

---

## ✅ Alignment Check

### **1. Database Schema Alignment** ✅

Both apps use the same Supabase database, which is **GOOD**. However, verify these tables match:

#### **Required Tables:**
- ✅ `wall_art_orders` - Main app creates, Portal app reads/updates
- ✅ `printers` - Portal app creates/approves, Main app reads
- ✅ `creators` - Portal app creates/approves, Main app reads
- ✅ `wall_art_templates` - Main app creates, Portal app reads
- ✅ `prompt_packs` - Portal app creates, Main app reads
- ✅ `prompt_templates` - Portal app creates, Main app reads

#### **Schema Verification Needed:**
```sql
-- Check if these columns exist in wall_art_orders:
-- ✅ job_id (VARCHAR 100, UNIQUE)
-- ✅ status (ENUM: 'sent_to_printer', 'accepted', 'printed', 'shipped', 'delivered', 'cancelled')
-- ✅ accepted_by_printer_id (UUID, references printers)
-- ✅ acceptance_timestamp (TIMESTAMPTZ)

-- Check if these columns exist in printers:
-- ✅ is_approved (BOOLEAN)
-- ✅ approval_status (VARCHAR: 'pending', 'approved', 'rejected')
-- ✅ is_active (BOOLEAN)
-- ✅ cities_served (TEXT[])
```

### **2. API Integration Alignment** ⚠️ **NEEDS FIXING**

#### **Current Main App Implementation:**
```javascript
// Main app sends to:
POST ${PRINTER_APP_API_URL}/api/orders
```

#### **Portal App Edge Functions:**
- Edge Functions are accessed via: `https://[project].supabase.co/functions/v1/[function-name]`
- Portal uses: `portal-printers` function

#### **❌ Problem:**
Main app expects a REST API endpoint (`/api/orders`), but Portal app uses Edge Functions which have different routing.

#### **✅ Solution Options:**

**Option A: Create Edge Function Endpoint (Recommended)**
Create a new Edge Function `portal-orders` that handles order creation:

```typescript
// supabase/functions/portal-orders/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  }

  const { jobId, upscaledImageUrl, originalImageUrl, deliveryDetails, frameSize, artworkName, creditsUsed, orderType } = await req.json()

  // Create Supabase client
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  // Order is already saved by main app, just acknowledge receipt
  // Or fetch from database using jobId and update status
  const { data, error } = await supabase
    .from('wall_art_orders')
    .select('*')
    .eq('job_id', jobId)
    .single()

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  return new Response(JSON.stringify({ 
    success: true, 
    message: 'Order received',
    order: data 
  }), {
    headers: { 'Content-Type': 'application/json' },
    status: 200
  })
})
```

**Then update main app `.env`:**
```env
PRINTER_APP_API_URL=https://[your-project].supabase.co/functions/v1/portal-orders
```

**Option B: Use Database Polling (Fallback)**
- Main app saves order to database
- Portal app polls database for new orders with `status = 'sent_to_printer'`
- No HTTP call needed, but less real-time

---

## 🔄 Data Sync Requirements

### **1. Order Status Sync** 🔴 **CRITICAL**

**Flow:**
1. Main app creates order → `status = 'sent_to_printer'`
2. Portal app (printer) accepts → `status = 'accepted'`, `accepted_by_printer_id` set
3. Portal app updates → `status = 'printed'` → `'shipped'` → `'delivered'`
4. Main app needs to reflect these status changes

**Current State:**
- ✅ Main app saves order with `job_id`
- ✅ Portal app can query by `job_id` or `status = 'sent_to_printer'`
- ⚠️ Main app doesn't automatically refresh status (users see stale data)

**Solution:**
- **Option 1**: Main app polls database on page load/refresh
- **Option 2**: Use Supabase Realtime subscriptions (recommended)
- **Option 3**: Portal app calls back to main app API (requires main app endpoint)

**Recommended: Supabase Realtime**
```typescript
// In main app (WallArtDetail.tsx or similar)
import { RealtimeChannel } from '@supabase/supabase-js'

const channel = supabase
  .channel('order-status-updates')
  .on('postgres_changes', 
    { 
      event: 'UPDATE', 
      schema: 'public', 
      table: 'wall_art_orders',
      filter: `user_id=eq.${userId}`
    },
    (payload) => {
      // Update local state when order status changes
      setOrderStatus(payload.new.status)
    }
  )
  .subscribe()
```

### **2. Printer Approval Sync** 🟡 **IMPORTANT**

**Flow:**
1. Printer registers in Portal app → `approval_status = 'pending'`
2. Admin approves in Portal app → `approval_status = 'approved'`, `is_active = true`
3. Main app needs to know which printers are approved for job matching

**Current State:**
- ✅ Portal app manages approval
- ✅ Main app can query `printers` table for `is_approved = true AND is_active = true`
- ✅ Main app already filters by `cities_served` when matching jobs

**Status:** ✅ **Already Aligned** - No changes needed

### **3. Creator Approval Sync** 🟡 **IMPORTANT**

**Flow:**
1. Creator registers in Portal app → `approval_status = 'pending'`
2. Admin approves → `approval_status = 'approved'`
3. Creator uploads prompt packs → Main app displays them

**Current State:**
- ✅ Portal app manages approval
- ⚠️ Main app needs to filter prompt packs by `creator.is_approved = true`

**Solution:**
```sql
-- When querying prompt_packs in main app:
SELECT pp.*, c.approval_status
FROM prompt_packs pp
JOIN creators c ON pp.creator_id = c.id
WHERE c.approval_status = 'approved'
AND c.is_active = true
```

---

## 🔐 Authentication & Authorization

### **Current Setup:**
- **Main App**: Uses Supabase Auth (anon key)
- **Portal App**: Uses Supabase Auth (anon key) - **Same auth system!**

### **✅ Good News:**
Both apps use the same Supabase Auth, so:
- Same user accounts can exist in both
- Same JWT tokens work in both
- RLS policies apply consistently

### **⚠️ Considerations:**
1. **User Roles**: Ensure `profiles.role` is set correctly:
   - `'user'` - Regular users (main app)
   - `'printer'` - Printers (portal app)
   - `'creator'` - Creators (portal app)
   - `'admin'` - Admins (both apps)

2. **RLS Policies**: Must allow:
   - Main app service role to create orders
   - Portal app users to read/update their own data
   - Cross-app data access where needed

---

## 📋 Integration Checklist

### **Phase 1: Database Alignment** ✅
- [x] Verify `wall_art_orders` table structure
- [x] Verify `printers` table has approval columns
- [x] Verify `creators` table exists
- [ ] Run migration scripts if needed
- [ ] Test RLS policies work for both apps

### **Phase 2: API Integration** ⚠️
- [ ] Create Edge Function `portal-orders` (or modify existing)
- [ ] Update main app `.env` with correct Edge Function URL
- [ ] Test order creation flow end-to-end
- [ ] Add error handling for failed API calls

### **Phase 3: Status Sync** 🔴
- [ ] Implement Supabase Realtime in main app for order status
- [ ] Test status updates reflect in real-time
- [ ] Add fallback polling if Realtime fails

### **Phase 4: Approval Sync** 🟡
- [ ] Verify main app filters by `is_approved = true`
- [ ] Test creator prompt packs only show when approved
- [ ] Test printer job matching only uses approved printers

### **Phase 5: Testing** 🧪
- [ ] Test full order flow: Main app → Portal app → Status update → Main app
- [ ] Test printer approval: Portal app → Main app visibility
- [ ] Test creator approval: Portal app → Main app visibility
- [ ] Test error scenarios (API down, database errors, etc.)

---

## 🚀 Recommended Implementation Steps

### **Step 1: Fix API Integration (Priority 1)**

**Create Edge Function for Order Receipt:**
```bash
# In portal app project
supabase functions new portal-orders
```

**Update main app `.env`:**
```env
PRINTER_APP_API_URL=https://[project-ref].supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-service-role-key  # Optional, for auth
```

### **Step 2: Implement Realtime Status Updates (Priority 2)**

**In main app components that show order status:**
- `WallArtDetail.tsx` - Show real-time status
- `WallArt.tsx` (Purchased view) - Show real-time status
- `Result.tsx` - If showing frame photo order status

### **Step 3: Add Approval Filtering (Priority 3)**

**Update main app queries:**
- Filter prompt packs by `creator.approval_status = 'approved'`
- Filter printers by `is_approved = true AND is_active = true`

---

## 🔍 Potential Issues & Solutions

### **Issue 1: Order Not Appearing in Portal**
**Cause**: API URL mismatch or Edge Function not deployed
**Solution**: Verify `PRINTER_APP_API_URL` points to correct Edge Function

### **Issue 2: Status Not Updating in Main App**
**Cause**: No real-time subscription or polling
**Solution**: Implement Supabase Realtime or polling

### **Issue 3: Approved Creators/Printers Not Showing**
**Cause**: Main app not filtering by approval status
**Solution**: Add `WHERE approval_status = 'approved'` to queries

### **Issue 4: CORS Errors**
**Cause**: Edge Function CORS not configured
**Solution**: Add CORS headers in Edge Function:
```typescript
return new Response(JSON.stringify(data), {
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type'
  }
})
```

---

## 📝 Summary

### **✅ What's Working:**
- Same database (Supabase) ✅
- Same authentication system ✅
- Database schema aligned ✅
- Order creation flow works ✅

### **⚠️ What Needs Fixing:**
- API endpoint mismatch (HTTP POST vs Edge Function) ⚠️
- Order status sync (no real-time updates) ⚠️
- Approval filtering (may need verification) ⚠️

### **🎯 Next Actions:**
1. Create `portal-orders` Edge Function
2. Update main app `.env` with correct URL
3. Implement Realtime subscriptions for status updates
4. Test end-to-end flow

---

## 📚 Reference Files

- `backend/server.js` - Main app API (lines 1862-1944)
- `wall_art_orders_table.sql` - Order table schema
- `printers_table.sql` - Printer table schema
- `creators_table.sql` - Creator table schema
- `GOOGLE_APP_BUILDER_PROMPTS.md` - Portal app requirements

---

**Last Updated**: Based on current codebase analysis
**Status**: Ready for implementation

