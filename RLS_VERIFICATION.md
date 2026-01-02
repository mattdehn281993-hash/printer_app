# 🔒 Row Level Security (RLS) Verification Guide

**Status:** ⚠️ **CRITICAL SECURITY CHECK**

This guide helps you verify RLS policies are working correctly and protecting user data.

---

## 📋 Understanding RLS

Row Level Security (RLS) ensures users can only access data they're allowed to see:

- **Creators** can only see/edit their own packs and templates
- **Printers** can only see orders in their cities
- **Admins** can see everything
- **Unauthenticated users** cannot access protected data

---

## ✅ Test Scenarios

### **1. Test Creator Isolation**

**Goal:** Creators cannot access other creators' data.

```sql
-- Sign in as Creator A and try to read Creator B's packs
-- Expected: Should return only Creator A's packs

-- Test query (run as Creator A)
SELECT id, name, creator_id 
FROM prompt_packs 
WHERE creator_id = 'creator-b-id';
-- Expected: Empty result (even if pack exists)
```

**Manual Test:**
1. Sign in as Creator A
2. Create a pack
3. Note the pack ID
4. Sign out
5. Sign in as Creator B
6. Try to access Creator A's pack via URL
7. **Expected:** Should fail or show "Not found"

---

### **2. Test Printer City Filtering**

**Goal:** Printers only see orders in their cities.

```sql
-- Setup: Create printer in Lagos
-- Setup: Create orders in Lagos and Abuja

-- Test: Printer in Lagos queries orders
SELECT * FROM wall_art_orders;
-- Expected: Only orders where delivery_city IN ('Lagos', 'lagos')

-- Test: Printer in Abuja queries orders
SELECT * FROM wall_art_orders;
-- Expected: Only orders where delivery_city IN ('Abuja', 'abuja')
```

**Manual Test:**
1. Sign in as Printer A (cities: Lagos)
2. Go to Dashboard
3. **Expected:** Only see orders in Lagos
4. Sign in as Printer B (cities: Abuja)
5. Go to Dashboard
6. **Expected:** Only see orders in Abuja (different from Printer A)

---

### **3. Test Admin Access**

**Goal:** Admins can access all data.

```sql
-- Sign in as Admin
SELECT * FROM creators;
-- Expected: All creators returned

SELECT * FROM printers;
-- Expected: All printers returned

SELECT * FROM wall_art_orders;
-- Expected: All orders returned
```

**Manual Test:**
1. Sign in as Admin
2. Go to Admin page
3. **Expected:** See all pending creators
4. **Expected:** See all pending printers
5. **Expected:** See all orders

---

### **4. Test Unauthenticated Access**

**Goal:** Unauthenticated users cannot access protected data.

```sql
-- Run without authentication
SELECT * FROM creators;
-- Expected: Empty result (0 rows)

SELECT * FROM printers;
-- Expected: Empty result (0 rows)

SELECT * FROM wall_art_orders;
-- Expected: Empty result (0 rows)
```

**Manual Test:**
1. Sign out (or use incognito window)
2. Try to access `/creator/dashboard`
3. **Expected:** Redirected to login
4. Try to access `/printer/dashboard`
5. **Expected:** Redirected to login

---

### **5. Test Creator Write Permissions**

**Goal:** Creators can only create/update/delete their own data.

```sql
-- Sign in as Creator A
-- Try to create pack - should succeed
INSERT INTO prompt_packs (name, creator_id, ...) 
VALUES ('Test Pack', 'creator-a-id', ...);
-- Expected: Success

-- Try to update Creator B's pack - should fail
UPDATE prompt_packs 
SET name = 'Hacked' 
WHERE creator_id = 'creator-b-id';
-- Expected: 0 rows updated (RLS blocks)
```

**Manual Test:**
1. Sign in as Creator A
2. Create a pack - should succeed
3. Try to edit pack with different creator_id in URL
4. **Expected:** Should fail or redirect

---

### **6. Test Printer Order Acceptance**

**Goal:** Printers can only accept orders in their cities.

```sql
-- Sign in as Printer (cities: Lagos)
-- Try to accept order in Lagos - should succeed
UPDATE wall_art_orders 
SET status = 'accepted', printer_id = 'printer-id'
WHERE id = 'order-in-lagos-id' 
AND delivery_city = 'Lagos';
-- Expected: 1 row updated

-- Try to accept order in Abuja - should fail
UPDATE wall_art_orders 
SET status = 'accepted', printer_id = 'printer-id'
WHERE id = 'order-in-abuja-id' 
AND delivery_city = 'Abuja';
-- Expected: 0 rows updated (RLS blocks)
```

