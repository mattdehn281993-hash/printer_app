# 🔐 Admin Integration Guide

## Overview

You have **two options** for admin approval:

### **Option A: Use Portal Admin Page** ✅
- Admin page in portal (`/admin`)
- Only visible to admin role users
- Can approve/reject creators and printers

### **Option B: Use Main App Admin Page** ✅
- Use existing admin page in main app
- Portal Edge Functions can be called from main app
- Same API endpoints work from both apps

### **Option C: Both (Recommended)** ✅
- Admin pages in both portal and main app
- Both use the same Edge Functions
- Admin users can approve from either location

---

## 🔧 Current Setup

### **Admin Edge Function Endpoints**

All endpoints are available at: `https://your-project.supabase.co/functions/v1/portal-admin/*`

**Endpoints:**
- `GET /portal-admin/creators/pending` - Get pending creators
- `GET /portal-admin/printers/pending` - Get pending printers
- `POST /portal-admin/creators/:id/approve` - Approve creator
- `POST /portal-admin/creators/:id/reject` - Reject creator
- `POST /portal-admin/printers/:id/approve` - Approve printer
- `POST /portal-admin/printers/:id/reject` - Reject printer

**Authentication:** Requires admin user token in `Authorization: Bearer {token}` header

---

## 📋 Integration with Main App

### **Option 1: Call Edge Functions from Main App**

Your main app can call the same Edge Functions:

```javascript
// In your main app's admin page
const supabaseUrl = 'https://your-project.supabase.co';
const token = getAuthToken(); // Get from your auth system

// Get pending creators
const response = await fetch(`${supabaseUrl}/functions/v1/portal-admin/creators/pending`, {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
});

const data = await response.json();
const pendingCreators = data.creators;
```

### **Option 2: Use Both Admin Pages**

**Portal Admin Page:**
- URL: `http://localhost:3000/#/admin` (portal)
- Only visible to admin users
- Uses same Edge Functions

**Main App Admin Page:**
- Your existing admin page
- Can call same Edge Functions
- Both work independently

---

## 🔒 Admin Access Control

### **Current Admin Check**

The Edge Function checks for admin in this order:
1. Email ending with `@admin.com`
2. User metadata: `user_metadata.role === 'admin'`
3. App metadata: `app_metadata.role === 'admin'`

### **Set Admin Role**

**Method 1: Via SQL (Recommended)**
```sql
-- Set user metadata
UPDATE auth.users
SET raw_user_meta_data = jsonb_build_object('role', 'admin')
WHERE email = 'admin@example.com';
```

**Method 2: Via Supabase Dashboard**
1. Go to Authentication → Users
2. Find your admin user
3. Edit user metadata
4. Add: `{ "role": "admin" }`

**Method 3: Custom Admin Check**
Edit `supabase/functions/portal-admin/index.ts`:
```typescript
// Add your custom admin check logic
const { data: profile } = await supabaseClient
  .from('profiles')
  .select('role')
  .eq('user_id', user.id)
  .single()

const isAdmin = profile?.role === 'admin'
```

---

## 🎯 Portal Admin Page Access

The portal admin page (`/admin`) is:
- ✅ Protected route - requires authentication
- ✅ Admin-only - checks admin role before showing
- ✅ Auto-redirects non-admins to home page

**To access:**
1. Log in as admin user
2. Navigate to: `http://localhost:3000/#/admin`
3. View and approve pending users

---

## 📊 API Response Format

### **Get Pending Creators**
```json
{
  "creators": [
    {
      "id": "uuid",
      "name": "Creator Name",
      "email": "creator@example.com",
      "bio": "Bio text",
      "website": "https://creator.com",
      "approval_status": "pending",
      "is_approved": false,
      "created_at": "2024-01-01T00:00:00Z",
      "packs_count": 0
    }
  ]
}
```

### **Approve/Reject Response**
```json
{
  "success": true,
  "message": "Creator approved successfully",
  "creator": {
    "id": "uuid",
    "approval_status": "approved",
    "is_approved": true
  }
}
```

---

## 🔄 Workflow

### **Sign Up → Approval Flow:**

1. **User Signs Up:**
   - Creator/Printer creates account
   - Account saved with `approval_status: 'pending'`
   - `is_approved: false`

2. **Admin Reviews:**
   - Admin logs into portal (`/admin`) OR main app admin page
   - Sees list of pending users
   - Reviews user details

3. **Admin Approves/Rejects:**
   - Clicks "Approve" or "Reject"
   - Status updated in database
   - User can now log in (if approved)

4. **User Logs In:**
   - Approved users can access their dashboard
   - Pending/rejected users see error message

---

## ✅ Testing

### **Test Admin Access:**
1. Set your user as admin (see above)
2. Log in to portal
3. Navigate to `/admin`
4. Should see admin page (not redirected)

### **Test Non-Admin Access:**
1. Log in as regular user
2. Try to navigate to `/admin`
3. Should be redirected to home page

### **Test Approval:**
1. Sign up as new creator
2. Log in as admin
3. Go to `/admin`
4. Approve the creator
5. Creator should now be able to log in

---

## 🎉 Summary

- ✅ Portal admin page created and protected
- ✅ Edge Functions work from both portal and main app
- ✅ Admin role check implemented
- ✅ Can use either admin page (or both)

**Next Steps:**
1. Deploy `portal-admin` Edge Function
2. Set admin role for your user
3. Test admin access
4. Integrate with main app admin page (if needed)

