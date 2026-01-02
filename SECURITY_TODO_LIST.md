# 🔒 Security Priorities - Comprehensive TODO List

**Last Updated:** Current  
**Total Items:** 12  
**Critical (P0):** 5  
**Important (P1):** 6  
**Optional (P2):** 1

---

## 🔴 PRIORITY 0 - CRITICAL (Fix Before Launch)

### **1. Fix Token Storage - XSS Vulnerability** 🔴 **P0**

**Problem:** Tokens stored in `localStorage` are vulnerable to XSS attacks.

**Current Issue:**
- `utils/auth.ts` uses `localStorage.setItem('supabase_access_token')`
- `localStorage` is accessible to all JavaScript (XSS risk)
- Manual token management is unnecessary (Supabase handles this)

**Files to Update:**
- `utils/auth.ts` - Remove localStorage token storage
- `services/supabase.ts` - Use Supabase session management
- `App.tsx` - Update auth checks to use Supabase sessions
- `pages/AuthCallbackPage.tsx` - Remove token storage

**Tasks:**
- [ ] Remove `getAuthToken()` and `setAuthToken()` from `utils/auth.ts`
- [ ] Update all files to use `supabase.auth.getSession()` instead
- [ ] Remove `localStorage` token storage
- [ ] Test authentication flow
- [ ] Test session persistence
- [ ] Verify logout clears session properly

**Estimated Time:** 2-3 hours

---

### **2. Fix CORS Configuration** 🔴 **P0**

**Problem:** CORS allows all origins (`*`), enabling CSRF attacks.

**Current Issue:**
- `supabase/functions/_shared/cors.ts` uses `'Access-Control-Allow-Origin': '*'`
- All websites can make requests to your API
- No origin validation

**Files to Update:**
- `supabase/functions/_shared/cors.ts`
- `supabase/functions/portal-creators/_shared/cors.ts`
- `supabase/functions/portal-printers/_shared/cors.ts`
- `supabase/functions/portal-orders/index.ts`
- `supabase/functions/portal-admin/index.ts`

**Tasks:**
- [ ] Create allowed origins list (production domains)
- [ ] Update CORS headers to validate origin
- [ ] Add development origins (localhost) for dev
- [ ] Test CORS with production domain
- [ ] Test CORS with unauthorized origin (should fail)
- [ ] Document allowed origins

**Code Example:**
```typescript
const allowedOrigins = [
  'https://portal.fotostudio-ai.com',
  'https://www.fotostudio-ai.com',
  // Add your production domains
];

if (import.meta.env.DEV) {
  allowedOrigins.push('http://localhost:3000', 'http://localhost:5173');
}

const origin = req.headers.get('Origin');
const corsOrigin = allowedOrigins.includes(origin) 
  ? origin 
  : allowedOrigins[0];
```

**Estimated Time:** 1-2 hours

---

### **3. Sanitize Console.log Statements** 🔴 **P0**

**Problem:** Console.log exposes sensitive data (tokens, user IDs, order details).

**Files to Review (52+ console statements):**
- `pages/AuthCallbackPage.tsx` - 24 statements (exposes tokens!)
- `pages/PrinterDashboardPage.tsx` - 2 statements
- `pages/CompleteProfilePage.tsx` - 2 statements
- `pages/AuthPage.tsx` - 6 statements
- `pages/CreatePackPage.tsx` - 1 statement
- `services/api.ts` - Check for console statements
- All Edge Functions - Check for console statements

**Tasks:**
- [ ] Review all `console.log()` statements
- [ ] Remove sensitive data (tokens, user IDs, order details)
- [ ] Add environment checks: `if (import.meta.env.DEV) { console.log(...) }`
- [ ] Replace `console.log()` with structured logging (optional)
- [ ] Remove or sanitize `console.error()` statements
- [ ] Test that no sensitive data is logged in production

**Priority Files:**
1. `pages/AuthCallbackPage.tsx` - Line 52: `console.log('Current URL hash:', hash)` - ⚠️ EXPOSES TOKENS!
2. `pages/PrinterDashboardPage.tsx` - Lines 99, 112: Order data logs
3. `pages/AuthCallbackPage.tsx` - Lines 323-329: Error details expose DB structure

**Estimated Time:** 2-3 hours

---

### **4. Set Environment Variables** 🔴 **P0**

**Problem:** Edge Function secrets not configured, frontend env vars may be missing.

**Tasks:**
- [ ] Generate `PRINTER_APP_API_KEY`:
  ```bash
  openssl rand -hex 32
  ```
