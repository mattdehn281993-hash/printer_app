# 🔄 Migration to Supabase Edge Functions

## Current State

**Currently Using:** Separate Backend API (`VITE_API_BASE_URL`)
**Target:** Supabase Edge Functions

---

## What Needs to Change

### **1. API Base URL**

**Current:** `utils/apiClient.ts` uses `API_BASE_URL` from `.env`
```typescript
// Current: Points to backend API
const baseURL = 'https://fotostudio-ai.onrender.com' // or localhost:4000
```

**New:** Point to Supabase Edge Functions
```typescript
// New: Points to Edge Functions
const baseURL = `${SUPABASE_URL}/functions/v1`
```

### **2. API Endpoint Paths**

**Current Endpoints:**
- `/api/creators/me` → Backend
- `/api/creators/packs` → Backend
- `/api/printer/jobs` → Backend

**New Endpoints (Edge Functions):**
- `/portal-creators/me` → Edge Function
- `/portal-creators/packs` → Edge Function
- `/portal-printers/jobs` → Edge Function

### **3. Authentication Headers**

**Current:** Uses `Authorization: Bearer {token}`
**New:** Same (no change needed - Edge Functions accept same format)

---

## Migration Steps

### Step 1: Update API Client ✅
**File:** `utils/apiClient.ts`

Change base URL to Supabase Edge Functions:
```typescript
const baseURL = `${SUPABASE_URL}/functions/v1`
```

### Step 2: Update API Service ✅
**File:** `services/api.ts`

Update all endpoint paths:
- `/api/creators/*` → `/portal-creators/*`
- `/api/printer/*` → `/portal-printers/*`
- `/api/occasions` → `/shared-occasions/*` (or keep in creators function)

### Step 3: Deploy Edge Functions ✅
```bash
supabase functions deploy portal-creators
supabase functions deploy portal-printers
supabase functions deploy shared-occasions
```

### Step 4: Test ✅
- Test authentication
- Test CRUD operations
- Test file uploads

---

## Quick Migration Code

I can update the code for you right now. Would you like me to:

1. ✅ Update `utils/apiClient.ts` to use Edge Functions
2. ✅ Update `services/api.ts` with new endpoint paths
3. ✅ Create deployment instructions
4. ✅ Test the integration

**This will take ~5 minutes to implement!**

---

## Benefits of Edge Functions

- ✅ No separate backend server needed
- ✅ Everything in Supabase (one platform)
- ✅ Automatic scaling
- ✅ Built-in authentication
- ✅ Lower hosting costs
- ✅ Simpler deployment

---

## After Migration

**You'll need to:**
1. ✅ Deploy Edge Functions (one-time)
2. ✅ Create storage bucket (one-time)
3. ✅ Run database SQL scripts (one-time)
4. ✅ Test end-to-end

**Then the app will be fully functional!** 🎉