**Manual Test:**
1. Sign in as Printer (cities: Lagos)
2. Try to accept order in Abuja
3. **Expected:** Should fail with permission error

---

## 🔍 Verification Queries

### **Check All Policies:**

```sql
-- List all RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd AS operation,
    CASE 
        WHEN cmd = 'SELECT' THEN 'Read'
        WHEN cmd = 'INSERT' THEN 'Create'
        WHEN cmd = 'UPDATE' THEN 'Update'
        WHEN cmd = 'DELETE' THEN 'Delete'
        ELSE cmd::text
    END AS operation_type
FROM 
    pg_policies
WHERE 
    schemaname = 'public'
ORDER BY 
    tablename, cmd, policyname;
```

### **Check Policy Count:**

```sql
-- Count policies per table
SELECT 
    tablename,
    COUNT(*) as policy_count,
    STRING_AGG(cmd::text, ', ') as operations
FROM 
    pg_policies
WHERE 
    schemaname = 'public'
GROUP BY 
    tablename
ORDER BY 
    tablename;
```

**Expected minimum counts:**
- `creators`: 4 policies (SELECT, INSERT, UPDATE for own + admin SELECT/UPDATE)
- `printers`: 4-5 policies
- `wall_art_orders`: 4 policies (SELECT by city, UPDATE own, admin SELECT/UPDATE)
- `prompt_packs`: 5 policies (SELECT own/public, INSERT own, UPDATE own, DELETE own, admin)
- `prompt_templates`: 5 policies
- `marketing_ad_templates`: 5-6 policies

---

## 🚨 Common RLS Issues

### **Issue: "Policies too permissive"**

**Symptom:** Users can see all data

**Check:**
```sql
-- Check if policies have proper WHERE clauses
SELECT tablename, policyname, qual
FROM pg_policies
WHERE schemaname = 'public'
AND tablename = 'prompt_packs';
```

**Fix:** Ensure policies check `creator_id = auth.uid()` or similar

---

### **Issue: "Policies too restrictive"**

**Symptom:** Users cannot access their own data

**Check:**
```sql
-- Verify policy conditions
SELECT tablename, policyname, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
AND tablename = 'creators';
```

**Fix:** Ensure policies allow users to access their own rows

---

### **Issue: "No policies = no access"**

**Symptom:** After enabling RLS, all queries return empty

**Check:**
```sql
-- Check if RLS is enabled but no policies exist
SELECT 
    t.tablename,
    t.rowsecurity as rls_enabled,
    COUNT(p.policyname) as policy_count
FROM 
    pg_tables t
LEFT JOIN 
    pg_policies p ON t.tablename = p.tablename AND p.schemaname = 'public'
WHERE 
    t.schemaname = 'public'
    AND t.tablename IN ('creators', 'printers', 'wall_art_orders')
GROUP BY 
    t.tablename, t.rowsecurity;
```

**Fix:** Create policies for each table before enabling RLS, or temporarily disable RLS while creating policies

---

## ✅ Verification Checklist

- [ ] RLS is enabled on all tables
- [ ] Policies exist for all operations (SELECT, INSERT, UPDATE, DELETE)
- [ ] Creators can only access own data
- [ ] Printers can only see orders in their cities
- [ ] Admins can access all data
- [ ] Unauthenticated users cannot access protected data
- [ ] Users cannot update other users' data
- [ ] Test queries match expected behavior

---

## 🧪 Automated Test Script

Create a test file `test-rls.sql`:

```sql
-- Test RLS Policies
BEGIN;

-- 1. Test unauthenticated access (should return 0 rows)
SELECT COUNT(*) as unauthenticated_creators FROM creators;
SELECT COUNT(*) as unauthenticated_orders FROM wall_art_orders;

-- 2. Test authenticated access (replace with actual user_id)
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'test-creator-id';

SELECT COUNT(*) as authenticated_own_packs 
FROM prompt_packs 
WHERE creator_id = 'test-creator-id';

ROLLBACK;
```

---

## 🔗 Next Steps

1. ✅ Verify RLS is enabled
2. ✅ Verify policies are configured
3. ✅ Run test scenarios
4. ✅ Fix any issues found
5. ⏭️ [Final Security Review](./DEPLOYMENT_READINESS_REVIEW.md)

---

## 📚 Additional Resources

- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL RLS Documentation](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