- [ ] Set in Supabase Dashboard → Edge Functions → Secrets
- [ ] Set `MAIN_APP_URL` (your main app URL)
- [ ] Create `.env.example` file documenting all required vars
- [ ] Verify `VITE_SUPABASE_URL` is set
- [ ] Verify `VITE_SUPABASE_ANON_KEY` is set
- [ ] Document where each variable is used

**Files to Create/Update:**
- `.env.example` - Document all environment variables
- `ENVIRONMENT_VARIABLES.md` - Already exists, verify it's complete

**Estimated Time:** 1 hour

---

### **5. Deploy Edge Functions** 🔴 **P0**

**Problem:** Edge Functions exist in code but may not be deployed.

**Tasks:**
- [ ] Deploy `portal-orders`:
  ```bash
  supabase functions deploy portal-orders
  ```
- [ ] Deploy `portal-creators`:
  ```bash
  supabase functions deploy portal-creators
  ```
- [ ] Deploy `portal-printers`:
  ```bash
  supabase functions deploy portal-printers
  ```
- [ ] Deploy `portal-admin`:
  ```bash
  supabase functions deploy portal-admin
  ```
- [ ] Deploy `shared-occasions` (if used):
  ```bash
  supabase functions deploy shared-occasions
  ```
- [ ] Verify deployment: `supabase functions list`
- [ ] Test each function endpoint
- [ ] Save function URLs for main app configuration

**Estimated Time:** 1 hour

---

## 🟡 PRIORITY 1 - IMPORTANT (Fix This Week)

### **6. Implement Timing-Safe API Key Comparison** 🟡 **P1**

**Problem:** Simple string comparison is vulnerable to timing attacks.

**Current Code:**
```typescript
// supabase/functions/portal-orders/index.ts
if (providedApiKey !== expectedApiKey) {
  return corsResponse({ error: 'Invalid API key' }, 401);
}
```

**Tasks:**
- [ ] Install or implement constant-time comparison
- [ ] Update `portal-orders/index.ts` to use timing-safe comparison
- [ ] Test API key authentication still works
- [ ] Document the security improvement

**Estimated Time:** 1 hour

---

### **7. Add Comprehensive Input Validation** 🟡 **P1**

**Problem:** Limited validation on file uploads and user inputs.

**Tasks:**
- [ ] **File Upload Validation:**
  - [ ] Add file size limit (10MB max per image)
  - [ ] Validate MIME types strictly (image/jpeg, image/png, etc.)
  - [ ] Check file extensions
  - [ ] Scan for malicious content (optional)

- [ ] **Text Input Validation:**
  - [ ] Add length limits to all text fields
  - [ ] Sanitize HTML in user inputs
  - [ ] Validate email formats
  - [ ] Validate phone number formats
  - [ ] Validate URLs

- [ ] **Array Input Validation:**
  - [ ] Limit `cities_served` array length (max 50 cities)
  - [ ] Validate city name length (max 100 chars)
  - [ ] Sanitize city names (remove special chars)

**Files to Update:**
- `pages/CompleteProfilePage.tsx` - Add validation
- `pages/AddTemplatePage.tsx` - Add file validation
- `pages/AddMarketingTemplatePage.tsx` - Add file validation
- `services/api.ts` - Add validation before API calls

**Estimated Time:** 3-4 hours

---

### **8. Add Rate Limiting** 🟡 **P1**

**Problem:** No rate limiting makes system vulnerable to brute force and DDoS.

**Tasks:**
- [ ] Research Supabase rate limiting options
- [ ] Implement rate limiting for authentication endpoints:
  - [ ] Login attempts: 5 per minute
  - [ ] Signup attempts: 3 per hour
- [ ] Add rate limiting for file uploads: 10 per minute
- [ ] Add rate limiting for order acceptance: 20 per minute
- [ ] Add rate limiting for API key endpoint: 100 per minute
- [ ] Test rate limiting works
- [ ] Document rate limits

**Estimated Time:** 3-4 hours (if Supabase supports it, otherwise longer)

---

### **9. Sanitize Error Messages** 🟡 **P1**

**Problem:** Error messages expose database structure and technical details.

**Tasks:**
- [ ] Create error mapping utility (`utils/errorMapper.ts`)
- [ ] Map technical errors to user-friendly messages:
  - [ ] `PGRST116` → "Resource not found"
  - [ ] `23505` → "This already exists"
  - [ ] `42501` → "Access denied"
- [ ] Remove database column names from errors
- [ ] Remove SQL error codes from user-facing errors
- [ ] Log technical details server-side only
- [ ] Test all error scenarios

**Files to Create:**
- `utils/errorMapper.ts` - Error mapping utility

**Files to Update:**
- `services/api.ts` - Use error mapper
- `pages/AuthCallbackPage.tsx` - Use error mapper
- All Edge Functions - Use error mapper

**Estimated Time:** 2-3 hours

