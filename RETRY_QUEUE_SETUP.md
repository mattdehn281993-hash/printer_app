# Retry Queue Setup Guide

This guide explains how to set up and use the retry queue system for failed status updates.

---

## 📋 Overview

The retry queue system automatically handles failed status updates to the main app. When a status update fails, it's automatically queued for retry with exponential backoff.

---

## 🗄️ Database Setup

### Step 1: Create the Retry Queue Table

Run the SQL migration script in your Supabase SQL Editor:

```sql
-- File: supabase/migrations/create_status_update_queue.sql
```

**Or run directly:**

1. Go to Supabase Dashboard → SQL Editor
2. Copy and paste the contents of `supabase/migrations/create_status_update_queue.sql`
3. Click "Run"

This will create:
- `status_update_queue` table
- Indexes for efficient querying
- Trigger for auto-updating timestamps

---

## 🔄 How It Works

### Automatic Queuing

When a status update to the main app fails:

1. **Error is caught** - The system catches the error
2. **Retryable check** - Checks if the error is retryable (5xx errors, network errors)
3. **Queue entry** - Creates a queue entry with:
   - Job ID and status
   - Printer ID
   - Error details
   - Next retry time (exponential backoff)

### Automatic Processing

The retry queue is automatically processed when:
- A job is accepted
- A job status is updated
- Manual trigger via endpoint

### Retry Logic

- **Exponential Backoff**: Delays increase with each attempt (1s, 2s, 4s, 8s, 16s, max 60s)
- **Jitter**: Random variation to prevent thundering herd
- **Max Attempts**: Default 5 attempts
- **Permanent Failure**: After max attempts or non-retryable errors

---

## 📊 Queue Statistics

### Get Queue Stats

```bash
# Via API (if endpoint is added)
GET /portal-printers/retry-queue/stats
```

### Check Queue Manually

```sql
-- Get pending retries
SELECT COUNT(*) as pending
FROM status_update_queue
WHERE completed_at IS NULL
AND is_retryable = true;

-- Get failed permanently
SELECT COUNT(*) as failed
FROM status_update_queue
WHERE completed_at IS NULL
AND is_retryable = false;

-- Get next retry time
SELECT MIN(next_retry_at) as next_retry
FROM status_update_queue
WHERE completed_at IS NULL
AND is_retryable = true;
```

---

## 🔧 Manual Processing

### Process Retry Queue Manually

You can manually trigger retry queue processing:

```bash
# Via API
POST /portal-printers/retry-queue/process
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "Retry queue processed",
  "processed": 5,
  "succeeded": 3,
  "failed": 2
}
```

---

## ⏰ Scheduled Processing (Optional)

For production, you can set up a cron job to process the retry queue periodically:

### Option 1: Supabase Cron Jobs (Recommended)

1. Go to Supabase Dashboard → Database → Cron Jobs
2. Create a new cron job:

```sql
-- Process retry queue every 5 minutes
SELECT cron.schedule(
  'process-retry-queue',
  '*/5 * * * *', -- Every 5 minutes
  $$
  SELECT net.http_post(
    url := 'https://your-project.supabase.co/functions/v1/portal-printers/retry-queue/process',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
    )
  ) AS request_id;
  $$
);
```

### Option 2: External Cron Service

Use a service like:
- **Cron-job.org** - Free cron service
- **EasyCron** - Reliable cron service
- **GitHub Actions** - If using GitHub

**Example cron job:**
```bash
# Process retry queue every 5 minutes
*/5 * * * * curl -X POST https://your-project.supabase.co/functions/v1/portal-printers/retry-queue/process \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
```

---

## 📈 Monitoring

### Check Queue Status

```sql
-- Get queue overview
SELECT 
  COUNT(*) FILTER (WHERE completed_at IS NULL AND is_retryable = true) as pending,
  COUNT(*) FILTER (WHERE completed_at IS NULL AND is_retryable = false) as failed,
  COUNT(*) FILTER (WHERE completed_at IS NOT NULL) as completed,
  MIN(next_retry_at) FILTER (WHERE completed_at IS NULL AND is_retryable = true) as next_retry
FROM status_update_queue;
```

### View Failed Updates

```sql
-- Get permanently failed updates
SELECT 
  job_id,
  status,
  attempt_count,
  error_message,
  error_code,
  created_at
FROM status_update_queue
WHERE completed_at IS NULL
AND is_retryable = false
ORDER BY created_at DESC;
```

### View Pending Retries

```sql
-- Get pending retries
SELECT 
  job_id,
  status,
  attempt_count,
  next_retry_at,
  error_message
FROM status_update_queue
WHERE completed_at IS NULL
AND is_retryable = true
ORDER BY next_retry_at ASC;
```

---

## 🛠️ Troubleshooting

### Queue Not Processing

**Issue:** Retry queue items are not being processed

**Solutions:**
1. Check if `status_update_queue` table exists
2. Verify table has data: `SELECT COUNT(*) FROM status_update_queue WHERE completed_at IS NULL`
3. Manually trigger processing: `POST /retry-queue/process`
4. Check logs for errors

### Too Many Failed Updates

**Issue:** Many updates are failing permanently

**Solutions:**
1. Check main app is accessible
2. Verify `MAIN_APP_URL` is correct
3. Check if `MAIN_APP_API_KEY` is required and set
4. Review error messages in queue

### Retry Queue Growing Large

**Issue:** Queue is growing faster than it's being processed

**Solutions:**
1. Increase processing frequency (more frequent cron jobs)
2. Increase `maxItems` in `processRetryQueue()` call
3. Check main app availability
4. Review error patterns

---

## 🔍 Testing

### Test Retry Queue

1. **Simulate failure**: Temporarily set wrong `MAIN_APP_URL`
2. **Accept a job**: Status update will fail and be queued
3. **Check queue**: Verify entry is created
4. **Fix URL**: Set correct `MAIN_APP_URL`
5. **Process queue**: Manually trigger or wait for auto-processing
6. **Verify**: Check queue entry is marked as completed

---

## 📝 Configuration

### Retry Settings

You can adjust retry behavior in `supabase/functions/_shared/retryQueue.ts`:

```typescript
// Max attempts per update
max_attempts: 5  // Default: 5

// Base delay (milliseconds)
baseDelayMs: 1000  // Default: 1000ms (1 second)

// Max delay (milliseconds)
maxDelayMs: 60000  // Default: 60000ms (60 seconds)

// Items to process per run
maxItems: 10  // Default: 10
```

---

## ✅ Checklist

Before going to production:

- [ ] `status_update_queue` table created
- [ ] Indexes created
- [ ] Retry queue processing tested
- [ ] Cron job set up (optional but recommended)
- [ ] Monitoring queries ready
- [ ] Error handling tested
- [ ] Max attempts configured
- [ ] Retry delays configured

---

## 📚 Related Files

- `supabase/migrations/create_status_update_queue.sql` - Database migration
- `supabase/functions/_shared/retryQueue.ts` - Retry queue logic
- `supabase/functions/_shared/mainAppSync.ts` - Status update utility
- `supabase/functions/portal-printers/index.ts` - Integration points

---

**Last Updated:** 2024-01-15

