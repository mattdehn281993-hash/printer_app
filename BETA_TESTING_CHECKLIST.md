# 🧪 Beta Testing Checklist

**Status:** ✅ **Ready for Beta Testing**

---

## ✅ **Pre-Testing Verification**

### **1. Database Setup** ✅
- ✅ `declined_by_printer_ids` column added to `wall_art_orders` table
- ✅ Database functions created (`increment_template_count`, `decrement_template_count`, `accept_print_job`)
- ✅ Required indexes created
- ✅ Storage buckets created (`template-images`, `marketing-templates`)

**Action:** Verify by running in Supabase SQL Editor:
```sql
-- Check if column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'wall_art_orders' 
  AND column_name = 'declined_by_printer_ids';
```

### **2. Edge Functions Deployment** ✅
- ✅ `portal-creators` (v15) - ACTIVE
- ✅ `portal-printers` (v23) - ACTIVE (includes decline endpoint)
- ✅ `portal-admin` (v13) - ACTIVE
- ✅ `portal-orders` (v15) - ACTIVE
- ✅ `shared-occasions` (v12) - ACTIVE

**Action:** Verify all functions are ACTIVE:
```bash
supabase functions list
```

### **3. Environment Configuration** ✅
- ✅ `.env.local` exists
- ✅ `VITE_SUPABASE_URL` configured
- ✅ `VITE_SUPABASE_ANON_KEY` configured
- ✅ `PRINTER_APP_API_URL` configured
- ✅ `PRINTER_APP_API_KEY` configured

**Action:** Verify environment variables are set

---

## 🧪 **Beta Testing Scenarios**

### **Test 1: Authentication & User Onboarding** ✅

#### **1.1 Creator Sign Up**
- [ ] Click "Creator" on role selection page
- [ ] Fill out signup form (email, password, name, bio, website)
- [ ] Submit form
- [ ] Verify user is created
- [ ] Verify approval status shows as "pending"
- [ ] Verify user can access creator dashboard (but limited features)

#### **1.2 Printer Sign Up**
- [ ] Click "Printer" on role selection page
- [ ] Fill out signup form (email, password, business name, phone, cities served)
- [ ] Submit form
- [ ] Verify user is created
- [ ] Verify approval status shows as "pending"
- [ ] Verify user can access printer dashboard (but limited features)

#### **1.3 Login (Email/Password)**
- [ ] Navigate to login page
- [ ] Enter valid email/password
- [ ] Click "Sign In"
- [ ] Verify successful login
- [ ] Verify redirect to appropriate dashboard

#### **1.4 Google OAuth**
- [ ] Click "Sign in with Google"
- [ ] Complete Google OAuth flow
- [ ] Verify successful login
- [ ] Verify redirect to appropriate dashboard

#### **1.5 Logout**
- [ ] Click logout button
- [ ] Verify user is logged out
- [ ] Verify redirect to role selection page

---

### **Test 2: Admin Approval Flow** ✅

#### **2.1 Admin Login**
- [ ] Login with admin account
- [ ] Navigate to `/admin`
- [ ] Verify admin page loads

#### **2.2 Approve Creator**
- [ ] View pending creators list
- [ ] Click "Approve" on a pending creator
- [ ] Verify creator status changes to "approved"
- [ ] Verify creator can now create packs/templates

#### **2.3 Reject Creator**
- [ ] View pending creators list
- [ ] Click "Reject" on a pending creator
- [ ] Verify creator status changes to "rejected"
- [ ] Verify creator sees rejection message

#### **2.4 Approve Printer**
- [ ] View pending printers list
- [ ] Click "Approve" on a pending printer
- [ ] Verify printer status changes to "approved"
- [ ] Verify printer can now view/accept jobs

#### **2.5 Reject Printer**
- [ ] View pending printers list
- [ ] Click "Reject" on a pending printer
- [ ] Verify printer status changes to "rejected"
- [ ] Verify printer sees rejection message

---

### **Test 3: Creator Features** ✅

#### **3.1 Complete Profile**
- [ ] Login as creator (approved)
- [ ] Navigate to complete profile page (if prompted)
- [ ] Fill out missing profile fields
- [ ] Submit profile
- [ ] Verify profile is saved

#### **3.2 Create Occasion**
- [ ] Navigate to occasions section
- [ ] Click "Create Occasion"
- [ ] Enter occasion name and description
- [ ] Submit form
- [ ] Verify occasion is created
- [ ] Verify occasion appears in list

#### **3.3 Create Pack**
- [ ] Navigate to "Create Pack"
- [ ] Select occasion
- [ ] Enter pack name and description
- [ ] Select gender
- [ ] Submit form
- [ ] Verify pack is created
- [ ] Verify pack appears in dashboard

#### **3.4 Add Template to Pack**
- [ ] Navigate to pack details
- [ ] Click "Add Template"
- [ ] Fill out template form:
  - Name, description
  - Base prompt
  - Category (Pack/Trending)
  - Gender
  - Upload sample image
  - Add props (JSON)
