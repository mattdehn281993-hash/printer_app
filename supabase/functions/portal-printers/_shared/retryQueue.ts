/**
 * Retry Queue Utility
 * Handles queuing and retrying failed status updates to the main app
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { updateMainAppStatus, isRetryableError, getRetryDelay, type StatusUpdateError, type OrderStatus } from './mainAppSync.ts'

export interface QueuedStatusUpdate {
  id: string
  job_id: string
  status: OrderStatus
  printer_id: string
  notes?: string
  attempt_count: number
  max_attempts: number
  next_retry_at: string
  error_message?: string
  error_code?: string
  is_retryable: boolean
}

/**
 * Queue a failed status update for retry
 */
export async function queueStatusUpdate(
  supabaseClient: any,
  jobId: string,
  status: OrderStatus,
  printerId: string,
  notes: string | undefined,
  error: StatusUpdateError,
  mainAppUrl: string
): Promise<void> {
  const isRetryable = isRetryableError(error)
  
  // Only queue if retryable
  if (!isRetryable) {
    console.log(`Status update for job ${jobId} is not retryable, skipping queue`)
    return
  }

  // Calculate next retry time (exponential backoff)
  const attemptCount = 1
  const delayMs = getRetryDelay(attemptCount)
  const nextRetryAt = new Date(Date.now() + delayMs).toISOString()

  // Check if update is already queued
  const { data: existing } = await supabaseClient
    .from('status_update_queue')
    .select('id, attempt_count')
    .eq('job_id', jobId)
    .eq('status', status)
    .is('completed_at', null)
    .maybeSingle()

  if (existing) {
    // Update existing queue entry
    const newAttemptCount = existing.attempt_count + 1
    const newDelayMs = getRetryDelay(newAttemptCount)
    const newNextRetryAt = new Date(Date.now() + newDelayMs).toISOString()

    await supabaseClient
      .from('status_update_queue')
      .update({
        attempt_count: newAttemptCount,
        next_retry_at: newNextRetryAt,
        last_attempt_at: new Date().toISOString(),
        error_message: error.message,
        error_code: error.code,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)

    console.log(`Updated queued status update for job ${jobId} (attempt ${newAttemptCount})`)
  } else {
    // Create new queue entry
    const { error: insertError } = await supabaseClient
      .from('status_update_queue')
      .insert({
        job_id: jobId,
        status,
        printer_id: printerId,
        notes: notes || null,
        main_app_url: mainAppUrl,
        attempt_count: attemptCount,
        max_attempts: 5,
        next_retry_at: nextRetryAt,
        last_attempt_at: new Date().toISOString(),
        error_message: error.message,
        error_code: error.code,
        is_retryable: true,
      })

    if (insertError) {
      console.error('Failed to queue status update:', insertError)
    } else {
      console.log(`Queued status update for job ${jobId} (will retry at ${nextRetryAt})`)
    }
  }
}

/**
 * Process queued status updates that are ready to retry
 */
export async function processRetryQueue(
  supabaseClient: any,
  maxItems: number = 10
): Promise<{ processed: number; succeeded: number; failed: number }> {
  const now = new Date().toISOString()

  // Get items ready to retry
  // Note: We'll filter max_attempts in the application logic
  const { data: queueItems, error: fetchError } = await supabaseClient
    .from('status_update_queue')
    .select('*')
    .is('completed_at', null)
    .eq('is_retryable', true)
    .lte('next_retry_at', now)
    .order('next_retry_at', { ascending: true })
    .limit(maxItems)

  if (fetchError) {
    console.error('Error fetching retry queue:', fetchError)
    return { processed: 0, succeeded: 0, failed: 0 }
  }

  if (!queueItems || queueItems.length === 0) {
    return { processed: 0, succeeded: 0, failed: 0 }
  }

  let succeeded = 0
  let failed = 0

  // Process each queued item
  for (const item of queueItems) {
    // Skip if max attempts reached
    if (item.attempt_count >= item.max_attempts) {
      await supabaseClient
        .from('status_update_queue')
        .update({
          is_retryable: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.id)
      continue
    }

    try {
      // Attempt to update status in main app
      await updateMainAppStatus(
        item.job_id,
        item.status as OrderStatus,
        item.printer_id,
        item.notes || undefined
      )

      // Mark as completed
      await supabaseClient
        .from('status_update_queue')
        .update({
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.id)

      succeeded++
      console.log(`Successfully retried status update for job ${item.job_id}`)
    } catch (error: any) {
      failed++
      const statusError = error as StatusUpdateError
      const isRetryable = isRetryableError(statusError)
      const attemptCount = item.attempt_count + 1

      if (attemptCount >= item.max_attempts || !isRetryable) {
        // Max attempts reached or not retryable - mark as failed permanently
        await supabaseClient
          .from('status_update_queue')
          .update({
            is_retryable: false,
            updated_at: new Date().toISOString(),
            error_message: statusError.message,
            error_code: statusError.code,
          })
          .eq('id', item.id)

        console.error(`Permanently failed status update for job ${item.job_id} after ${attemptCount} attempts`)
      } else {
        // Schedule next retry
        const delayMs = getRetryDelay(attemptCount)
        const nextRetryAt = new Date(Date.now() + delayMs).toISOString()

        await supabaseClient
          .from('status_update_queue')
          .update({
            attempt_count: attemptCount,
            next_retry_at: nextRetryAt,
            last_attempt_at: new Date().toISOString(),
            error_message: statusError.message,
            error_code: statusError.code,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.id)

        console.log(`Scheduled retry ${attemptCount} for job ${item.job_id} at ${nextRetryAt}`)
      }
    }
  }

  return { processed: queueItems.length, succeeded, failed }
}

/**
 * Get retry queue statistics
 */
export async function getRetryQueueStats(
  supabaseClient: any
): Promise<{
  pending: number
  failed: number
  next_retry_at: string | null
}> {
  const now = new Date().toISOString()

  const [pendingResult, failedResult, nextRetryResult] = await Promise.all([
    // Count pending retries
    supabaseClient
      .from('status_update_queue')
      .select('id', { count: 'exact', head: true })
      .is('completed_at', null)
      .eq('is_retryable', true),
    
    // Count permanently failed
    supabaseClient
      .from('status_update_queue')
      .select('id', { count: 'exact', head: true })
      .is('completed_at', null)
      .eq('is_retryable', false),
    
    // Get next retry time
    supabaseClient
      .from('status_update_queue')
      .select('next_retry_at')
      .is('completed_at', null)
      .eq('is_retryable', true)
      .gte('next_retry_at', now)
      .order('next_retry_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ])

  return {
    pending: pendingResult.count || 0,
    failed: failedResult.count || 0,
    next_retry_at: nextRetryResult.data?.next_retry_at || null,
  }
}

