# 🚀 Portal App Integration - Quick Summary

## What You Need to Know

You have **TWO APPS** that need to work together:

1. **Admin App** (this app) - Main FotoStudio AI app
2. **Portal App** (other app) - Creators & Printers management

Both apps share the **SAME DATABASE** (Supabase).

---

## 🎯 Core Concept

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│  ADMIN APP   │ ←─────→ │   DATABASE   │ ←─────→ │  PORTAL APP  │
│              │         │   (Shared)   │         │              │
│ • Users      │         │              │         │ • Creators   │
│ • Templates  │         │ Supabase DB  │         │ • Printers   │
│ • Orders     │         │              │         │ • Templates  │
└──────────────┘         └──────────────┘         └──────────────┘
```

---

## 📋 What Portal App MUST Do

### 1. **Database Tables to Share**

| Table | Portal Creates | Admin Reads | Portal Updates | Admin Updates |
|-------|---------------|-------------|----------------|---------------|
| `creators` | ✅ Registration | ✅ List | ✅ Profile | ✅ Approve |
| `printers` | ✅ Registration | ✅ List | ✅ Profile | ✅ Approve |
| `prompt_packs` | ✅ Upload | ✅ Display | ✅ Edit | ✅ Approve |
| `prompt_templates` | ✅ Upload | ✅ Display | ✅ Edit | ✅ Approve |
| `marketing_ad_templates` | ✅ Upload | ✅ Display | ✅ Edit | ✅ Approve |
| `wall_art_orders` | ❌ | ✅ Create | ✅ Update Status | ✅ View |

---

### 2. **Required API Endpoints** (Edge Functions)

#### A. Creator Endpoints
```
POST   /functions/v1/portal-creators/register
GET    /functions/v1/portal-creators/profile
POST   /functions/v1/portal-creators/packs
POST   /functions/v1/portal-creators/templates (with image upload)
POST   /functions/v1/portal-creators/marketing-templates (with images)
PUT    /functions/v1/portal-creators/marketing-templates/:id
DELETE /functions/v1/portal-creators/marketing-templates/:id
```

#### B. Printer Endpoints
```
POST   /functions/v1/portal-printers/register
GET    /functions/v1/portal-printers/profile
GET    /functions/v1/portal-printers/jobs (list available jobs)
POST   /functions/v1/portal-printers/jobs/:jobId/accept
PUT    /functions/v1/portal-printers/jobs/:jobId/status
```

#### C. Admin Approval Endpoints
```
GET    /functions/v1/portal-admin/creators
PUT    /functions/v1/portal-admin/creators/:id/approval
GET    /functions/v1/portal-admin/printers
PUT    /functions/v1/portal-admin/printers/:id/approval
GET    /functions/v1/portal-admin/templates
PUT    /functions/v1/portal-admin/templates/:id/approval
```

#### D. Order Receipt Endpoint (CRITICAL)
```
POST   /functions/v1/portal-orders
```
**Purpose:** Admin app sends order notifications here when users purchase prints.

---

### 3. **Database Migration Required**

Run these SQL scripts in Supabase:

```sql
-- 1. Create creators and printers tables
\i creators_table.sql
\i printers_table.sql

-- 2. Add creator support to marketing templates
\i marketing_ad_templates_schema_update.sql

-- 3. (Optional) Add creator support to wall art templates
\i wall_art_templates_creator_support.sql
```

**Key Changes:**
- Add `creator_id` column to `marketing_ad_templates`
- Add `created_by` column (admin or creator)
- Add `model_image_url` for image-to-image generation
- Add RLS policies for creators

---

### 4. **File Storage Structure**

Portal app must upload files to Supabase Storage:

```
fotostudio-ai-images/
├── marketing-templates/
│   └── creators/
│       └── {creator_id}/
│           ├── {timestamp}_sample.jpg
│           └── {timestamp}_model.jpg
├── prompt-templates/
│   └── creators/
│       └── {creator_id}/
└── wall-art-templates/
    └── creators/
        └── {creator_id}/
```

---

### 5. **Order Flow**

```
ADMIN APP                        PORTAL APP (PRINTERS)
---------                        ---------------------

1. User purchases print
   ↓
