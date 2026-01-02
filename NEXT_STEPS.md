# Next Steps - What's Left to Do

## ✅ What We've Completed

1. **Fixed CORS Issues** - Replaced Edge Functions with direct Supabase Client
2. **Fixed Database Column Errors** - Removed non-existent columns from queries
3. **Fixed Undefined Value Errors** - Added null checks for stats and prices
4. **Printer Operations Working** - All printer features now work:
   - View jobs
   - Accept jobs
   - Update job status
   - View stats
   - Manage settings

## 📋 What's Next

### Priority 1: Set Up Row Level Security (RLS) ✅ IMPORTANT

**Why:** Security - Prevents unauthorized access to data

**Steps:**
1. Go to Supabase Dashboard → SQL Editor
2. Run this SQL:

```sql
-- Enable RLS on printers table
ALTER TABLE printers ENABLE ROW LEVEL SECURITY;

-- Allow printers to read/update their own record
CREATE POLICY "Printers can view own profile" ON printers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Printers can update own profile" ON printers
  FOR UPDATE USING (auth.uid() = user_id);

-- Enable RLS on wall_art_orders table
ALTER TABLE wall_art_orders ENABLE ROW LEVEL SECURITY;

-- Allow printers to view available jobs
CREATE POLICY "Printers can view available jobs" ON wall_art_orders
  FOR SELECT USING (status = 'pending_acceptance' AND accepted_by_printer_id IS NULL);

-- Allow printers to view their accepted jobs
CREATE POLICY "Printers can view own accepted jobs" ON wall_art_orders
  FOR SELECT USING (
    accepted_by_printer_id IN (
      SELECT id FROM printers WHERE user_id = auth.uid()
    )
  );

-- Allow printers to accept jobs
CREATE POLICY "Printers can accept jobs" ON wall_art_orders
  FOR UPDATE USING (
    status = 'pending_acceptance' 
    AND accepted_by_printer_id IS NULL
  )
  WITH CHECK (
    accepted_by_printer_id IN (
      SELECT id FROM printers WHERE user_id = auth.uid()
    )
  );

-- Allow printers to update their accepted jobs
CREATE POLICY "Printers can update own accepted jobs" ON wall_art_orders
  FOR UPDATE USING (
    accepted_by_printer_id IN (
      SELECT id FROM printers WHERE user_id = auth.uid()
    )
  );
```

### Priority 2: Add Timestamp Columns (Optional)

**Why:** Track when jobs were printed/shipped/delivered

**Steps:**
1. Go to Supabase Dashboard → SQL Editor
2. Run: `supabase/add_status_timestamp_columns.sql`
3. Update `updateJobStatus` function to set timestamps

### Priority 3: Creator Operations

**Status:** Still using Edge Functions (`portal-creators`)

**Options:**
1. **Keep Edge Functions** - If they're working
2. **Convert to Supabase Client** - Same approach as printers (recommended)

**What needs conversion:**
- Get creator profile
- Get creator stats
- Get/create/update/delete packs
- Get/create/update/delete templates
- Get occasions

### Priority 4: Test Complete Flow

**Test Scenarios:**
1. **Printer Flow:**
   - ✅ Login as printer
   - ✅ View available jobs
   - ✅ Accept a job
   - ✅ Update job status (printed → shipped → delivered)
   - ✅ View stats
   - ✅ Update settings

2. **Creator Flow:**
   - Login as creator
   - Create a pack
   - Add templates
   - View stats

3. **Order Reception:**
   - Test `portal-orders` Edge Function
   - Send test order from main app
   - Verify order appears in printer dashboard

### Priority 5: Status Sync to Main App

**Current Status:** TODO comments in code

**What's Needed:**
- When printer accepts job → notify main app
- When printer updates status → notify main app
- Implement retry queue (already created, needs integration)

**Options:**
1. Use Edge Function for sync (keep it simple)
2. Use direct HTTP call from frontend (if main app allows)
3. Use webhook/queue system

### Priority 6: Environment Variables

**Required:**
- `VITE_SUPABASE_URL` - Already set
- `VITE_SUPABASE_ANON_KEY` - Already set
- `PRINTER_APP_API_KEY` - For portal-orders Edge Function
- `MAIN_APP_URL` - For status sync
- `MAIN_APP_API_KEY` - For status sync (if needed)

**Where to Set:**
- Frontend: `.env.local`
- Supabase Edge Functions: Dashboard → Edge Functions → Secrets

## 🎯 Recommended Order

1. **Set up RLS policies** (Security - Do this first!)
2. **Test complete printer flow** (Verify everything works)
3. **Convert creator operations** (If Edge Functions are causing issues)
4. **Add timestamp columns** (If you want status tracking)
5. **Implement status sync** (Connect to main app)
6. **Add order reception testing** (Test portal-orders)

## 🚀 Quick Wins

**If you want to move fast:**
1. Set up RLS (5 minutes)
2. Test printer flow (10 minutes)
3. Convert creator operations (30 minutes)

**If you want to be thorough:**
1. Set up RLS
2. Add timestamp columns
3. Test complete flow
4. Convert creator operations
5. Implement status sync
6. Add comprehensive testing

## 📝 Notes

- **Edge Functions**: Only `portal-orders` is needed now (receives orders from main app)
- **Supabase Client**: Use for all database operations (no CORS, no deployment issues)
- **Security**: RLS policies handle auth automatically
- **Status Sync**: Can be added later, doesn't block core functionality

---

**You're in a good place! The hard part (Edge Functions) is mostly done. Now it's just setup and testing.**

