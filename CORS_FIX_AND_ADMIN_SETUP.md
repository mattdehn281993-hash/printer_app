# ✅ CORS Fix & Admin Approval System

## 🔧 Issues Fixed

### **1. CORS Errors** ✅
**Problem:** Edge Functions weren't properly handling CORS preflight requests.

**Solution:**
- Updated `_shared/cors.ts` with `corsResponse` helper function
- Updated all Edge Functions to use `corsResponse` for OPTIONS requests
- Added `Access-Control-Max-Age` header

**Files Updated:**
- ✅ `supabase/functions/_shared/cors.ts`
- ✅ `supabase/functions/portal-printers/index.ts`
- ✅ `supabase/functions/portal-creators/index.ts`
- ✅ `supabase/functions/shared-occasions/index.ts`

---

### **2. Admin Approval System** ✅
**Problem:** No way to view and approve pending creators/printers.

**Solution:**
- Created `portal-admin` Edge Function with approval endpoints
- Created `AdminPage.tsx` frontend component
- Added admin route to App.tsx

**New Files:**
- ✅ `supabase/functions/portal-admin/index.ts` - Admin Edge Function
- ✅ `pages/AdminPage.tsx` - Admin approval interface

---

## 🚀 Deployment Steps

### **1. Deploy Updated Edge Functions**

```bash
# Deploy all functions (including new admin function)
supabase functions deploy portal-creators
supabase functions deploy portal-printers
supabase functions deploy shared-occasions
supabase functions deploy portal-admin
```

---

### **2. Admin Access Setup**

**Important:** The admin function currently checks for:
- Email ending with `@admin.com` OR
- User metadata with `role: 'admin'`

**To set up admin access:**

**Option A: Set user metadata (Recommended)**
```sql
-- In Supabase SQL Editor, update your user's metadata
UPDATE auth.users
SET raw_user_meta_data = jsonb_build_object('role', 'admin')
WHERE email = 'your-admin-email@example.com';
```

**Option B: Use admin email pattern**
- Create admin account with email ending in `@admin.com`

**Option C: Customize admin check**
- Edit `supabase/functions/portal-admin/index.ts`
- Update the `isAdmin` check logic (line ~30)

---

### **3. Access Admin Page**

Navigate to: `http://localhost:3000/#/admin`

**Note:** You must be logged in as an admin user to access this page.

---

## 📋 Admin Endpoints

### **Get Pending Creators**
```
GET /portal-admin/creators/pending
```

### **Get Pending Printers**
```
GET /portal-admin/printers/pending
```

### **Approve Creator**
```
POST /portal-admin/creators/:id/approve
```

### **Reject Creator**
```
POST /portal-admin/creators/:id/reject
```

### **Approve Printer**
```
POST /portal-admin/printers/:id/approve
```

### **Reject Printer**
```
POST /portal-admin/printers/:id/reject
```

---

## 🎯 How It Works

### **Sign Up Flow:**
1. User signs up as Creator or Printer
2. Account is created with `approval_status: 'pending'` and `is_approved: false`
3. User cannot log in until approved

### **Admin Approval Flow:**
1. Admin logs in and goes to `/admin`
2. Admin sees list of pending creators/printers
3. Admin clicks "Approve" or "Reject"
4. Status is updated in database
5. Approved users can now log in

---

## 🔒 Security Notes

**Current Implementation:**
- Admin check is basic (email pattern or metadata)
- **For production, implement proper role-based access:**
  - Create `profiles` table with `role` column
  - Check role in admin function
  - Use Row-Level Security (RLS) policies

**Recommended Production Setup:**
```sql
-- Add role to profiles table
ALTER TABLE profiles ADD COLUMN role TEXT DEFAULT 'user';
CREATE INDEX idx_profiles_role ON profiles(role);

-- Set admin role
UPDATE profiles SET role = 'admin' WHERE email = 'admin@example.com';

-- Then update admin function to check:
-- const { data: profile } = await supabaseClient
--   .from('profiles')
--   .select('role')
--   .eq('user_id', user.id)
--   .single()
-- const isAdmin = profile?.role === 'admin'
```

---

## ✅ Testing

1. **Test CORS:**
   - All API calls should work without CORS errors
   - Check browser console for any remaining CORS issues

2. **Test Admin Approval:**
   - Sign up as Creator (should be pending)
   - Log in as Admin
   - Go to `/admin`
   - Approve the creator
   - Creator should now be able to log in

---

## 🎉 Summary

- ✅ CORS fixed - All Edge Functions now handle preflight correctly
- ✅ Admin function created - Can approve/reject creators and printers
- ✅ Admin page created - UI for managing approvals
- ⚠️ Need to deploy functions and set up admin access

**Next:** Deploy the functions and test the admin approval flow!

