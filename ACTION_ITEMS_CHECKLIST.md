# ✅ Action Items Checklist
**Based on Codebase Review**  
**Date:** 2024-01-15

---

## 🔴 Priority 1: Critical (Block Production)

### 1.1 Add API Key Authentication to Order Reception Endpoint
- [ ] Update `supabase/functions/portal-orders/index.ts`
- [ ] Add API key validation in request handler
- [ ] Check `Authorization: Bearer {PRINTER_APP_API_KEY}` header
- [ ] Return 401 Unauthorized for invalid/missing keys
- [ ] Add `PRINTER_APP_API_KEY` to Supabase Edge Function secrets
- [ ] Test with valid/invalid API keys
- [ ] Update documentation

**Files to Modify:**
- `supabase/functions/portal-orders/index.ts`

**Estimated Time:** 2-4 hours

---

### 1.2 Fix Order Reception Endpoint to Create New Orders
- [ ] Update `supabase/functions/portal-orders/index.ts`
- [ ] Change from "update existing" to "create new order" logic
- [ ] Validate required fields: `jobId`, `upscaledImageUrl`, `deliveryDetails`
- [ ] Handle duplicate `jobId` (return 409 Conflict or 200 OK idempotent)
- [ ] Store order data in `wall_art_orders` table
- [ ] Set initial status to `pending_acceptance`
- [ ] Return correct response format matching requirements
- [ ] Test order creation
- [ ] Test duplicate handling

**Files to Modify:**
- `supabase/functions/portal-orders/index.ts`

**Estimated Time:** 1-2 days

---

