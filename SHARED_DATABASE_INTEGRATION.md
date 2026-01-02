# Shared Database Integration - Portal App & Main App

## 🎯 Key Point

**Both apps use the SAME Supabase database** - No communication layer needed! Data is automatically shared.

## 📊 How Data Flows

```
┌─────────────────┐                    ┌─────────────────┐
│   Portal App    │                    │   Main App      │
│  (This App)     │                    │  (FotoStudio)   │
└────────┬────────┘                    └────────┬────────┘
         │                                      │
         │  Both apps connect to the same      │
         │  Supabase database                  │
         │                                      │
         └──────────────┬───────────────────────┘
                        │
                        ▼
              ┌─────────────────┐
              │  Supabase DB    │
              │  - creators     │
              │  - printers     │
              │  - profiles     │
              │  - orders       │
              └─────────────────┘
```

## ✅ What Works Automatically

### 1. Creator Signups
- **Portal App**: User signs up → Record created in `creators` table
- **Main App**: Admin page queries `creators` table → Sees new signup immediately
- **No API calls needed** - Direct database access

### 2. Printer Signups
- **Portal App**: User signs up → Record created in `printers` table
- **Main App**: Admin page queries `printers` table → Sees new signup immediately
- **No API calls needed** - Direct database access

### 3. Approvals
- **Main App**: Admin approves → Updates `approval_status` in database
- **Portal App**: Creator/Printer checks status → Sees approval immediately
- **No sync needed** - Same database!

### 4. Orders
- **Main App**: Creates order → Record in `wall_art_orders` table
- **Portal App**: Printer queries orders → Sees new orders immediately
- **No webhooks needed** - Direct database access

## 🔧 Implementation

### Portal App (This App)
- ✅ Uses Supabase Client directly
- ✅ Queries `creators`, `printers`, `wall_art_orders` tables
- ✅ No Edge Functions needed (except `portal-orders` for receiving orders)

### Main App (FotoStudio)
- ✅ Can use Supabase Client directly (recommended)
- ✅ OR use Edge Functions if preferred
- ✅ Queries same tables: `creators`, `printers`, `wall_art_orders`

## 📋 Database Tables Shared

| Table | Purpose | Used By |
|-------|---------|---------|
| `creators` | Creator profiles & approval status | Portal App, Main App |
| `printers` | Printer profiles & approval status | Portal App, Main App |
| `profiles` | User profiles & roles | Portal App, Main App |
| `wall_art_orders` | Print job orders | Portal App, Main App |
| `prompt_packs` | Creator prompt packs | Portal App, Main App |
| `prompt_templates` | Creator templates | Portal App, Main App |
| `occasions` | Occasions for packs | Portal App, Main App |

## 🔄 Real-time Updates (Optional)

Both apps can use Supabase Realtime for instant updates:

```typescript
// Subscribe to new creator signups
supabase
  .channel('new-creators')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'creators',
    filter: 'approval_status=eq.pending'
  }, (payload) => {
    console.log('New creator signed up!', payload.new);
    // Update UI
  })
  .subscribe();
```

## 🔒 Security Considerations

### Row Level Security (RLS)
- ✅ Both apps respect RLS policies
- ✅ Admins can see all records (if RLS allows)
- ✅ Users can only see their own records

### Authentication
- ✅ Both apps use Supabase Auth
- ✅ Same user accounts work in both apps
- ✅ JWT tokens are valid across both apps

## 🚀 Quick Start for Main App Team

1. **Install Supabase Client**
   ```bash
   npm install @supabase/supabase-js
   ```

2. **Initialize Client**
   ```typescript
   import { createClient } from '@supabase/supabase-js';
   
   const supabase = createClient(
     process.env.SUPABASE_URL!,
     process.env.SUPABASE_ANON_KEY!
   );
   ```

3. **Query Pending Creators**
   ```typescript
   const { data } = await supabase
     .from('creators')
     .select('*')
     .eq('approval_status', 'pending');
   ```

4. **Approve Creator**
   ```typescript
   await supabase
     .from('creators')
     .update({ approval_status: 'approved', is_approved: true })
     .eq('id', creatorId);
   ```

That's it! No API calls, no webhooks, no sync - it just works! 🎉

## 📝 Notes

- **Column Names**: The `creators` table uses `website_url`, not `website`
- **Approval Status**: Values are `'pending'`, `'approved'`, or `'rejected'`
- **Timestamps**: All timestamps are in ISO 8601 format
- **User IDs**: Both apps use the same `auth.users` table, so `user_id` references are consistent

## ✅ Testing Checklist

- [ ] Sign up as creator in portal app
- [ ] Verify creator appears in main app admin page
- [ ] Approve creator in main app
- [ ] Verify creator sees approval in portal app
- [ ] Sign up as printer in portal app
- [ ] Verify printer appears in main app admin page
- [ ] Approve printer in main app
- [ ] Verify printer sees approval in portal app

---

**Since both apps share the same database, integration is automatic! No communication layer needed.** 🚀