- [ ] Submit form
- [ ] Verify template is created
- [ ] Verify image is uploaded to storage
- [ ] Verify template appears in pack

#### **3.5 Edit Template**
- [ ] Navigate to template in pack
- [ ] Click "Edit"
- [ ] Modify template fields
- [ ] Save changes
- [ ] Verify changes are saved

#### **3.6 Delete Template**
- [ ] Navigate to template in pack
- [ ] Click "Delete"
- [ ] Confirm deletion
- [ ] Verify template is deleted
- [ ] Verify pack template count decreases

#### **3.7 Delete Pack**
- [ ] Navigate to pack
- [ ] Click "Delete Pack"
- [ ] Confirm deletion (if pack has templates, should show error)
- [ ] Delete all templates first (if needed)
- [ ] Delete pack
- [ ] Verify pack is deleted

#### **3.8 Create Marketing Ad Template**
- [ ] Navigate to "Marketing Templates"
- [ ] Click "Create Template"
- [ ] Fill out form:
  - Name, description
  - Business type
  - Ad type
  - Template type
  - Generation method
  - Base prompt
  - Aspect ratio
  - Upload sample image
  - Upload model image (if image-to-image)
  - Add model metadata (JSON)
- [ ] Submit form
- [ ] Verify template is created
- [ ] Verify images are uploaded
- [ ] Verify template appears in list (with "pending" status)

#### **3.9 View Dashboard Stats**
- [ ] Navigate to creator dashboard
- [ ] Verify stats display:
  - Total packs
  - Total templates
  - Account status
- [ ] Verify stats are accurate

---

### **Test 4: Printer Features** ✅

#### **4.1 Complete Profile**
- [ ] Login as printer (approved)
- [ ] Navigate to complete profile page (if prompted)
- [ ] Fill out missing profile fields
- [ ] Submit profile
- [ ] Verify profile is saved

#### **4.2 View Available Jobs**
- [ ] Navigate to printer dashboard
- [ ] Verify "Available Jobs" section displays
- [ ] Verify jobs show:
  - Preview image
  - Artwork name
  - Frame size
  - Delivery location
  - Price
  - Accept/Decline buttons
- [ ] Verify jobs are filtered by cities served

#### **4.3 Accept Job** ✅ **NEW**
- [ ] View available jobs
- [ ] Click "Accept Job" on a job
- [ ] Verify job is accepted
- [ ] Verify job moves to "My Accepted Jobs" section
- [ ] Verify job disappears from "Available Jobs"
- [ ] Verify other printers can still see job (if not accepted yet)
- [ ] Verify status shows as "accepted"

#### **4.4 Decline Job** ✅ **NEW FEATURE**
- [ ] View available jobs
- [ ] Click "Decline" on a job
- [ ] Verify confirmation dialog appears
- [ ] Confirm decline
- [ ] Verify job disappears from "Available Jobs"
- [ ] Verify declined job no longer appears for this printer
- [ ] Verify other printers can still see the job
- [ ] Log out and log back in
- [ ] Verify declined job still doesn't appear

#### **4.5 Update Job Status**
- [ ] Navigate to accepted job
- [ ] Click "Mark as Printed"
- [ ] Verify status updates to "printed"
- [ ] Verify printed_at timestamp is set
- [ ] Click "Mark as Shipped"
- [ ] Verify status updates to "shipped"
- [ ] Verify shipped_at timestamp is set
- [ ] Click "Mark as Delivered"
- [ ] Verify status updates to "delivered"
- [ ] Verify delivered_at timestamp is set

#### **4.6 View Job Details**
- [ ] Click on an accepted job
- [ ] Verify job details page shows:
  - Full-size image
  - Order information
  - Delivery information
  - Status timeline
  - Action buttons
- [ ] Verify timeline shows correct status progression

#### **4.7 View Dashboard Stats**
- [ ] Navigate to printer dashboard
- [ ] Verify stats display:
  - Total jobs received
  - Pending jobs
  - Delivered jobs
  - Total revenue
- [ ] Verify stats are accurate

#### **4.8 Update Settings**
- [ ] Navigate to printer settings
- [ ] Update business name
- [ ] Update phone number
- [ ] Update cities served
- [ ] Update print sizes
- [ ] Update base price
- [ ] Update offers
- [ ] Save settings
- [ ] Verify changes are saved
- [ ] Refresh page
- [ ] Verify settings persist

---

### **Test 5: Admin Template Approval** ✅

#### **5.1 View Pending Templates**
- [ ] Login as admin
- [ ] Navigate to `/admin`
- [ ] Click "Templates" tab
- [ ] Verify pending templates show:
  - Template preview image
  - Creator information
  - Template details
  - Approve/Reject buttons