---

### **10. Verify RLS Policies** 🟡 **P1**

**Problem:** RLS policies may not be fully configured or tested.

**Tasks:**
- [ ] Check RLS is enabled on all tables:
  ```sql
  SELECT tablename, rowsecurity FROM pg_tables 
  WHERE schemaname = 'public';
  ```
- [ ] Review all RLS policies:
  ```sql
  SELECT * FROM pg_policies WHERE schemaname = 'public';
  ```
- [ ] Test with different user roles:
  - [ ] Creator can only access own data
  - [ ] Printer can only access own jobs
  - [ ] Admin can access everything
  - [ ] Unauthenticated users cannot access protected data
- [ ] Document RLS policy behavior
- [ ] Fix any overly permissive policies
- [ ] Fix any overly restrictive policies

**Tables to Verify:**
- `creators`
- `printers`
- `wall_art_orders`
- `prompt_packs`
- `prompt_templates`
- `marketing_ad_templates`

**Estimated Time:** 2-3 hours

---

### **11. Verify Database & Storage** 🔴 **P0** (Infrastructure)

**Problem:** Database migrations may not be complete, storage buckets may be missing.

**Tasks:**
- [ ] **Verify Tables:**
  - [ ] `creators` table exists with correct schema
  - [ ] `printers` table exists with correct schema
  - [ ] `wall_art_orders` table exists
  - [ ] `prompt_packs` table exists
  - [ ] `prompt_templates` table exists
  - [ ] `marketing_ad_templates` table exists
  - [ ] `marketing_ad_templates` has creator support columns

- [ ] **Verify Storage Buckets:**
  - [ ] `template-images` bucket exists
  - [ ] `marketing-templates` bucket exists
  - [ ] Buckets are configured as public read (if needed)
  - [ ] Storage policies are set

- [ ] **Run Missing Migrations:**
  ```sql
  -- If marketing_ad_templates needs creator columns
  ALTER TABLE marketing_ad_templates 
  ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES creators(id),
  ADD COLUMN IF NOT EXISTS created_by VARCHAR(20) DEFAULT 'admin',
  -- ... other columns
  ```

**Estimated Time:** 2 hours

---

### **12. Set Up Error Tracking** 🟡 **P1**

**Problem:** No error tracking service for production monitoring.

**Tasks:**
- [ ] Sign up for error tracking service:
  - [ ] Sentry (recommended) - https://sentry.io
  - [ ] Or LogRocket - https://logrocket.com
  - [ ] Or Rollbar
- [ ] Install SDK:
  ```bash
  npm install @sentry/react
  ```
- [ ] Initialize in `main.tsx` or `App.tsx`
- [ ] Configure error reporting
- [ ] Test error tracking
- [ ] Set up alerts for critical errors
- [ ] Document error tracking setup

**Files to Create/Update:**
- `utils/errorTracking.ts` - Error tracking utility
- `main.tsx` or `App.tsx` - Initialize Sentry

**Estimated Time:** 2 hours

---

## 📊 PROGRESS TRACKING

### **Critical (P0) - Must Fix:**
- [ ] ✅ Task 1: Fix Token Storage
- [ ] ✅ Task 2: Fix CORS
- [ ] ✅ Task 3: Sanitize Console.log
- [ ] ✅ Task 4: Set Environment Variables
- [ ] ✅ Task 5: Deploy Edge Functions
- [ ] ✅ Task 11: Verify Database & Storage

### **Important (P1) - Should Fix:**
- [ ] ✅ Task 6: Timing-Safe API Key Comparison
- [ ] ✅ Task 7: Input Validation
- [ ] ✅ Task 8: Rate Limiting
- [ ] ✅ Task 9: Error Messages
- [ ] ✅ Task 10: RLS Verification
- [ ] ✅ Task 12: Error Tracking

---

## 🎯 QUICK START - Fix Order

**Start with these 3 items (highest impact):**

1. **Task 3: Sanitize Console.log** (2 hours)
   - Quick win, prevents data leaks
   - Start with `AuthCallbackPage.tsx` (exposes tokens!)

2. **Task 2: Fix CORS** (1 hour)
   - Critical security fix
   - Straightforward to implement

3. **Task 1: Fix Token Storage** (2 hours)
   - Most critical security fix
   - Requires more testing

**After these 3, move to infrastructure (Tasks 4, 5, 11).**

---

## 🚀 LET'S START FIXING!

I'll begin with the most critical security issues. Which would you like me to start with?

1. **Fix console.log (exposes tokens!)** - Quick fix
2. **Fix CORS** - Quick fix  
3. **Fix token storage** - Most important, but requires more work
4. **Fix all 3 in order** - I'll do them systematically

What's your preference?

