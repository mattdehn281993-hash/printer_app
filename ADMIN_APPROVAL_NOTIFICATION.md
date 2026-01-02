# Admin Approval Notification System

## Current Status

**❌ Automatic notifications are NOT implemented yet.**

Currently, when a creator or printer signs up:
- ✅ The account is created with `approval_status: 'pending'`
- ✅ The account appears in the admin dashboard
- ❌ **Admin is NOT automatically notified**

## How Admins Currently See Pending Approvals

Admins need to:
1. **Log into the admin dashboard** manually
2. **Check the pending creators/printers list**
3. **Manually approve or reject** accounts

## Implementation Options

### Option 1: Email Notifications (Recommended)

Send an email to admin when a new creator/printer signs up:

**Setup:**
1. Configure Supabase Email service
2. Create a database trigger that sends email on new signup
3. Or use a webhook/cron job to check for new pending accounts

**Example SQL Trigger:**
```sql
-- This would require Supabase's email service or external email service
CREATE OR REPLACE FUNCTION notify_admin_on_signup()
RETURNS TRIGGER AS $$
BEGIN
  -- Send email notification (requires email service setup)
  -- This is just a placeholder - actual implementation depends on email service
  PERFORM pg_notify('new_signup', json_build_object(
    'type', NEW.raw_user_meta_data->>'user_type',
    'email', NEW.email,
    'id', NEW.id
  )::text);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_new_signup_notify
  AFTER INSERT ON auth.users
  FOR EACH ROW
  WHEN (NEW.raw_user_meta_data->>'user_type' IS NOT NULL)
  EXECUTE FUNCTION notify_admin_on_signup();
```

### Option 2: Real-time Notifications (Supabase Realtime)

Use Supabase Realtime to notify admin dashboard when new signups occur:

**Setup:**
1. Enable Realtime on `creators` and `printers` tables
2. Admin dashboard listens for new rows
3. Show notification badge when new signups occur

**Frontend Implementation:**
```typescript
// In AdminPage.tsx
useEffect(() => {
  const channel = supabase
    .channel('new-signups')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'creators',
      filter: 'approval_status=eq.pending'
    }, (payload) => {
      // Show notification
      setNewSignups(prev => prev + 1);
      // Refresh pending list
      fetchPendingCreators();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);
```

### Option 3: Push Notifications (Browser/App)

Use browser push notifications or mobile app notifications:

**Setup:**
1. Request notification permission from admin
2. Send push notification when new signup occurs
3. Requires service worker setup

### Option 4: Webhook Integration

Set up a webhook that calls an external service (email, Slack, etc.):

**Setup:**
1. Create Edge Function that triggers on signup
2. Call external webhook (email service, Slack, etc.)
3. External service sends notification

## Recommended Implementation

### Quick Solution: Real-time Dashboard Updates

**Easiest to implement** - Just add Realtime subscriptions to the admin dashboard:

1. **Enable Realtime** on `creators` and `printers` tables in Supabase
2. **Update AdminPage.tsx** to listen for new signups
3. **Show notification badge** when new signups occur
4. **Auto-refresh** the pending list when new signups are detected

### Full Solution: Email + Real-time

**Best user experience** - Combine email notifications with real-time updates:

1. **Email notification** when signup occurs (admin gets email)
2. **Real-time updates** in dashboard (admin sees notification badge)
3. **Admin can approve** directly from email link or dashboard

## Current Workaround

Until notifications are implemented:

1. **Admin should check dashboard regularly** (daily/weekly)
2. **Or set up a cron job** to check for pending accounts and send email
3. **Or use Supabase Dashboard** to query pending accounts:
   ```sql
   SELECT COUNT(*) as pending_creators 
   FROM creators 
   WHERE approval_status = 'pending';
   ```

## Next Steps

1. **Decide on notification method** (email, real-time, or both)
2. **Implement real-time updates** in AdminPage (easiest)
3. **Set up email notifications** (if needed)
4. **Test notification flow**

---

**For now, admins need to manually check the dashboard for pending approvals.**

