# 🚀 Pre-Deployment Action List
## Quick Checklist for Launch Readiness

**Status:** ⚠️ **4 Critical Issues** - Fix Before Launch

---

## 🔴 CRITICAL - Fix Before Launch (2-3 Days)

### **Day 1: Security Fixes**

#### **1. Fix Token Storage (2 hours)**
- [ ] Remove `localStorage.setItem('supabase_access_token')` from `utils/auth.ts`
- [ ] Use Supabase client's `getSession()` instead
- [ ] Update `App.tsx` to use Supabase session checks
- [ ] Test authentication flow
- [ ] Verify session persistence

**Files to Update:**
- `utils/auth.ts` - Remove localStorage token storage
- `services/supabase.ts` - Use Supabase sessions
- `App.tsx` - Update auth checks

---

#### **2. Fix CORS Configuration (1 hour)**
- [ ] Update `supabase/functions/_shared/cors.ts`
- [ ] Replace `'Access-Control-Allow-Origin': '*'` with specific origins
- [ ] Add production domains to allowed list
- [ ] Test CORS with production domain

**Files to Update:**
- `supabase/functions/_shared/cors.ts`
- `supabase/functions/portal-creators/_shared/cors.ts`
- `supabase/functions/portal-printers/_shared/cors.ts`
- `supabase/functions/portal-orders/index.ts`

**Code:**
```typescript
const allowedOrigins = [
  'https://portal.fotostudio-ai.com',
  'https://www.fotostudio-ai.com',
  // Add your production domains
];

const origin = req.headers.get('Origin');
const corsOrigin = allowedOrigins.includes(origin) 
  ? origin 
  : allowedOrigins[0];
```

---

#### **3. Sanitize Console.log Statements (2 hours)**
- [ ] Remove sensitive data from all `console.log()` statements
- [ ] Add environment check: `if (import.meta.env.DEV) { console.log(...) }`
- [ ] Remove or sanitize error logs
- [ ] Review all files with console statements

**Files to Review:**
- `pages/AuthCallbackPage.tsx` (24 console statements)
- `pages/PrinterDashboardPage.tsx` (2 console statements)
- `pages/CompleteProfilePage.tsx` (2 console statements)
- `services/api.ts` (check for console statements)

**Total: ~30+ console statements to review**

---

### **Day 2: Infrastructure Setup**

#### **4. Set Environment Variables (1 hour)**
- [ ] Generate `PRINTER_APP_API_KEY`:
  ```bash
  openssl rand -hex 32
  ```
- [ ] Set in Supabase Dashboard → Edge Functions → Secrets
- [ ] Set `MAIN_APP_URL` (your main app URL)
- [ ] Verify `VITE_SUPABASE_URL` in frontend
- [ ] Verify `VITE_SUPABASE_ANON_KEY` in frontend
- [ ] Create `.env.example` file for documentation

**Commands:**
```bash
# Generate API key
openssl rand -hex 32

# Set in Supabase (via CLI)
supabase secrets set PRINTER_APP_API_KEY=<generated-key>
supabase secrets set MAIN_APP_URL=https://your-main-app.com

# Or via Dashboard
# Supabase Dashboard → Project Settings → Edge Functions → Secrets
```

---

#### **5. Deploy Edge Functions (1 hour)**
- [ ] Deploy `portal-orders`
- [ ] Deploy `portal-creators`
- [ ] Deploy `portal-printers`
- [ ] Deploy `portal-admin`
- [ ] Deploy `shared-occasions` (if needed)
- [ ] Verify all functions are deployed
- [ ] Test each function endpoint

**Commands:**
```bash
supabase functions deploy portal-orders
supabase functions deploy portal-creators
supabase functions deploy portal-printers
supabase functions deploy portal-admin
supabase functions deploy shared-occasions

# Verify
supabase functions list
```

---

#### **6. Verify Database & Storage (2 hours)**
- [ ] Check all tables exist:
  - `creators`
  - `printers`
  - `wall_art_orders`
  - `prompt_packs`
  - `prompt_templates`
  - `marketing_ad_templates`
- [ ] Verify `marketing_ad_templates` has creator support columns
- [ ] Verify RLS is enabled on all tables
- [ ] Create storage buckets:
  - `template-images`
  - `marketing-templates`
- [ ] Set storage policies
- [ ] Test file uploads

**SQL to Run:**
```sql
-- Check table structures
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'marketing_ad_templates';

-- Verify RLS
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public' AND rowsecurity = true;
```

---

## 🟡 IMPORTANT - Fix This Week (2-3 Days)

### **Day 3-4: Security Hardening**

#### **7. Add Input Validation (3 hours)**
- [ ] Add file size limits (10MB max)
- [ ] Add MIME type validation
- [ ] Add input length limits
- [ ] Sanitize all user inputs
- [ ] Validate array inputs (cities_served)

