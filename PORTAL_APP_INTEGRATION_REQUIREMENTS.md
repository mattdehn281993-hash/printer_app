# 🔄 Portal App Integration Requirements
## Complete Breakdown for Creators/Printing Portal ↔ Admin App Communication

**Generated:** November 14, 2025  
**Status:** V1 Beta Testing Preparation  
**Purpose:** Define all requirements for the Portal App to communicate smoothly with Admin App

---

## 📋 TABLE OF CONTENTS

1. [System Architecture Overview](#system-architecture-overview)
2. [Shared Database Tables](#shared-database-tables)
3. [API Endpoints Required](#api-endpoints-required)
4. [Authentication & Authorization](#authentication--authorization)
5. [Template Management System](#template-management-system)
6. [Order Processing Flow](#order-processing-flow)
7. [Real-Time Data Synchronization](#real-time-data-synchronization)
8. [Environment Variables](#environment-variables)
9. [Portal App Requirements Checklist](#portal-app-requirements-checklist)
10. [Testing & Deployment](#testing--deployment)

---

## 1. SYSTEM ARCHITECTURE OVERVIEW

### Current Setup

```
┌─────────────────────────────────────────────────────────────┐
│                    FOTOSTUDIO AI ECOSYSTEM                   │
└─────────────────────────────────────────────────────────────┘

┌──────────────────────────┐          ┌──────────────────────────┐
│   ADMIN APP (This App)   │          │  CREATORS/PRINTING       │
│                          │          │  PORTAL APP              │
├──────────────────────────┤          ├──────────────────────────┤
│ • Frontend: React + TS   │          │ • Frontend: Google App   │
│ • Backend: Express.js    │          │   Script / React         │
│ • Port: 4000             │          │ • Backend: Supabase      │
│ • Role: Admin Management │          │   Edge Functions         │
│ • Creates Orders         │          │ • Role: Portal for       │
│ • Manages Templates      │◄────────►│   Creators & Printers    │
│ • Manages Carousels      │   API    │ • Upload Templates       │
│ • User Management        │          │ • Accept Print Jobs      │
│ • Payment Processing     │          │ • Update Order Status    │
└──────────────────────────┘          └──────────────────────────┘
           │                                      │
           │                                      │
           └──────────────┬───────────────────────┘
                          │
                          ▼
            ┌─────────────────────────────┐
            │   SHARED SUPABASE DATABASE  │
            ├─────────────────────────────┤
            │ • PostgreSQL                │
            │ • Row Level Security (RLS)  │
            │ • Real-time Subscriptions   │
            │ • Authentication System     │
            └─────────────────────────────┘
```

### Key Principles

✅ **Single Source of Truth**: One Supabase database for both apps  
✅ **Shared Authentication**: Same Supabase Auth system  
✅ **Role-Based Access**: Users, Creators, Printers, Admins  
✅ **Real-Time Sync**: Database changes propagate instantly  

---

## 2. SHARED DATABASE TABLES

### 2.1 Tables the Portal App MUST Access

#### A. **`creators` Table** (Portal Creates & Manages)

**Purpose**: Store creator accounts and approval status

```sql
CREATE TABLE IF NOT EXISTS creators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  bio TEXT,
  website_url TEXT,
  approval_status VARCHAR(20) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  is_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Portal App Actions:**
- ✅ INSERT: Creator registration
- ✅ SELECT: View own profile
- ✅ UPDATE: Edit profile (admin approves)

**Admin App Actions:**
- ✅ SELECT: View all creators
- ✅ UPDATE: Approve/reject creators

---

#### B. **`printers` Table** (Portal Creates & Manages)

**Purpose**: Store printer accounts and service areas

```sql
CREATE TABLE IF NOT EXISTS printers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  business_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  cities_served TEXT[], -- Array of cities this printer serves
  approval_status VARCHAR(20) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  is_approved BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Portal App Actions:**
- ✅ INSERT: Printer registration
- ✅ SELECT: View own profile
- ✅ UPDATE: Edit profile, service areas

**Admin App Actions:**
- ✅ SELECT: View all printers
- ✅ UPDATE: Approve/reject printers

---

#### C. **`prompt_packs` Table** (Portal Creates, Admin App Reads)

**Purpose**: Store AI prompt pack collections

```sql
CREATE TABLE IF NOT EXISTS prompt_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(50),
  gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'unisex')),
  profession VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  creator_id UUID REFERENCES creators(id) ON DELETE SET NULL,
  created_by VARCHAR(20) DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Portal App Actions (Creators):**
- ✅ INSERT: Create prompt packs (needs approval)
- ✅ SELECT: View own packs
- ✅ UPDATE: Edit pack details
- ✅ DELETE: Delete packs

**Admin App Actions:**
- ✅ INSERT: Create admin packs
- ✅ SELECT: View all active packs
- ✅ UPDATE: Approve/deactivate packs

---

#### D. **`prompt_templates` Table** (Portal Creates, Admin App Reads)

**Purpose**: Store individual AI prompts within packs

```sql
CREATE TABLE IF NOT EXISTS prompt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt_pack_id UUID REFERENCES prompt_packs(id) ON DELETE CASCADE,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  base_prompt TEXT NOT NULL,
  props JSONB,
  category VARCHAR(50),
  gender VARCHAR(20),
  sample_image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  creator_id UUID REFERENCES creators(id) ON DELETE SET NULL,
  created_by VARCHAR(20) DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Portal App Actions (Creators):**
- ✅ INSERT: Upload templates with images
- ✅ SELECT: View own templates
- ✅ UPDATE: Edit templates
- ✅ DELETE: Delete templates

**Admin App Actions:**
- ✅ INSERT: Create admin templates
- ✅ SELECT: Display all active templates to users
- ✅ UPDATE: Approve/deactivate templates

---

#### E. **`marketing_ad_templates` Table** (BOTH Apps Need Access)

**Purpose**: Store marketing ad templates for influencers, product promos, etc.

```sql
-- CURRENT SCHEMA (Already Exists)
CREATE TABLE IF NOT EXISTS marketing_ad_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  business_type VARCHAR(50) NOT NULL CHECK (business_type IN ('influencers', 'fashion_models', 'perfume_ad', 'accessories')),
  ad_type VARCHAR(50) CHECK (ad_type IN ('ai_influencer', 'product_promo', 'unboxing_demo', 'poster_graphic', 'ugc_style', 'fashion_showcase')),
  category VARCHAR(100),
  base_prompt TEXT NOT NULL,
  sample_image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**⚠️ REQUIRED MIGRATION FOR PORTAL APP SUPPORT:**

```sql
-- Add these columns to support creators uploading templates
ALTER TABLE marketing_ad_templates 
ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES creators(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS created_by VARCHAR(20) DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator')),
ADD COLUMN IF NOT EXISTS model_image_url TEXT, -- Pre-generated AI model image
ADD COLUMN IF NOT EXISTS template_type VARCHAR(20) CHECK (template_type IN ('prompt', 'image_to_image', 'direct_video')),
ADD COLUMN IF NOT EXISTS generation_method VARCHAR(20) CHECK (generation_method IN ('prompt', 'image_to_image', 'direct_video')),
ADD COLUMN IF NOT EXISTS model_metadata JSONB, -- Gender, race, body_type, age_range
ADD COLUMN IF NOT EXISTS aspect_ratio VARCHAR(10) DEFAULT '1:1',
ADD COLUMN IF NOT EXISTS requires_product_images BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS max_product_images INTEGER DEFAULT 3;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_marketing_ad_templates_creator_id ON marketing_ad_templates(creator_id);
CREATE INDEX IF NOT EXISTS idx_marketing_ad_templates_created_by ON marketing_ad_templates(created_by);
CREATE INDEX IF NOT EXISTS idx_marketing_ad_templates_template_type ON marketing_ad_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_marketing_ad_templates_ad_type ON marketing_ad_templates(ad_type);
```

**Portal App Actions (Creators):**
- ✅ INSERT: Upload marketing ad templates (needs approval)
- ✅ SELECT: View own templates
- ✅ UPDATE: Edit templates
- ✅ DELETE: Delete templates
- ✅ **File Uploads**: Upload `sample_image` and `model_image` to Supabase Storage

**Admin App Actions:**
- ✅ INSERT: Create admin templates
- ✅ SELECT: View all active templates
- ✅ UPDATE: Approve/deactivate templates
- ✅ Display to users for generation

---

#### F. **`wall_art_templates` Table** (BOTH Apps Need Access)

**Purpose**: Store wall art templates for printing

```sql
CREATE TABLE IF NOT EXISTS wall_art_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES wall_art_categories(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  style_prompt TEXT NOT NULL,
  preview_image_url TEXT,
  price_points INTEGER DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  is_trending BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**⚠️ RECOMMENDED: Add creator support**

```sql
ALTER TABLE wall_art_templates 
ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES creators(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS created_by VARCHAR(20) DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator'));

CREATE INDEX IF NOT EXISTS idx_wall_art_templates_creator_id ON wall_art_templates(creator_id);
```

**Portal App Actions (Creators):**
- ✅ INSERT: Upload wall art templates (needs approval)
- ✅ SELECT: View own templates
- ✅ UPDATE: Edit templates
- ✅ DELETE: Delete templates

**Admin App Actions:**
- ✅ INSERT: Create admin templates
- ✅ SELECT: View all active templates
- ✅ UPDATE: Approve/deactivate templates

---

#### G. **`wall_art_orders` Table** (Admin Creates, Portal Updates)

**Purpose**: Store print job orders

```sql
CREATE TABLE IF NOT EXISTS wall_art_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id VARCHAR(100) UNIQUE NOT NULL, -- Format: "WA-{timestamp}-{random}"
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  artwork_id UUID REFERENCES wall_art_templates(id) ON DELETE SET NULL,
  order_type VARCHAR(20) CHECK (order_type IN ('wall_art', 'frame_photo')),
  credits_used INTEGER NOT NULL,
  original_image_url TEXT NOT NULL,
  upscaled_image_url TEXT NOT NULL,
  delivery_name VARCHAR(200) NOT NULL,
  delivery_phone VARCHAR(20) NOT NULL,
  delivery_address TEXT NOT NULL,
  delivery_city VARCHAR(100) NOT NULL,
  delivery_state VARCHAR(100),
  delivery_notes TEXT,
  frame_size VARCHAR(50),
  status VARCHAR(50) DEFAULT 'sent_to_printer' CHECK (status IN ('sent_to_printer', 'accepted', 'printed', 'shipped', 'delivered', 'cancelled')),
  accepted_by_printer_id UUID REFERENCES printers(id) ON DELETE SET NULL,
  acceptance_timestamp TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Admin App Actions:**
- ✅ INSERT: Create orders when users purchase
- ✅ SELECT: View orders for display to users
- ✅ UPDATE: Cancel orders

**Portal App Actions (Printers):**
- ✅ SELECT: Query orders with `status = 'sent_to_printer'` and `delivery_city` in their service area
- ✅ UPDATE: Accept orders (set `accepted_by_printer_id`, `acceptance_timestamp`, `status = 'accepted'`)
- ✅ UPDATE: Update status (`printed`, `shipped`, `delivered`)

---

#### H. **`gallery_carousels` Table** (Admin Manages, Portal Can Optionally Read)

**Purpose**: Store carousel images for gallery page sections

```sql
CREATE TABLE IF NOT EXISTS gallery_carousels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section VARCHAR(50) NOT NULL, -- 'marketing_ad', 'wall_art', 'frame_old_photo', 'portrait_gen'
  title VARCHAR(200) NOT NULL,
  media_url TEXT NOT NULL,
  media_type VARCHAR(20) NOT NULL DEFAULT 'image', -- 'image', 'gif', 'video'
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  target_route VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);
```

**Admin App Actions:**
- ✅ INSERT: Upload carousel items
- ✅ SELECT: Display carousels
- ✅ UPDATE: Edit/reorder carousels
- ✅ DELETE: Remove carousels

**Portal App Actions:**
- ⚠️ OPTIONAL: Creators could upload promotional carousels (needs approval)

---

### 2.2 Database Access Summary

| Table | Admin App | Portal App (Creators) | Portal App (Printers) |
|-------|-----------|----------------------|----------------------|
| `creators` | Approve ✅ | CRUD ✅ | - |
| `printers` | Approve ✅ | - | CRUD ✅ |
| `prompt_packs` | CRUD ✅ | CRUD ✅ | - |
| `prompt_templates` | CRUD ✅ | CRUD ✅ | - |
| `marketing_ad_templates` | CRUD ✅ | CRUD ✅ | - |
| `wall_art_templates` | CRUD ✅ | CRUD ✅ (optional) | - |
| `wall_art_orders` | Create ✅ | - | Read + Update Status ✅ |
| `gallery_carousels` | CRUD ✅ | Read (optional) | - |

---

## 3. API ENDPOINTS REQUIRED

### 3.1 Endpoints Portal App MUST Implement

#### A. **Supabase Edge Functions** (Recommended Architecture)

Portal App should use **Supabase Edge Functions** deployed at:
```
https://[project-ref].supabase.co/functions/v1/[function-name]
```

---

#### **Function 1: `portal-creators`** (Creator Management)

**Endpoints:**

```typescript
// 1. Register as Creator
POST /functions/v1/portal-creators/register
Body: {
  name: string,
  email: string,
  bio?: string,
  website_url?: string
}
Response: { success: true, creator: {...} }

// 2. Get Creator Profile
GET /functions/v1/portal-creators/profile
Headers: { Authorization: Bearer {token} }
Response: { creator: {...} }

// 3. Update Creator Profile
PUT /functions/v1/portal-creators/profile
Headers: { Authorization: Bearer {token} }
Body: { name?, bio?, website_url? }
Response: { success: true, creator: {...} }

// 4. List Creator's Prompt Packs
GET /functions/v1/portal-creators/packs
Headers: { Authorization: Bearer {token} }
Response: { packs: [...] }

// 5. Create Prompt Pack
POST /functions/v1/portal-creators/packs
Headers: { Authorization: Bearer {token} }
Body: {
  name: string,
  description?: string,
  category?: string,
  gender?: string,
  profession?: string
}
Response: { success: true, pack: {...} }

// 6. Create Prompt Template
POST /functions/v1/portal-creators/templates
Headers: { Authorization: Bearer {token}, Content-Type: multipart/form-data }
Body: FormData {
  prompt_pack_id: string,
  name: string,
  description?: string,
  base_prompt: string,
  props: string (JSON),
  category: string,
  gender: string,
  image: File
}
Response: { success: true, template: {...} }

// 7. List Creator's Marketing Ad Templates
GET /functions/v1/portal-creators/marketing-templates
Headers: { Authorization: Bearer {token} }
Response: { templates: [...] }

// 8. Create Marketing Ad Template
POST /functions/v1/portal-creators/marketing-templates
Headers: { Authorization: Bearer {token}, Content-Type: multipart/form-data }
Body: FormData {
  name: string,
  description?: string,
  ad_type: string,
  template_type: string,
  generation_method: string,
  base_prompt: string,
  category?: string,
  aspect_ratio?: string,
  requires_product_images: boolean,
  max_product_images: number,
  model_metadata?: string (JSON),
  sample_image: File,
  model_image?: File (if template_type = 'image_to_image')
}
Response: { success: true, template: {...} }

// 9. Update Marketing Ad Template
PUT /functions/v1/portal-creators/marketing-templates/:id
Headers: { Authorization: Bearer {token} }
Body: { name?, description?, base_prompt?, ... }
Response: { success: true, template: {...} }

// 10. Delete Marketing Ad Template
DELETE /functions/v1/portal-creators/marketing-templates/:id
Headers: { Authorization: Bearer {token} }
Response: { success: true }
```

---

#### **Function 2: `portal-printers`** (Printer Management)

**Endpoints:**

```typescript
// 1. Register as Printer
POST /functions/v1/portal-printers/register
Body: {
  business_name: string,
  email: string,
  phone: string,
  address?: string,
  city?: string,
  state?: string,
  cities_served: string[]
}
Response: { success: true, printer: {...} }

// 2. Get Printer Profile
GET /functions/v1/portal-printers/profile
Headers: { Authorization: Bearer {token} }
Response: { printer: {...} }

// 3. Update Printer Profile
PUT /functions/v1/portal-printers/profile
Headers: { Authorization: Bearer {token} }
Body: { business_name?, phone?, cities_served?, ... }
Response: { success: true, printer: {...} }

// 4. List Available Print Jobs
GET /functions/v1/portal-printers/jobs
Headers: { Authorization: Bearer {token} }
Query: { status?: 'sent_to_printer' | 'accepted', city?: string }
Response: { jobs: [...] }

// 5. Accept Print Job
POST /functions/v1/portal-printers/jobs/:jobId/accept
Headers: { Authorization: Bearer {token} }
Response: { success: true, job: {...} }

// 6. Update Job Status
PUT /functions/v1/portal-printers/jobs/:jobId/status
Headers: { Authorization: Bearer {token} }
Body: { status: 'printed' | 'shipped' | 'delivered', notes?: string }
Response: { success: true, job: {...} }

// 7. Get Printer Statistics
GET /functions/v1/portal-printers/stats
Headers: { Authorization: Bearer {token} }
Response: { 
  total_jobs: number,
  completed_jobs: number,
  pending_jobs: number,
  revenue: number
}
```

---

#### **Function 3: `portal-admin`** (Admin Approvals)

**Endpoints:**

```typescript
// 1. List Pending Creators
GET /functions/v1/portal-admin/creators
Headers: { Authorization: Bearer {admin-token} }
Query: { status?: 'pending' | 'approved' | 'rejected' }
Response: { creators: [...] }

// 2. Approve/Reject Creator
PUT /functions/v1/portal-admin/creators/:id/approval
Headers: { Authorization: Bearer {admin-token} }
Body: { approval_status: 'approved' | 'rejected', notes?: string }
Response: { success: true, creator: {...} }

// 3. List Pending Printers
GET /functions/v1/portal-admin/printers
Headers: { Authorization: Bearer {admin-token} }
Query: { status?: 'pending' | 'approved' | 'rejected' }
Response: { printers: [...] }

// 4. Approve/Reject Printer
PUT /functions/v1/portal-admin/printers/:id/approval
Headers: { Authorization: Bearer {admin-token} }
Body: { approval_status: 'approved' | 'rejected', notes?: string }
Response: { success: true, printer: {...} }

// 5. List Pending Templates (Prompt + Marketing)
GET /functions/v1/portal-admin/templates
Headers: { Authorization: Bearer {admin-token} }
Query: { type?: 'prompt' | 'marketing', status?: 'pending' | 'approved' }
Response: { templates: [...] }

// 6. Approve/Reject Template
PUT /functions/v1/portal-admin/templates/:id/approval
Headers: { Authorization: Bearer {admin-token} }
Body: { is_active: boolean, notes?: string }
Response: { success: true, template: {...} }
```

---

#### **Function 4: `portal-orders`** (Order Receipt from Admin App)

**Purpose**: Receive order notifications from Admin App

```typescript
POST /functions/v1/portal-orders
Headers: { 
  Authorization: Bearer {PRINTER_APP_API_KEY},
  Content-Type: application/json
}
Body: {
  jobId: string,
  upscaledImageUrl: string,
  originalImageUrl: string,
  deliveryDetails: {
    name: string,
    phone: string,
    address: string,
    city: string,
    state?: string,
    notes?: string
  },
  frameSize?: string,
  artworkName: string,
  creditsUsed: number,
  orderType: 'wall_art' | 'frame_photo',
  createdAt: string
}
Response: { 
  success: true, 
  message: "Order received successfully",
  orderId: string,
  jobId: string
}
```

**Implementation:**
```typescript
// supabase/functions/portal-orders/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { 
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  // Validate API key
  const authHeader = req.headers.get('Authorization')
  const expectedKey = Deno.env.get('PRINTER_APP_API_KEY')
  
  if (!authHeader || authHeader !== `Bearer ${expectedKey}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { 
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  const { jobId, upscaledImageUrl, originalImageUrl, deliveryDetails, frameSize, artworkName, creditsUsed, orderType, createdAt } = await req.json()

  // Create Supabase client
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  // Order is already saved by admin app, just acknowledge receipt
  const { data, error } = await supabase
    .from('wall_art_orders')
    .select('*')
    .eq('job_id', jobId)
    .single()

  if (error) {
    console.error('Error fetching order:', error)
    return new Response(JSON.stringify({ 
      success: false,
      error: error.message 
    }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  // Optionally trigger notification to printers here

  return new Response(JSON.stringify({ 
    success: true, 
    message: 'Order received successfully',
    orderId: data.id,
    jobId: data.job_id
  }), {
    headers: { 
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    status: 200
  })
})
```

---

### 3.2 Admin App Configuration

**In Admin App `.env`, set:**

```bash
# Portal App Integration
PRINTER_APP_API_URL=https://[your-project-ref].supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-secure-api-key-here
```

**Admin App calls this URL when creating orders** (already implemented in `backend/server.js` line ~2050):

```javascript
// Admin app backend (server.js)
try {
  await fetch(process.env.PRINTER_APP_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.PRINTER_APP_API_KEY}`
    },
    body: JSON.stringify({
      jobId: order.job_id,
      upscaledImageUrl: order.upscaled_image_url,
      originalImageUrl: order.original_image_url,
      deliveryDetails: {
        name: order.delivery_name,
        phone: order.delivery_phone,
        address: order.delivery_address,
        city: order.delivery_city,
        state: order.delivery_state,
        notes: order.delivery_notes
      },
      frameSize: order.frame_size,
      artworkName: order.artwork_name,
      creditsUsed: order.credits_used,
      orderType: order.order_type,
      createdAt: order.created_at
    })
  })
} catch (error) {
  console.error('Failed to send order to printer app:', error)
  // Order is still saved in database, printer app can fetch it later
}
```

---

## 4. AUTHENTICATION & AUTHORIZATION

### 4.1 Shared Authentication System

Both apps use **Supabase Auth** with the same authentication backend.

**User Roles** (stored in `profiles.role`):

```sql
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'creator', 'printer', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

| Role | Access | Apps |
|------|--------|------|
| `user` | Regular user - generate images, purchase prints | Admin App |
| `creator` | Upload templates (prompt packs, marketing ads) | Portal App |
| `printer` | Accept print jobs, update order status | Portal App |
| `admin` | Full access - approve creators/printers/templates | Both Apps |

---

### 4.2 Row Level Security (RLS) Policies

#### **Creators Table RLS:**

```sql
-- Creators can view and update their own profile
CREATE POLICY "Creators can manage own profile"
  ON creators FOR ALL
  USING (auth.uid() = user_id);

-- Admins can view all creators
CREATE POLICY "Admins can view all creators"
  ON creators FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Admins can update creator approval
CREATE POLICY "Admins can update creator approval"
  ON creators FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

#### **Printers Table RLS:**

```sql
-- Printers can manage own profile
CREATE POLICY "Printers can manage own profile"
  ON printers FOR ALL
  USING (auth.uid() = user_id);

-- Admins can manage all printers
CREATE POLICY "Admins can manage printers"
  ON printers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

#### **Prompt Packs/Templates RLS:**

```sql
-- Creators can manage own packs
CREATE POLICY "Creators can manage own packs"
  ON prompt_packs FOR ALL
  USING (
    auth.uid() IN (
      SELECT user_id FROM creators WHERE id = creator_id
    )
  );

-- Anyone can view active approved packs
CREATE POLICY "Anyone can view active packs"
  ON prompt_packs FOR SELECT
  USING (
    is_active = true 
    AND (
      created_by = 'admin' 
      OR creator_id IN (
        SELECT id FROM creators WHERE approval_status = 'approved'
      )
    )
  );

-- Admins can manage all packs
CREATE POLICY "Admins can manage all packs"
  ON prompt_packs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

#### **Marketing Ad Templates RLS:**

```sql
-- Same structure as prompt packs
CREATE POLICY "Creators can manage own marketing templates"
  ON marketing_ad_templates FOR ALL
  USING (
    auth.uid() IN (
      SELECT user_id FROM creators WHERE id = creator_id
    )
  );

CREATE POLICY "Anyone can view active marketing templates"
  ON marketing_ad_templates FOR SELECT
  USING (
    is_active = true 
    AND (
      created_by = 'admin' 
      OR creator_id IN (
        SELECT id FROM creators WHERE approval_status = 'approved'
      )
    )
  );

CREATE POLICY "Admins can manage all marketing templates"
  ON marketing_ad_templates FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

#### **Wall Art Orders RLS:**

```sql
-- Users can view own orders
CREATE POLICY "Users can view own orders"
  ON wall_art_orders FOR SELECT
  USING (user_id = auth.uid());

-- Printers can view orders in their service area
CREATE POLICY "Printers can view available jobs"
  ON wall_art_orders FOR SELECT
  USING (
    auth.uid() IN (
      SELECT user_id FROM printers 
      WHERE is_approved = true 
      AND is_active = true
      AND delivery_city = ANY(cities_served)
    )
  );

-- Printers can update orders they accept
CREATE POLICY "Printers can update accepted jobs"
  ON wall_art_orders FOR UPDATE
  USING (
    accepted_by_printer_id IN (
      SELECT id FROM printers WHERE user_id = auth.uid()
    )
  );

-- Service role (Admin App backend) can create orders
-- (Uses service_role key, bypasses RLS)
```

---

### 4.3 API Authentication

#### Portal App Edge Functions:

- Use Supabase JWT tokens from `req.headers.get('Authorization')`
- Validate user role before allowing actions
- Use service role key for admin operations

**Example:**

```typescript
// In Edge Function
const authHeader = req.headers.get('Authorization')
if (!authHeader) {
  return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
}

const token = authHeader.replace('Bearer ', '')
const supabaseClient = createClient(
  Deno.env.get('SUPABASE_URL'),
  Deno.env.get('SUPABASE_ANON_KEY'),
  { global: { headers: { Authorization: authHeader } } }
)

const { data: { user }, error } = await supabaseClient.auth.getUser(token)
if (error || !user) {
  return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401 })
}

// Check user role
const { data: profile } = await supabaseClient
  .from('profiles')
  .select('role')
  .eq('id', user.id)
  .single()

if (profile?.role !== 'creator' && profile?.role !== 'admin') {
  return new Response(JSON.stringify({ error: 'Forbidden' }), { status: 403 })
}

// Proceed with operation...
```

---

## 5. TEMPLATE MANAGEMENT SYSTEM

### 5.1 Template Upload Flow (Portal App)

#### **Step-by-Step: Creator Uploads Marketing Ad Template**

```
┌──────────────────────────────────────────────────────────┐
│ CREATOR UPLOADS MARKETING AD TEMPLATE                     │
└──────────────────────────────────────────────────────────┘

1. Creator logs into Portal App
   ↓
2. Navigates to "Marketing Templates" section
   ↓
3. Fills out form:
   - Template Name: "Fashion Model Summer Collection"
   - Description: "AI influencer showcasing summer fashion"
   - Ad Type: "fashion_showcase"
   - Template Type: "image_to_image"
   - Generation Method: "image_to_image"
   - Base Prompt: "A beautiful fashion model wearing {product_description}..."
   - Aspect Ratio: "9:16"
   - Requires Product Images: true
   - Max Product Images: 3
   - Model Metadata: { gender: "female", age_range: "25-35", race: "african" }
   ↓
4. Uploads Files:
   - Sample Image: sample_fashion_ad.jpg (what the ad will look like)
   - Model Image: ai_model_base.jpg (pre-generated AI model for image-to-image)
   ↓
5. Portal App validates form
   ↓
6. Portal App uploads images to Supabase Storage:
   - Bucket: "marketing-templates"
   - Path: "creators/{creator_id}/{timestamp}_sample.jpg"
   - Path: "creators/{creator_id}/{timestamp}_model.jpg"
   ↓
7. Portal App creates record in marketing_ad_templates:
   INSERT INTO marketing_ad_templates (
     name, description, ad_type, template_type, generation_method,
     base_prompt, sample_image_url, model_image_url, model_metadata,
     aspect_ratio, requires_product_images, max_product_images,
     creator_id, created_by, is_active
   ) VALUES (
     'Fashion Model Summer Collection',
     'AI influencer showcasing summer fashion',
     'fashion_showcase',
     'image_to_image',
     'image_to_image',
     'A beautiful fashion model wearing {product_description}...',
     'https://supabase.co/storage/.../sample.jpg',
     'https://supabase.co/storage/.../model.jpg',
     '{"gender":"female","age_range":"25-35","race":"african"}',
     '9:16',
     true,
     3,
     '<creator-uuid>',
     'creator',
     false  -- Not active until admin approves
   )
   ↓
8. Portal App shows success message: "Template submitted for approval"
   ↓
9. Admin App can now see template in "Templates Approval" section
   ↓
10. Admin reviews template:
    - Views sample image
    - Tests generation (optional)
    - Approves or rejects
   ↓
11. If approved, Admin sets is_active = true
   ↓
12. Admin App now displays template to users
   ↓
13. Users can generate ads using this template
```

---

### 5.2 Template Approval Workflow

#### **Admin App Approval UI** (Already Exists in AdminPage.tsx)

**Location**: `src/components/AdminPage.tsx` → "Templates" Tab

**Add Section**: "Creator Templates Pending Approval"

```typescript
// In AdminPage.tsx
const [pendingTemplates, setPendingTemplates] = useState([])

useEffect(() => {
  const fetchPendingTemplates = async () => {
    // Fetch marketing ad templates
    const { data: marketingTemplates } = await supabase
      .from('marketing_ad_templates')
      .select(`
        *,
        creator:creators(name, email)
      `)
      .eq('created_by', 'creator')
      .eq('is_active', false)
      .order('created_at', { ascending: false })

    // Fetch prompt packs
    const { data: promptPacks } = await supabase
      .from('prompt_packs')
      .select(`
        *,
        creator:creators(name, email),
        templates:prompt_templates(count)
      `)
      .eq('created_by', 'creator')
      .eq('is_active', false)
      .order('created_at', { ascending: false })

    setPendingTemplates([...marketingTemplates, ...promptPacks])
  }

  fetchPendingTemplates()
}, [])

const handleApproveTemplate = async (templateId, type) => {
  const table = type === 'marketing' ? 'marketing_ad_templates' : 'prompt_packs'
  
  const { error } = await supabase
    .from(table)
    .update({ is_active: true })
    .eq('id', templateId)

  if (!error) {
    alert('Template approved!')
    // Refresh list
  }
}

const handleRejectTemplate = async (templateId, type) => {
  // Optionally delete or just mark as rejected
  const table = type === 'marketing' ? 'marketing_ad_templates' : 'prompt_packs'
  
  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', templateId)

  if (!error) {
    alert('Template rejected!')
    // Refresh list
  }
}
```

---

### 5.3 File Storage Structure

**Supabase Storage Buckets:**

```
fotostudio-ai-images/
├── carousels/
│   ├── marketing_ad/
│   ├── wall_art/
│   ├── frame_old_photo/
│   └── portrait_gen/
├── marketing-templates/
│   ├── admin/
│   │   ├── {timestamp}_sample.jpg
│   │   └── {timestamp}_model.jpg
│   └── creators/
│       └── {creator_id}/
│           ├── {timestamp}_sample.jpg
│           └── {timestamp}_model.jpg
├── prompt-templates/
│   ├── admin/
│   └── creators/
│       └── {creator_id}/
└── wall-art-templates/
    ├── admin/
    └── creators/
        └── {creator_id}/
```

**Bucket Policies:**

```sql
-- Allow creators to upload to their own folders
CREATE POLICY "Creators can upload to own folder"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'fotostudio-ai-images'
    AND (storage.foldername(name))[1] = 'creators'
    AND (storage.foldername(name))[2] = (
      SELECT id::text FROM creators WHERE user_id = auth.uid()
    )
  );

-- Allow public read access to approved templates
CREATE POLICY "Public can view template images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'fotostudio-ai-images');

-- Allow admins full access
CREATE POLICY "Admins have full storage access"
  ON storage.objects FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

---

## 6. ORDER PROCESSING FLOW

### 6.1 Complete Order Lifecycle

```
┌─────────────────────────────────────────────────────────────────┐
│ COMPLETE ORDER FLOW: ADMIN APP ↔ PORTAL APP                     │
└─────────────────────────────────────────────────────────────────┘

ADMIN APP                          DATABASE                PORTAL APP (PRINTERS)
-----------                        ----------              ---------------------

1. User purchases wall art
   - Selects template
   - Enters delivery details
   - Confirms payment
   ↓
2. Backend debits credits
   ↓
3. Backend fetches artwork
   ↓
4. Backend upscales image
   (Crystal Upscaler)
   ↓
5. Backend uploads to Cloudinary
   ↓
6. Backend saves order to DB  →  INSERT INTO wall_art_orders
                                   - job_id: "WA-1732467890-ABC123"
                                   - status: "sent_to_printer"
                                   - delivery_city: "Lagos"
                                   - upscaled_image_url: "https://..."
   ↓
7. Backend sends notification   →  (Optional: Database trigger
   to Portal App via HTTP           or Realtime subscription)
   POST /portal-orders                           ↓
   ↓                                             8. Printer logs into Portal App
8. Backend returns success                       ↓
   to user                                       9. Portal App queries:
   ↓                                                SELECT * FROM wall_art_orders
9. User sees order in                                WHERE status = 'sent_to_printer'
   "My Orders" page                                  AND delivery_city IN printers.cities_served
                                                    ↓
                                                    10. Printer sees available jobs
                                                    ↓
                                                    11. Printer clicks "Accept Job"
                                                    ↓
                                                    12. Portal App updates DB:
                                                        UPDATE wall_art_orders SET
                              UPDATE ←                  status = 'accepted',
                            (database)                  accepted_by_printer_id = '<printer-uuid>',
                                ↓                       acceptance_timestamp = NOW()
10. User sees status update                          WHERE job_id = 'WA-1732467890-ABC123'
    "Accepted by Printer"                           ↓
    (via Realtime or polling)                       13. Printer prints order
                                                    ↓
                                                    14. Printer updates status: "printed"
                              UPDATE ←                  UPDATE wall_art_orders SET
                            (database)                  status = 'printed'
                                ↓                       WHERE job_id = '...'
11. User sees "Order Printed"                       ↓
                                                    15. Printer ships order
                                                    ↓
                                                    16. Printer updates status: "shipped"
                              UPDATE ←                  UPDATE wall_art_orders SET
                            (database)                  status = 'shipped'
                                ↓                       WHERE job_id = '...'
12. User sees "Order Shipped"                       ↓
                                                    17. Printer delivers order
                                                    ↓
                                                    18. Printer updates status: "delivered"
                              UPDATE ←                  UPDATE wall_art_orders SET
                            (database)                  status = 'delivered'
                                ↓                       WHERE job_id = '...'
13. User sees "Order Delivered"
    ✅ Complete!
```

---

### 6.2 Status Values & Meanings

| Status | Description | Set By | Displayed To User |
|--------|-------------|--------|-------------------|
| `sent_to_printer` | Order created, awaiting printer acceptance | Admin App | "Sent to Printer" |
| `accepted` | Printer accepted the job | Portal App (Printer) | "Accepted by [Printer Name]" |
| `printed` | Order has been printed | Portal App (Printer) | "Printed" |
| `shipped` | Order has been shipped | Portal App (Printer) | "Shipped" |
| `delivered` | Order delivered to customer | Portal App (Printer) | "Delivered ✅" |
| `cancelled` | Order cancelled | Admin App or Portal App | "Cancelled" |

---

### 6.3 Printer Job Matching Logic

**Portal App Algorithm:**

```typescript
// Portal App: Fetch available jobs for printer
const fetchAvailableJobs = async (printerId: string) => {
  // 1. Get printer's service cities
  const { data: printer } = await supabase
    .from('printers')
    .select('cities_served')
    .eq('id', printerId)
    .single()

  if (!printer) return []

  // 2. Query orders in printer's service area
  const { data: jobs } = await supabase
    .from('wall_art_orders')
    .select(`
      id,
      job_id,
      delivery_name,
      delivery_phone,
      delivery_address,
      delivery_city,
      delivery_state,
      delivery_notes,
      frame_size,
      upscaled_image_url,
      original_image_url,
      status,
      created_at,
      artwork:wall_art_templates(name, preview_image_url)
    `)
    .eq('status', 'sent_to_printer')
    .in('delivery_city', printer.cities_served)
    .order('created_at', { ascending: true })

  return jobs
}
```

---

### 6.4 Order Status Update API

**Portal App Edge Function:**

```typescript
// supabase/functions/portal-printers/index.ts

// Update job status endpoint
if (req.url.includes('/jobs/') && req.url.includes('/status') && req.method === 'PUT') {
  const jobId = req.url.split('/jobs/')[1].split('/status')[0]
  const { status, notes } = await req.json()

  // Validate status
  const validStatuses = ['accepted', 'printed', 'shipped', 'delivered', 'cancelled']
  if (!validStatuses.includes(status)) {
    return new Response(JSON.stringify({ error: 'Invalid status' }), { status: 400 })
  }

  // Get authenticated printer
  const { data: { user } } = await supabaseClient.auth.getUser()
  const { data: printer } = await supabaseClient
    .from('printers')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!printer) {
    return new Response(JSON.stringify({ error: 'Printer not found' }), { status: 404 })
  }

  // Build update object
  const updateData: any = {
    status: status,
    updated_at: new Date().toISOString()
  }

  // If accepting job, set printer info
  if (status === 'accepted') {
    updateData.accepted_by_printer_id = printer.id
    updateData.acceptance_timestamp = new Date().toISOString()
  }

  // Update order
  const { data: updatedOrder, error } = await supabaseClient
    .from('wall_art_orders')
    .update(updateData)
    .eq('job_id', jobId)
    .select()
    .single()

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  // Optionally notify user via email/SMS

  return new Response(JSON.stringify({ 
    success: true,
    job: updatedOrder
  }), {
    headers: { 'Content-Type': 'application/json' },
    status: 200
  })
}
```

---

## 7. REAL-TIME DATA SYNCHRONIZATION

### 7.1 Supabase Realtime Subscriptions (Recommended)

**Admin App - Subscribe to Order Status Changes:**

```typescript
// In WallArtDetail.tsx or component showing order status
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const WallArtOrderStatus = ({ jobId }) => {
  const [orderStatus, setOrderStatus] = useState('sent_to_printer')

  useEffect(() => {
    // Initial fetch
    const fetchOrder = async () => {
      const { data } = await supabase
        .from('wall_art_orders')
        .select('status, accepted_by_printer_id, printers(business_name)')
        .eq('job_id', jobId)
        .single()
      
      if (data) {
        setOrderStatus(data.status)
      }
    }
    fetchOrder()

    // Subscribe to real-time updates
    const channel = supabase
      .channel('order-status-updates')
      .on('postgres_changes', 
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'wall_art_orders',
          filter: `job_id=eq.${jobId}`
        },
        (payload) => {
          console.log('Order status updated:', payload.new.status)
          setOrderStatus(payload.new.status)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [jobId])

  return (
    <div>
      <p>Order Status: {orderStatus}</p>
    </div>
  )
}
```

---

### 7.2 Polling Fallback (If Realtime Fails)

```typescript
// Fallback: Poll database every 30 seconds
useEffect(() => {
  const pollInterval = setInterval(async () => {
    const { data } = await supabase
      .from('wall_art_orders')
      .select('status')
      .eq('job_id', jobId)
      .single()
    
    if (data && data.status !== orderStatus) {
      setOrderStatus(data.status)
    }
  }, 30000) // 30 seconds

  return () => clearInterval(pollInterval)
}, [jobId, orderStatus])
```

---

### 7.3 Database Triggers (Optional Enhancement)

**Trigger to notify Portal App when new orders are created:**

```sql
-- Create notification function
CREATE OR REPLACE FUNCTION notify_new_order()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM pg_notify(
    'new_order',
    json_build_object(
      'job_id', NEW.job_id,
      'delivery_city', NEW.delivery_city,
      'created_at', NEW.created_at
    )::text
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER new_order_trigger
  AFTER INSERT ON wall_art_orders
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_order();
```

**Portal App listens to notifications:**

```typescript
// In Portal App
const { data, error } = await supabase
  .from('wall_art_orders')
  .on('INSERT', (payload) => {
    console.log('New order received:', payload.new)
    // Refresh job list or show notification
  })
  .subscribe()
```

---

## 8. ENVIRONMENT VARIABLES

### 8.1 Admin App Environment Variables

**File:** `.env` (in root directory)

```bash
# ========================================
# ADMIN APP ENVIRONMENT VARIABLES
# ========================================

# Backend Server
PORT=4000
NODE_ENV=production

# Supabase (Shared Database)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
SUPABASE_ANON_KEY=your-anon-key-here

# Cloudinary (Image Storage)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# AI Services
REPLICATE_API_TOKEN=your-replicate-token

# Payment Gateway (Paystack)
PAYSTACK_SECRET_KEY=sk_live_YOUR_PAYSTACK_SECRET_KEY_HERE
PAYSTACK_PUBLIC_KEY=pk_live_xxx

# Portal App Integration
PRINTER_APP_API_URL=https://your-project-ref.supabase.co/functions/v1/portal-orders
PRINTER_APP_API_KEY=your-secure-api-key-here

# Optional: Email/SMS Notifications
SENDGRID_API_KEY=your-sendgrid-key
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
```

---

### 8.2 Portal App Environment Variables

**For Supabase Edge Functions:**

**File:** `supabase/.env` (or set in Supabase Dashboard → Edge Functions → Secrets)

```bash
# ========================================
# PORTAL APP ENVIRONMENT VARIABLES
# ========================================

# Supabase (Shared Database)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
SUPABASE_ANON_KEY=your-anon-key-here

# API Security
PRINTER_APP_API_KEY=your-secure-api-key-here  # Same as in Admin App

# Optional: Email/SMS Notifications
SENDGRID_API_KEY=your-sendgrid-key
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token

# Admin App Base URL (for callbacks)
ADMIN_APP_URL=https://your-admin-app-domain.com
```

**Set secrets in Supabase Dashboard:**

```bash
supabase secrets set PRINTER_APP_API_KEY=your-key-here
supabase secrets set SENDGRID_API_KEY=your-key-here
```

---

## 9. PORTAL APP REQUIREMENTS CHECKLIST

### 9.1 Backend (Edge Functions) - MUST HAVE

- [ ] **Edge Function: `portal-creators`**
  - [ ] Creator registration endpoint
  - [ ] Creator profile CRUD
  - [ ] Prompt pack CRUD endpoints
  - [ ] Prompt template upload (with image)
  - [ ] Marketing ad template CRUD endpoints
  - [ ] Marketing ad template upload (with sample + model images)
  - [ ] File upload to Supabase Storage
  - [ ] Authentication validation
  - [ ] Role-based access control

- [ ] **Edge Function: `portal-printers`**
  - [ ] Printer registration endpoint
  - [ ] Printer profile CRUD
  - [ ] List available print jobs (filtered by service area)
  - [ ] Accept print job endpoint
  - [ ] Update job status endpoint
  - [ ] Printer statistics endpoint
  - [ ] Authentication validation
  - [ ] Role-based access control

- [ ] **Edge Function: `portal-admin`**
  - [ ] List pending creators
  - [ ] Approve/reject creator endpoint
  - [ ] List pending printers
  - [ ] Approve/reject printer endpoint
  - [ ] List pending templates (prompt + marketing)
  - [ ] Approve/reject template endpoint
  - [ ] Admin authentication validation

- [ ] **Edge Function: `portal-orders`**
  - [ ] Receive order notification from Admin App
  - [ ] Validate API key
  - [ ] Acknowledge order receipt
  - [ ] (Optional) Trigger notifications to printers

---

### 9.2 Database Schema - MUST HAVE

- [ ] **Run Migration Scripts:**
  - [ ] `creators_table.sql` (create creators table)
  - [ ] `printers_table.sql` (create printers table)
  - [ ] `marketing_ad_templates_schema_update.sql` (add creator support)
  - [ ] `wall_art_templates_creator_support.sql` (add creator support - optional)
  - [ ] `gallery_carousels_schema.sql` (if not already run)

- [ ] **Verify RLS Policies:**
  - [ ] Creators can manage own content
  - [ ] Printers can view jobs in service area
  - [ ] Printers can update accepted jobs
  - [ ] Admins have full access
  - [ ] Public can view active approved content

- [ ] **Create Indexes:**
  - [ ] Index on `creators.user_id`
  - [ ] Index on `printers.user_id`
  - [ ] Index on `marketing_ad_templates.creator_id`
  - [ ] Index on `wall_art_orders.status`
  - [ ] Index on `wall_art_orders.delivery_city`

---

### 9.3 Frontend (Portal UI) - MUST HAVE

#### **Creator Portal:**

- [ ] **Authentication Pages:**
  - [ ] Creator registration form
  - [ ] Login page
  - [ ] Password reset

- [ ] **Creator Dashboard:**
  - [ ] Overview: Total templates, approval status
  - [ ] Navigation: Prompt Packs, Marketing Templates, Profile

- [ ] **Prompt Pack Management:**
  - [ ] List all prompt packs
  - [ ] Create new prompt pack form
  - [ ] Add templates to pack (with image upload)
  - [ ] Edit pack details
  - [ ] Delete pack
  - [ ] View approval status

- [ ] **Marketing Ad Template Management:**
  - [ ] List all marketing templates
  - [ ] Create new template form:
    - [ ] Text fields (name, description, prompt, etc.)
    - [ ] Dropdown selects (ad_type, template_type, generation_method)
    - [ ] Sample image upload
    - [ ] Model image upload (conditional)
    - [ ] Model metadata JSON input
  - [ ] Edit template
  - [ ] Delete template
  - [ ] View approval status

- [ ] **Profile Management:**
  - [ ] Edit creator bio, website
  - [ ] View approval status
  - [ ] Account settings

---

#### **Printer Portal:**

- [ ] **Authentication Pages:**
  - [ ] Printer registration form
  - [ ] Login page
  - [ ] Password reset

- [ ] **Printer Dashboard:**
  - [ ] Overview: Total jobs, completed, pending
  - [ ] Statistics: Revenue, ratings, etc.
  - [ ] Navigation: Available Jobs, My Jobs, Profile

- [ ] **Job Management:**
  - [ ] List available jobs (filtered by service area)
  - [ ] Job details view:
    - [ ] Customer info
    - [ ] Delivery address
    - [ ] Frame size
    - [ ] Upscaled image preview
    - [ ] Accept/Reject buttons
  - [ ] List accepted jobs
  - [ ] Update job status (printed, shipped, delivered)
  - [ ] View job history

- [ ] **Profile Management:**
  - [ ] Edit business info
  - [ ] Update service cities
  - [ ] Account settings
  - [ ] View approval status

---

#### **Admin Portal (in Portal App or Admin App):**

- [ ] **Creator Approval:**
  - [ ] List pending creators
  - [ ] View creator details
  - [ ] Approve/reject buttons
  - [ ] View approved/rejected history

- [ ] **Printer Approval:**
  - [ ] List pending printers
  - [ ] View printer details
  - [ ] Approve/reject buttons
  - [ ] View approved/rejected history

- [ ] **Template Approval:**
  - [ ] List pending prompt packs
  - [ ] List pending marketing ad templates
  - [ ] Preview images
  - [ ] Approve/reject buttons
  - [ ] View approved/rejected history

---

### 9.4 File Storage - MUST HAVE

- [ ] **Supabase Storage Setup:**
  - [ ] Create bucket: `fotostudio-ai-images` (if not exists)
  - [ ] Set bucket to public read access
  - [ ] Create folder structure:
    - [ ] `marketing-templates/creators/`
    - [ ] `prompt-templates/creators/`
    - [ ] `wall-art-templates/creators/`

- [ ] **Storage Policies:**
  - [ ] Creators can upload to own folders
  - [ ] Public can read all files
  - [ ] Admins have full access

- [ ] **File Upload Logic:**
  - [ ] Image validation (type, size)
  - [ ] Generate unique filenames
  - [ ] Upload to correct bucket/folder
  - [ ] Store public URL in database

---

### 9.5 Integration Testing - MUST HAVE

- [ ] **End-to-End Order Flow:**
  - [ ] Admin App creates order → Portal App receives notification
  - [ ] Printer sees order in Portal App
  - [ ] Printer accepts order → Status updates in Admin App
  - [ ] Printer updates status → Real-time update in Admin App
  - [ ] User sees status changes in Admin App

- [ ] **Template Upload Flow:**
  - [ ] Creator uploads template in Portal App
  - [ ] Template appears in Admin App approval queue
  - [ ] Admin approves template → Template becomes active
  - [ ] Users can use template in Admin App

- [ ] **Approval Flow:**
  - [ ] Creator/Printer registers → Shows as pending
  - [ ] Admin approves → Account becomes active
  - [ ] Creator/Printer can now perform actions

---

## 10. TESTING & DEPLOYMENT

### 10.1 Testing Checklist

#### **Database Testing:**

- [ ] Verify all tables exist
- [ ] Verify RLS policies work correctly
- [ ] Test foreign key constraints
- [ ] Test indexes (query performance)

#### **API Testing:**

- [ ] Test all Edge Function endpoints
- [ ] Test authentication validation
- [ ] Test role-based access control
- [ ] Test error handling
- [ ] Test file uploads
- [ ] Test CORS headers

#### **Integration Testing:**

- [ ] Test Admin App → Portal App order notification
- [ ] Test Portal App → Database status updates
- [ ] Test Database → Admin App real-time updates
- [ ] Test creator template upload → Admin approval → User access
- [ ] Test printer job acceptance → Status sync

#### **UI Testing:**

- [ ] Test all forms (validation, submission)
- [ ] Test file uploads (progress, errors)
- [ ] Test responsive design (mobile, tablet, desktop)
- [ ] Test navigation (routing, back buttons)
- [ ] Test loading states
- [ ] Test error states

---

### 10.2 Deployment Steps

#### **Portal App Deployment:**

1. **Deploy Edge Functions:**
   ```bash
   # In portal app directory
   supabase functions deploy portal-creators
   supabase functions deploy portal-printers
   supabase functions deploy portal-admin
   supabase functions deploy portal-orders
   ```

2. **Set Environment Secrets:**
   ```bash
   supabase secrets set PRINTER_APP_API_KEY=your-key
   supabase secrets set SENDGRID_API_KEY=your-key
   ```

3. **Deploy Frontend:**
   - If using Vercel/Netlify:
     ```bash
     vercel deploy
     ```
   - If using Google App Script:
     - Publish as web app
     - Set correct permissions

4. **Verify Edge Function URLs:**
   - Test endpoints with Postman/curl
   - Verify CORS headers
   - Test authentication

---

#### **Admin App Configuration:**

1. **Update Environment Variables:**
   ```bash
   # In Admin App .env
   PRINTER_APP_API_URL=https://[project-ref].supabase.co/functions/v1/portal-orders
   PRINTER_APP_API_KEY=your-secure-api-key
   ```

2. **Rebuild and Deploy:**
   ```bash
   npm run build
   # Deploy to Render/Vercel/etc.
   ```

3. **Test Integration:**
   - Make test purchase
   - Verify order appears in Portal App
   - Verify status updates sync

---

#### **Database Migration:**

1. **Run Migration Scripts:**
   ```sql
   -- In Supabase SQL Editor
   
   -- 1. Create tables if not exist
   \i creators_table.sql
   \i printers_table.sql
   
   -- 2. Add creator support to templates
   ALTER TABLE marketing_ad_templates 
   ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES creators(id) ON DELETE SET NULL,
   ADD COLUMN IF NOT EXISTS created_by VARCHAR(20) DEFAULT 'admin' CHECK (created_by IN ('admin', 'creator')),
   ADD COLUMN IF NOT EXISTS model_image_url TEXT,
   ADD COLUMN IF NOT EXISTS template_type VARCHAR(20) CHECK (template_type IN ('prompt', 'image_to_image', 'direct_video')),
   ADD COLUMN IF NOT EXISTS generation_method VARCHAR(20) CHECK (generation_method IN ('prompt', 'image_to_image', 'direct_video')),
   ADD COLUMN IF NOT EXISTS model_metadata JSONB,
   ADD COLUMN IF NOT EXISTS aspect_ratio VARCHAR(10) DEFAULT '1:1',
   ADD COLUMN IF NOT EXISTS requires_product_images BOOLEAN DEFAULT true,
   ADD COLUMN IF NOT EXISTS max_product_images INTEGER DEFAULT 3;
   
   -- 3. Create indexes
   CREATE INDEX IF NOT EXISTS idx_marketing_ad_templates_creator_id ON marketing_ad_templates(creator_id);
   CREATE INDEX IF NOT EXISTS idx_marketing_ad_templates_created_by ON marketing_ad_templates(created_by);
   ```

2. **Verify Migration:**
   ```sql
   -- Check table structure
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'marketing_ad_templates';
   
   -- Check RLS policies
   SELECT * FROM pg_policies WHERE tablename = 'creators';
   ```

---

### 10.3 Monitoring & Logging

#### **Admin App Logging:**

- [ ] Log order creation
- [ ] Log API calls to Portal App
- [ ] Log errors (database, API, generation)
- [ ] Log credit transactions

#### **Portal App Logging:**

- [ ] Log template uploads
- [ ] Log approval actions
- [ ] Log job acceptances
- [ ] Log status updates
- [ ] Log errors (authentication, database, file upload)

#### **Database Monitoring:**

- [ ] Monitor query performance
- [ ] Monitor storage usage
- [ ] Monitor RLS policy violations
- [ ] Set up alerts for errors

---

## 11. SUMMARY

### What the Portal App MUST Provide:

1. ✅ **Edge Functions** for:
   - Creator template management
   - Printer job management
   - Admin approvals
   - Order receipt notifications

2. ✅ **Database Access**:
   - Read/write to shared Supabase database
   - Respect RLS policies
   - Use service role key for admin operations

3. ✅ **Authentication**:
   - Supabase Auth integration
   - Role-based access control
   - JWT token validation

4. ✅ **File Storage**:
   - Upload images to Supabase Storage
   - Organize files in creator folders
   - Return public URLs

5. ✅ **Real-Time Sync**:
   - Update order statuses in database
   - Changes propagate to Admin App instantly
   - Use Supabase Realtime or polling

6. ✅ **UI/UX**:
   - Creator portal for template uploads
   - Printer portal for job management
   - Admin portal for approvals

---

### What the Admin App Already Has:

1. ✅ Order creation flow
2. ✅ Payment processing
3. ✅ Template display
4. ✅ User management
5. ✅ API endpoints for print jobs

---

### Integration Points:

```
┌──────────────────────────────────────────────────────────────┐
│ SHARED BETWEEN BOTH APPS                                      │
├──────────────────────────────────────────────────────────────┤
│ 1. Supabase Database (Single source of truth)                │
│ 2. Supabase Auth (Same user accounts)                        │
│ 3. Supabase Storage (Same file storage)                      │
│ 4. Templates (Admin creates, Creators upload, Users consume) │
│ 5. Orders (Admin creates, Printers process)                  │
└──────────────────────────────────────────────────────────────┘
```

---

## 12. NEXT STEPS

### Immediate Actions:

1. **Portal App Setup:**
   - [ ] Initialize Supabase Edge Functions project
   - [ ] Set up development environment
   - [ ] Configure authentication

2. **Database Migration:**
   - [ ] Run `creators_table.sql`
   - [ ] Run `marketing_ad_templates_schema_update.sql`
   - [ ] Verify RLS policies

3. **Implement Core Features:**
   - [ ] Creator registration + login
   - [ ] Template upload (marketing ads)
   - [ ] Printer registration + login
   - [ ] Job listing + acceptance
   - [ ] Admin approval system

4. **Integration Testing:**
   - [ ] Test order flow end-to-end
   - [ ] Test template approval flow
   - [ ] Test real-time status updates

5. **Beta Testing:**
   - [ ] Deploy Portal App
   - [ ] Update Admin App config
   - [ ] Invite beta testers
   - [ ] Collect feedback

---

**This document contains EVERYTHING the Portal App needs to implement for smooth communication with the Admin App. Follow the checklist, implement the endpoints, and test thoroughly before beta launch! 🚀**

---

**Last Updated:** November 14, 2025  
**Version:** 1.0 - V1 Beta Preparation  
**Status:** ✅ COMPREHENSIVE - READY FOR IMPLEMENTATION


