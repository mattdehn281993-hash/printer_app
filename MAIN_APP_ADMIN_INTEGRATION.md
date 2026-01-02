# Main App Admin Integration Guide

## 🎯 Overview

Since **both apps share the same Supabase database**, signups from the portal app automatically appear in the main app's admin page. **No special communication is needed** - the data is already available!

## ✅ How It Works

1. **Portal App**: User signs up → Creates record in `creators` or `printers` table with `approval_status: 'pending'`
2. **Main App**: Admin page queries the same `creators` or `printers` table → Sees all pending signups immediately
3. **Approval**: Admin approves → Updates `approval_status` to `'approved'` → Both apps see the update

## 🔧 Implementation Options

### Option 1: Direct Database Query (Recommended - Same as Portal App)

**Best approach** - Query the database directly using Supabase Client, just like the portal app does:

```typescript
// In main app's admin page
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Get pending creators
const { data: creators, error } = await supabase
  .from('creators')
  .select('id, name, email, bio, website_url, approval_status, is_approved, created_at')
  .eq('approval_status', 'pending')
  .order('created_at', { ascending: false });

// Get pending printers
const { data: printers, error } = await supabase
  .from('printers')
  .select('id, business_name, email, phone, approval_status, is_approved, created_at')
  .eq('approval_status', 'pending')
  .order('created_at', { ascending: false });

// Approve creator
const { error } = await supabase
  .from('creators')
  .update({ approval_status: 'approved', is_approved: true })
  .eq('id', creatorId);

// Reject creator
const { error } = await supabase
  .from('creators')
  .update({ approval_status: 'rejected', is_approved: false })
  .eq('id', creatorId);
```

**Benefits:**
- ✅ No CORS issues
- ✅ No Edge Function deployment needed
- ✅ Immediate updates (no API calls)
- ✅ Same pattern as portal app (consistent)
- ✅ Works automatically - data is already there!

### Option 2: Use Edge Function (If Main App Prefers API)

If the main app prefers to use an API endpoint, it can call the `portal-admin` Edge Function:

```typescript
// Get pending creators
const response = await fetch(
  `${SUPABASE_URL}/functions/v1/portal-admin/creators/pending`,
  {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  }
);

const data = await response.json();
const creators = data.creators;

// Approve creator
const response = await fetch(
  `${SUPABASE_URL}/functions/v1/portal-admin/creators/${creatorId}/approve`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  }
);
```

**Note:** This requires:
- Edge Function deployment (`portal-admin`)
- CORS configuration
- Admin authentication setup

## 📋 Database Schema

### Creators Table
```sql
CREATE TABLE creators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  name VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  bio TEXT,
  website_url TEXT,  -- Note: website_url, not website
  approval_status VARCHAR DEFAULT 'pending',
  is_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Printers Table
```sql
CREATE TABLE printers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  business_name VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  phone VARCHAR,
  cities_served TEXT,
  approval_status VARCHAR DEFAULT 'pending',
  is_approved BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## 🔐 Authentication & Authorization

### Admin Role Check

The main app needs to verify that the user is an admin. Options:

**Option 1: Check profiles table**
```typescript
const { data: profile } = await supabase
  .from('profiles')
  .select('role')
  .eq('id', user.id)
  .single();

if (profile?.role !== 'admin') {
  throw new Error('Admin access required');
}
```

**Option 2: Check user metadata**
```typescript
const { data: { user } } = await supabase.auth.getUser();
const isAdmin = user?.user_metadata?.role === 'admin';
```

**Option 3: Check email domain (for testing)**
```typescript
const isAdmin = user?.email?.endsWith('@admin.com');
```

## 🔄 Real-time Updates (Optional)

To show new signups in real-time without refreshing:

```typescript
// Subscribe to new creator signups
const channel = supabase
  .channel('new-creator-signups')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'creators',
    filter: 'approval_status=eq.pending'
  }, (payload) => {
    // New creator signed up!
    console.log('New creator:', payload.new);
    // Refresh the list or add to UI
    fetchPendingCreators();
  })
  .subscribe();

// Subscribe to approval updates
const approvalChannel = supabase
  .channel('creator-approvals')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'creators',
    filter: 'approval_status=eq.approved'
  }, (payload) => {
    // Creator was approved!
    console.log('Creator approved:', payload.new);
    // Remove from pending list
    removeFromPendingList(payload.new.id);
  })
  .subscribe();
```

## 🚀 Quick Setup for Main App

### Step 1: Install Supabase Client

```bash
npm install @supabase/supabase-js
```

### Step 2: Initialize Supabase Client

```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);
```

### Step 3: Create Admin Service

```typescript
// services/admin.ts
export const adminService = {
  // Get pending creators
  getPendingCreators: async () => {
    const { data, error } = await supabase
      .from('creators')
      .select('id, name, email, bio, website_url, approval_status, is_approved, created_at')
      .eq('approval_status', 'pending')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  // Get pending printers
  getPendingPrinters: async () => {
    const { data, error } = await supabase
      .from('printers')
      .select('id, business_name, email, phone, approval_status, is_approved, created_at')
      .eq('approval_status', 'pending')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  // Approve creator
  approveCreator: async (creatorId: string) => {
    const { error } = await supabase
      .from('creators')
      .update({ approval_status: 'approved', is_approved: true })
      .eq('id', creatorId);
    
    if (error) throw error;
  },

  // Reject creator
  rejectCreator: async (creatorId: string) => {
    const { error } = await supabase
      .from('creators')
      .update({ approval_status: 'rejected', is_approved: false })
      .eq('id', creatorId);
    
    if (error) throw error;
  },

  // Approve printer
  approvePrinter: async (printerId: string) => {
    const { error } = await supabase
      .from('printers')
      .update({ approval_status: 'approved', is_approved: true })
      .eq('id', printerId);
    
    if (error) throw error;
  },

  // Reject printer
  rejectPrinter: async (printerId: string) => {
    const { error } = await supabase
      .from('printers')
      .update({ approval_status: 'rejected', is_approved: false })
      .eq('id', printerId);
    
    if (error) throw error;
  },
};
```

### Step 4: Use in Admin Page

```typescript
// pages/AdminPage.tsx
import { adminService } from '../services/admin';

const AdminPage = () => {
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPendingCreators();
  }, []);

  const loadPendingCreators = async () => {
    try {
      const data = await adminService.getPendingCreators();
      setCreators(data);
    } catch (error) {
      console.error('Failed to load creators:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (creatorId: string) => {
    try {
      await adminService.approveCreator(creatorId);
      // Refresh list
      await loadPendingCreators();
    } catch (error) {
      console.error('Failed to approve:', error);
    }
  };

  // ... rest of component
};
```

## 🔒 Row Level Security (RLS)

Make sure RLS policies allow admins to read and update:

```sql
-- Allow admins to view all creators
CREATE POLICY "Admins can view all creators" ON creators
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Allow admins to update creators
CREATE POLICY "Admins can update creators" ON creators
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

## ✅ Testing

1. **Sign up as creator in portal app**
2. **Check main app admin page** - Should see pending creator immediately
3. **Approve in main app**
4. **Check portal app** - Creator should see approval status updated

## 🎉 Summary

**Since both apps share the same database:**
- ✅ **No API communication needed** - Data is automatically available
- ✅ **No webhooks needed** - Database changes are instant
- ✅ **No sync needed** - It's the same data!
- ✅ **Real-time updates** - Use Supabase Realtime if needed
- ✅ **Simple implementation** - Just query the database directly

**The main app can start querying the database immediately - signups from the portal app will appear automatically!** 🚀