### 1.3 Implement Status Update Utility for Main App
- [ ] Create `utils/mainAppSync.ts`
- [ ] Implement `updateMainAppStatus()` function
- [ ] Accept parameters: `jobId`, `status`, `printerId`, `notes`
- [ ] Make HTTP PUT request to `{MAIN_APP_URL}/api/print-job/:jobId/status`
- [ ] Include `MAIN_APP_API_KEY` in headers (if required)
- [ ] Handle errors gracefully (log, don't throw)
- [ ] Return success/failure status
- [ ] Add TypeScript types
- [ ] Write unit tests

**Files to Create:**
- `utils/mainAppSync.ts`

**Files to Modify:**
- `types.ts` (add status update types)

**Estimated Time:** 1 day

---

### 1.4 Integrate Status Updates After Accepting Jobs
- [ ] Update `supabase/functions/portal-printers/index.ts`
- [ ] Import status update utility
- [ ] Call `updateMainAppStatus()` after successfully accepting job
- [ ] Handle errors (log, continue even if main app update fails)
- [ ] Test status sync after accepting job
- [ ] Verify status updates in main app

**Files to Modify:**
- `supabase/functions/portal-printers/index.ts`
- `utils/mainAppSync.ts` (if needed)

**Estimated Time:** 4-6 hours

---

### 1.5 Configure Environment Variables
- [ ] Create `.env.example` file with all required variables
- [ ] Document all environment variables in README
- [ ] Add `PRINTER_APP_API_KEY` to Supabase Edge Function secrets
- [ ] Add `MAIN_APP_URL` to Supabase Edge Function secrets
- [ ] Add `MAIN_APP_API_KEY` to Supabase Edge Function secrets (if required)
- [ ] Update `supabase/functions/portal-orders/index.ts` to use env vars
- [ ] Update `utils/mainAppSync.ts` to use env vars
- [ ] Test environment variable loading
- [ ] Document production setup process

**Files to Create:**
- `.env.example`

**Files to Modify:**
- `supabase/functions/portal-orders/index.ts`
- `utils/mainAppSync.ts`
- `README.md`

**Estimated Time:** 2-3 hours

---

## 🟡 Priority 2: High (Required for Full Functionality)

### 2.1 Add Status Update Endpoints in portal-printers
- [ ] Update `supabase/functions/portal-printers/index.ts`
- [ ] Add `PUT /jobs/:jobId/status` endpoint
- [ ] Validate status values: `printed`, `shipped`, `delivered`
- [ ] Update status in database
- [ ] Call main app status update API
- [ ] Handle errors gracefully
- [ ] Return success response
- [ ] Test all status transitions
- [ ] Add authentication check

**Files to Modify:**
- `supabase/functions/portal-printers/index.ts`

**Estimated Time:** 1 day

---

### 2.2 Create Status Update UI for Printers
- [ ] Update `pages/PrinterDashboardPage.tsx`
- [ ] Add status update buttons for accepted jobs
- [ ] Create `components/StatusUpdateButton.tsx` component
- [ ] Show current status for each job
- [ ] Allow updating to next status (accepted → printed → shipped → delivered)
- [ ] Display success/error messages
- [ ] Refresh job list after status update
- [ ] Add loading states
- [ ] Test status updates

**Files to Create:**
- `components/StatusUpdateButton.tsx`

**Files to Modify:**
- `pages/PrinterDashboardPage.tsx`
- `services/api.ts` (add status update methods)

**Estimated Time:** 2-3 days

---

### 2.3 Implement Retry Mechanism for Failed Status Updates
- [ ] Create `utils/retryQueue.ts`
- [ ] Implement retry logic with exponential backoff
- [ ] Create queue table in database (or use in-memory queue)
- [ ] Store failed status updates
- [ ] Implement background job to retry failed updates
- [ ] Add max retry limit (e.g., 5 attempts)
- [ ] Log retry attempts
- [ ] Handle permanent failures
- [ ] Test retry mechanism

**Files to Create:**
- `utils/retryQueue.ts`
- `supabase/migrations/create_retry_queue_table.sql` (if using database)

**Files to Modify:**
- `utils/mainAppSync.ts` (integrate retry queue)

**Estimated Time:** 1-2 days

---

### 2.4 Add Order Details Page with Status Timeline
- [ ] Create `pages/OrderDetailsPage.tsx`
- [ ] Display order information (images, delivery details, etc.)
- [ ] Show status timeline/history
- [ ] Allow status updates from details page
- [ ] Add navigation from dashboard
- [ ] Display printer information (if accepted)
- [ ] Show timestamps for each status change
- [ ] Add back button to dashboard
- [ ] Test order details view

**Files to Create:**
- `pages/OrderDetailsPage.tsx`

**Files to Modify:**
- `App.tsx` (add route)
- `pages/PrinterDashboardPage.tsx` (add link to details)

**Estimated Time:** 2-3 days

---

## 🟢 Priority 3: Medium (Nice to Have)

### 3.1 Implement Fallback Order Fetching
- [ ] Create utility to fetch orders from main app
- [ ] Implement `GET {MAIN_APP_URL}/api/print-job/:jobId` call
- [ ] Add periodic check for missed orders (optional)
- [ ] Handle authentication with main app
- [ ] Store fetched orders in database
- [ ] Test fallback mechanism

**Files to Create:**
- `utils/orderFetch.ts`

**Estimated Time:** 1 day

---

### 3.2 Add Enhanced Error Logging
- [ ] Set up logging service (e.g., Sentry, LogRocket)
- [ ] Add error logging to all API calls
- [ ] Log status update attempts (success/failure)
- [ ] Add request/response logging
- [ ] Create error dashboard
- [ ] Set up alerts for critical errors

**Estimated Time:** 1-2 days

---

### 3.3 Add Database Indexes
- [ ] Create index on `wall_art_orders.job_id`
- [ ] Create index on `wall_art_orders.status`
- [ ] Create index on `wall_art_orders.delivery_city`
- [ ] Create index on `wall_art_orders.accepted_by_printer_id`
- [ ] Test query performance
- [ ] Document indexes

**Files to Create:**
- `supabase/migrations/add_indexes.sql`

**Estimated Time:** 2-3 hours

---

## 📋 Testing Checklist

### Unit Tests
- [ ] Test API key authentication
- [ ] Test order creation
- [ ] Test duplicate jobId handling
- [ ] Test status update utility
- [ ] Test retry mechanism
- [ ] Test error handling

### Integration Tests
- [ ] Test order reception from main app
- [ ] Test status update to main app
- [ ] Test full order flow (receive → accept → update status)
- [ ] Test error scenarios (main app down, invalid data, etc.)
- [ ] Test retry mechanism

### End-to-End Tests
- [ ] Test complete order flow: Main app → Portal → Status update → Main app
- [ ] Test printer accepting job and updating status
- [ ] Test status sync between portal and main app
- [ ] Test error recovery scenarios

---

## 📚 Documentation Checklist

### API Documentation
- [ ] Document order reception endpoint
- [ ] Document status update endpoints
- [ ] Document API key authentication
- [ ] Document error responses
- [ ] Update `BACKEND_API_DOCUMENTATION.md`

### Setup Documentation
- [ ] Create environment variable setup guide
- [ ] Document Supabase Edge Function secrets setup
- [ ] Create main app integration guide
- [ ] Update `README.md` with setup instructions

### Troubleshooting Guide
- [ ] Document common issues
- [ ] Document error codes and meanings
- [ ] Create troubleshooting flowchart
- [ ] Add FAQ section

---

## 🎯 Quick Start Implementation Order

### Week 1: Critical Fixes
1. **Day 1-2:** API key authentication + Fix order reception endpoint
2. **Day 3-4:** Status update utility + Integration after accepting jobs
3. **Day 5:** Environment variables + Testing

### Week 2: Status Management
1. **Day 1-2:** Status update endpoints
2. **Day 3-4:** Status update UI
3. **Day 5:** Order details page

### Week 3: Polish & Testing
1. **Day 1-2:** Retry mechanism
2. **Day 3-4:** Testing (unit, integration, E2E)
3. **Day 5:** Documentation + Deployment

---

## 📊 Progress Tracking

**Priority 1:** 0/5 completed (0%)  
**Priority 2:** 0/4 completed (0%)  
**Priority 3:** 0/3 completed (0%)  
**Testing:** 0/3 categories completed (0%)  
**Documentation:** 0/3 categories completed (0%)

**Overall Progress:** 0/18 items completed (0%)

---

## 🔗 Related Documents

- `CODEBASE_REVIEW.md` - Detailed codebase analysis
- `PRINTER_APP_REQUIREMENTS.md` - Complete requirements
- `PROJECT_STATUS_SUMMARY.md` - Current project status
- `BACKEND_API_DOCUMENTATION.md` - API reference

---

**Last Updated:** 2024-01-15  
**Next Review:** Weekly progress check