**Files to Update:**
- `pages/CompleteProfilePage.tsx` - Add validation
- `pages/AddTemplatePage.tsx` - Add file validation
- `pages/AddMarketingTemplatePage.tsx` - Add file validation
- `services/api.ts` - Add validation before API calls

---

#### **8. Verify RLS Policies (2 hours)**
- [ ] Check RLS is enabled on all tables
- [ ] Review all RLS policies
- [ ] Test with different user roles
- [ ] Verify creators can only access own data
- [ ] Verify printers can only access own jobs
- [ ] Document RLS policy behavior

**SQL to Run:**
```sql
-- Check RLS status
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public';

-- Check policies
SELECT * FROM pg_policies WHERE schemaname = 'public';
```

---

#### **9. Add Rate Limiting (3 hours)**
- [ ] Research Supabase rate limiting options
- [ ] Implement rate limiting for authentication endpoints
- [ ] Add rate limiting for file uploads
- [ ] Add rate limiting for API key endpoint
- [ ] Test rate limiting

**Note:** Supabase may have built-in rate limiting. Check documentation.

---

#### **10. Sanitize Error Messages (1 hour)**
- [ ] Create error mapping utility
- [ ] Replace technical errors with user-friendly messages
- [ ] Remove database structure details from errors
- [ ] Test error handling

---

#### **11. Set Up Error Tracking (2 hours)**
- [ ] Sign up for Sentry (or similar)
- [ ] Install Sentry SDK
- [ ] Configure error reporting
- [ ] Test error tracking
- [ ] Set up alerts

**Recommended:**
- Sentry (free tier: 5k events/month)
- Or LogRocket (free tier available)

---

## 🟢 OPTIONAL - Nice to Have (1-2 Days)

### **Day 5-6: Optimization & Monitoring**

#### **12. Optimize Bundle Size (2 hours)**
- [ ] Update `vite.config.ts` for code splitting
- [ ] Test production build
- [ ] Measure bundle size
- [ ] Optimize if needed

#### **13. Add Health Check Endpoint (1 hour)**
- [ ] Create health check Edge Function or page
- [ ] Return system status
- [ ] Use for monitoring

#### **14. Performance Testing (2 hours)**
- [ ] Test on slow network
- [ ] Measure load times
- [ ] Test with many jobs/templates
- [ ] Optimize if needed

---

## ✅ FINAL CHECKLIST (Before Launch)

### **Security:**
- [ ] Token storage fixed (no localStorage)
- [ ] CORS configured (specific origins)
- [ ] Console.log sanitized
- [ ] Input validation added
- [ ] Error messages sanitized
- [ ] RLS policies verified

### **Infrastructure:**
- [ ] All environment variables set
- [ ] All Edge Functions deployed
- [ ] Database migrations run
- [ ] Storage buckets created
- [ ] Storage policies set

### **Testing:**
- [ ] Authentication tested
- [ ] Authorization tested
- [ ] File uploads tested
- [ ] Order flow tested
- [ ] Template creation tested
- [ ] Admin approval tested

### **Monitoring:**
- [ ] Error tracking set up
- [ ] Logging configured
- [ ] Health checks working

### **Documentation:**
- [ ] Deployment guide created
- [ ] Environment variables documented
- [ ] API documentation updated

---

## 📊 ESTIMATED TIME

| Phase | Time | Status |
|-------|------|--------|
| **Critical Fixes** | 2-3 days | ⚠️ Must Do |
| **Important Fixes** | 2-3 days | ⚠️ Should Do |
| **Optional** | 1-2 days | 🟢 Nice to Have |
| **Testing** | 1-2 days | ⚠️ Must Do |
| **Total** | **6-10 days** | |

---

## 🎯 MINIMUM VIABLE DEPLOYMENT

**To launch safely, you MUST:**

1. ✅ Fix token storage
2. ✅ Fix CORS
3. ✅ Sanitize console.log
4. ✅ Set environment variables
5. ✅ Deploy Edge Functions
6. ✅ Verify database

**Everything else can be done post-launch (but should be done soon).**

---

## 🚦 GO/NO-GO CRITERIA

### **🚫 DO NOT LAUNCH IF:**
- ❌ Token storage still uses localStorage
- ❌ CORS allows all origins (`*`)
- ❌ Environment variables not set
- ❌ Edge Functions not deployed
- ❌ Database migrations not run

### **✅ SAFE TO LAUNCH IF:**
- ✅ All 6 critical items fixed
- ✅ Basic monitoring in place
- ✅ Testing completed
- ✅ Documentation ready

---

**Priority:** Fix the 4 critical security issues first, then you're 95% ready! 🚀