#### **5.2 Approve Template**
- [ ] View pending template
- [ ] Click "Approve"
- [ ] Verify template status changes to "active"
- [ ] Verify template disappears from pending list
- [ ] Verify creator can see template as approved

#### **5.3 Reject Template**
- [ ] View pending template
- [ ] Click "Reject"
- [ ] Verify template is deleted
- [ ] Verify template disappears from list
- [ ] Verify creator sees template as rejected

---

### **Test 6: Edge Cases & Error Handling** ✅

#### **6.1 Accept Already Accepted Job**
- [ ] Login as Printer A
- [ ] Accept a job
- [ ] Login as Printer B
- [ ] Try to accept the same job
- [ ] Verify error message appears: "Job already accepted"

#### **6.2 Decline Already Declined Job**
- [ ] Decline a job
- [ ] Try to decline the same job again
- [ ] Verify job still doesn't appear (already declined)

#### **6.3 Accept from Wrong Status**
- [ ] Try to accept a job that's already been accepted
- [ ] Verify appropriate error message

#### **6.4 Invalid Form Data**
- [ ] Submit forms with missing required fields
- [ ] Verify validation errors appear
- [ ] Verify forms don't submit

#### **6.5 Image Upload Errors**
- [ ] Try to upload invalid image format
- [ ] Try to upload image that's too large
- [ ] Verify appropriate error messages

#### **6.6 Network Errors**
- [ ] Disconnect network
- [ ] Try to perform actions
- [ ] Verify error handling
- [ ] Reconnect network
- [ ] Verify retry mechanism works

---

### **Test 7: Real-Time Updates** ✅

#### **7.1 New Order Notification**
- [ ] Login as Printer A in Browser 1
- [ ] Login as Printer B in Browser 2
- [ ] Create a new order (via main app or admin)
- [ ] Verify both printers see new order in real-time (or after refresh)

#### **7.2 Order Status Updates**
- [ ] Accept a job as Printer A
- [ ] Login as Creator (or Admin)
- [ ] Verify order status updates in real-time (or after refresh)

---

### **Test 8: Performance & UI/UX** ✅

#### **8.1 Page Load Times**
- [ ] Verify dashboard loads within 2-3 seconds
- [ ] Verify image loading is optimized
- [ ] Verify no unnecessary API calls

#### **8.2 Responsive Design**
- [ ] Test on desktop (1920x1080)
- [ ] Test on tablet (768x1024)
- [ ] Test on mobile (375x667)
- [ ] Verify UI is usable on all screen sizes

#### **8.3 User Experience**
- [ ] Verify navigation is intuitive
- [ ] Verify error messages are clear
- [ ] Verify success messages appear
- [ ] Verify loading states show during operations
- [ ] Verify buttons are properly disabled during operations

---

## 📊 **Testing Results Template**

### **Test Results Summary**

| Test Category | Passed | Failed | Notes |
|--------------|--------|--------|-------|
| Authentication | | | |
| Admin Approval | | | |
| Creator Features | | | |
| Printer Features | | | |
| Admin Template Approval | | | |
| Edge Cases | | | |
| Real-Time Updates | | | |
| Performance & UX | | | |

### **Issues Found**

| Issue | Severity | Description | Steps to Reproduce |
|-------|----------|-------------|-------------------|
| | | | |

---

## ✅ **Beta Testing Readiness Checklist**

### **Before Starting Beta Testing:**

- [ ] All Edge Functions deployed and ACTIVE
- [ ] Database migrations run successfully
- [ ] Storage buckets created and configured
- [ ] Environment variables configured
- [ ] At least one admin account created
- [ ] Test data prepared (optional):
  - Sample occasions
  - Sample packs
  - Sample orders

### **During Beta Testing:**

- [ ] Test with real users
- [ ] Collect feedback
- [ ] Document bugs/issues
- [ ] Monitor Edge Function logs
- [ ] Monitor database performance

### **After Beta Testing:**

- [ ] Review all issues found
- [ ] Prioritize fixes
- [ ] Update documentation
- [ ] Plan release

---

## 🚀 **Quick Start Beta Testing**

1. **Create Test Accounts:**
   ```sql
   -- Create admin account (run in Supabase SQL Editor)
   UPDATE auth.users
   SET raw_user_meta_data = jsonb_build_object('role', 'admin')
   WHERE email = 'admin@test.com';
   ```

2. **Run Test Scenarios:**
   - Follow the test scenarios above
   - Document any issues found

3. **Monitor:**
   ```bash
   # Watch Edge Function logs
   supabase functions logs portal-printers --tail
   supabase functions logs portal-creators --tail
   ```

---

## ✅ **Status**

**You're ready for beta testing!** 

All prerequisites are met:
- ✅ Database deployed
- ✅ Edge Functions deployed (including decline endpoint)
- ✅ Code changes accepted
- ✅ Environment configured

**Start testing and good luck! 🎉**