2. Admin creates order in DB
   - status: 'sent_to_printer'
   - job_id: 'WA-xxx'
   ↓
3. Admin sends notification →   4. Portal receives notification
   POST /portal-orders              ↓
                                 5. Printer sees order in dashboard
                                    ↓
                                 6. Printer accepts order
                                    UPDATE order SET status = 'accepted'
                                    ↓
                                 7. Database updated ←────────┐
                                                              │
8. User sees "Accepted" ←────────────────────────────────────┘
   (via real-time sync)
   
   
                                 9. Printer updates: 'printed'
                                    ↓
10. User sees "Printed" ←──────  10. Database updated
    
    
                                 11. Printer updates: 'shipped'
                                    ↓
12. User sees "Shipped" ←──────  12. Database updated
    
    
                                 13. Printer updates: 'delivered'
                                    ↓
14. User sees "Delivered ✅" ←── 14. Database updated
```

**Key:** Portal updates order status in database → Admin app reads status in real-time.

---

### 6. **Authentication**

Both apps use **Supabase Auth** (same system).

**User Roles:**
- `user` → Regular users (Admin app)
- `creator` → Template creators (Portal app)
- `printer` → Print service providers (Portal app)
- `admin` → Full access (both apps)

Store in `profiles.role` table.

---

## 🔧 Configuration

### Admin App `.env`

```bash
# Portal App Integration
PRINTER_APP_API_URL=https://[project-ref].supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-secure-api-key-here
```

### Portal App `.env` (Supabase Secrets)

```bash
SUPABASE_URL=https://[project-ref].supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
PRINTER_APP_API_KEY=your-secure-api-key-here  # Same as Admin App
```

---

## ✅ Minimum Viable Portal (V1 Beta)

### Must Have:

1. **Creator Features:**
   - ✅ Registration & login
   - ✅ Upload marketing ad templates (with images)
   - ✅ View approval status

2. **Printer Features:**
   - ✅ Registration & login
   - ✅ View available jobs (filtered by service area)
   - ✅ Accept jobs
   - ✅ Update job status (printed, shipped, delivered)

3. **Admin Features:**
   - ✅ Approve/reject creators
   - ✅ Approve/reject printers
   - ✅ Approve/reject templates

4. **Integration:**
   - ✅ Edge function to receive orders from Admin app
   - ✅ Database shared between both apps
   - ✅ Real-time status sync

---

## 🚦 Implementation Priority

### Phase 1 (CRITICAL - Before Beta):
1. Database migration (add creator support)
2. Create `portal-orders` edge function (order receipt)
3. Create `portal-printers` edge function (job management)
4. Printer dashboard UI
5. Test order flow end-to-end

### Phase 2 (HIGH - For Beta):
1. Create `portal-creators` edge function
2. Creator dashboard UI (marketing templates)
3. Admin approval UI (in Portal or Admin app)
4. File upload to Supabase Storage

### Phase 3 (MEDIUM - Post Beta):
1. Real-time notifications
2. Statistics & analytics
3. Email/SMS notifications
4. Revenue tracking

---

## 📝 Testing Checklist

- [ ] Admin creates order → Portal receives notification
- [ ] Printer sees order in dashboard
- [ ] Printer accepts order → Status updates in Admin app
- [ ] Printer updates status → Real-time sync to Admin app
- [ ] Creator uploads template → Shows in Admin approval queue
- [ ] Admin approves template → Template becomes active
- [ ] Users see template in Admin app

---

## 📞 Key Takeaway

**The Portal App is essentially a CRUD interface for the same database the Admin App uses.**

- Portal **CREATES** (templates, accept jobs)
- Portal **READS** (jobs, profile)
- Portal **UPDATES** (order status, profile)
- Portal **DELETES** (templates)

Admin App does the opposite for orders (creates orders, reads status).

**They communicate through the shared database, not direct API calls** (except for the order notification endpoint).

---

## 🔗 Full Details

See `PORTAL_APP_INTEGRATION_REQUIREMENTS.md` for:
- Complete API specs
- Detailed database schemas
- Step-by-step implementation guide
- Code examples
- RLS policies
- Testing procedures

---

**Last Updated:** November 14, 2025  
**Status:** ✅ Ready for Portal App Development


