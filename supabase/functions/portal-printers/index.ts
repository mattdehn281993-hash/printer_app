/// <reference path="./_shared/deno.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

// Import shared modules from local _shared directory
import { corsHeaders, corsResponse } from './_shared/cors.ts'
import { updateMainAppStatus, isRetryableError, type StatusUpdateError } from './_shared/mainAppSync.ts'
import { queueStatusUpdate, processRetryQueue } from './_shared/retryQueue.ts'

Deno.serve(async (req) => {
  // Handle CORS preflight - MUST be first, before any other processing
  if (req.method === 'OPTIONS') {
    const origin = req.headers.get('Origin') || '*'
    console.log('OPTIONS preflight request received from origin:', origin)
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Max-Age': '86400',
      },
    })
  }

  // Add CORS headers to all responses
  const origin = req.headers.get('Origin') || '*'
  const addCorsHeaders = (response: Response): Response => {
    const newHeaders = new Headers(response.headers)
    newHeaders.set('Access-Control-Allow-Origin', origin)
    newHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    newHeaders.set('Access-Control-Allow-Headers', 'authorization, x-client-info, apikey, content-type')
    newHeaders.set('Access-Control-Allow-Credentials', 'true')
    newHeaders.set('Access-Control-Max-Age', '86400')
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders,
    })
  }

  try {
    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    const url = new URL(req.url)
    const path = url.pathname.replace('/portal-printers', '')
    const method = req.method

    // ============================================
    // GET /jobs - Get available print jobs
    // ============================================
    if (path === '/jobs' && method === 'GET') {
      // Check if printer is authenticated
      const authHeader = req.headers.get('Authorization')
      let printer = null
      let citiesServed: string[] = []

      if (authHeader) {
        const { data: { user } } = await supabaseClient.auth.getUser()
        if (user) {
          const { data: printerData } = await supabaseClient
            .from('printers')
            .select('cities_served')
            .eq('user_id', user.id)
            .single()

          if (printerData) {
            printer = printerData
            citiesServed = printerData.cities_served || []
          }
        }
      }

      // Get printer ID if authenticated (for filtering declined jobs)
      let printerId: string | null = null
      if (printer && authHeader) {
        const { data: { user } } = await supabaseClient.auth.getUser()
        if (user) {
          const { data: printerData } = await supabaseClient
            .from('printers')
            .select('id')
            .eq('user_id', user.id)
            .single()
          if (printerData) {
            printerId = printerData.id
          }
        }
      }

      // Build query
      let query = supabaseClient
        .from('wall_art_orders')
        .select('*')
        .eq('status', 'pending_acceptance')
        .order('created_at', { ascending: false })

      // Filter by cities if printer is authenticated
      if (printer && citiesServed.length > 0) {
        query = query.in('delivery_city', citiesServed)
      }

      const { data: jobs, error } = await query

      // Filter out jobs declined by this printer
      let filteredJobs = jobs || []
      if (printerId && jobs) {
        filteredJobs = jobs.filter((job: any) => {
          const declinedIds: string[] = Array.isArray(job.declined_by_printer_ids) 
            ? job.declined_by_printer_ids 
            : []
          return !declinedIds.includes(printerId!)
        })
      }

      if (error) throw error

      // Format response - handle missing columns gracefully
      const formattedJobs = filteredJobs.map((job: any) => ({
        id: job.id,
        job_id: job.job_id,
        artwork_name: job.artwork_name || job.delivery_name || 'Artwork', // Fallback if artwork_name doesn't exist
        frame_size: job.frame_size || null,
        price_naira: job.price_naira || job.credits_used * 700 || 0, // Calculate from credits if price_naira doesn't exist
        preview_image_url: job.preview_image_url || job.original_image_url || job.upscaled_image_url, // Use original_image_url as fallback
        upscaled_image_url: job.upscaled_image_url,
        delivery_city: job.delivery_city,
        delivery_address: job.delivery_address,
        delivery_state: job.delivery_state || null,
        created_at: job.created_at,
        can_accept: job.status === 'pending_acceptance' && !job.accepted_by_printer_id,
        status: job.status || 'pending_acceptance',
        printed_at: job.printed_at || null,
        shipped_at: job.shipped_at || null,
        delivered_at: job.delivered_at || null,
      }))

      return new Response(
        JSON.stringify({ 
          jobs: formattedJobs,
          total: formattedJobs.length,
          filtered: !!printer
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // GET /jobs/my-jobs - Get jobs accepted by logged-in printer
    // ============================================
    if (path === '/jobs/my-jobs' && method === 'GET') {
      // Verify printer authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Printer authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get printer
      const { data: printer } = await supabaseClient
        .from('printers')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!printer) {
        return new Response(
          JSON.stringify({ error: 'Printer profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get jobs accepted by this printer
      const { data: jobs, error } = await supabaseClient
        .from('wall_art_orders')
        .select('*')
        .eq('accepted_by_printer_id', printer.id)
        .in('status', ['accepted', 'printed', 'shipped', 'delivered'])
        .order('created_at', { ascending: false })

      if (error) throw error

      // Format response
      const formattedJobs = (jobs || []).map((job: any) => ({
        id: job.id,
        job_id: job.job_id,
        artwork_name: job.artwork_name || job.delivery_name || 'Artwork',
        frame_size: job.frame_size || null,
        price_naira: job.price_naira || job.credits_used * 700 || 0,
        preview_image_url: job.preview_image_url || job.original_image_url || job.upscaled_image_url,
        upscaled_image_url: job.upscaled_image_url,
        delivery_city: job.delivery_city,
        delivery_address: job.delivery_address,
        delivery_state: job.delivery_state || null,
        created_at: job.created_at,
        can_accept: false,
        status: job.status || 'accepted',
        printed_at: job.printed_at || null,
        shipped_at: job.shipped_at || null,
        delivered_at: job.delivered_at || null,
      }))

      return new Response(
        JSON.stringify({
          jobs: formattedJobs,
          total: formattedJobs.length,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // POST /jobs/:jobId/accept - Accept a print job
    // ============================================
    if (path.startsWith('/jobs/') && path.endsWith('/accept') && method === 'POST') {
      const jobId = path.split('/jobs/')[1].replace('/accept', '')

      // Verify printer authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Printer authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get printer
      const { data: printer } = await supabaseClient
        .from('printers')
        .select('id, is_active, is_approved')
        .eq('user_id', user.id)
        .single()

      if (!printer) {
        return new Response(
          JSON.stringify({ error: 'Printer profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (!printer.is_active || !printer.is_approved) {
        return new Response(
          JSON.stringify({ error: 'Printer account is not active' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Handle race condition with transaction
      // Use SELECT FOR UPDATE to lock the row
      const { data: job, error: jobError } = await supabaseClient
        .rpc('accept_print_job', {
          p_job_id: jobId,
          p_printer_id: printer.id
        })

      if (jobError) {
        if (jobError.message.includes('already accepted') || jobError.message.includes('not found')) {
          return new Response(
            JSON.stringify({ 
              error: 'Job already accepted',
              details: 'This job has been accepted by another printer'
            }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }
        throw jobError
      }

      if (!job || !job.success) {
        return new Response(
          JSON.stringify({ 
            error: 'Job already accepted',
            details: 'This job has been accepted by another printer'
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // ============================================
      // Sync status to main app (non-blocking)
      // ============================================
      let mainAppSyncSuccess = false
      let mainAppSyncError: string | null = null

      try {
        await updateMainAppStatus(
          job.job_id,
          'accepted',
          printer.id,
          `Job accepted by printer: ${printer.id}`
        )
        mainAppSyncSuccess = true
        console.log(`Status synced to main app for job: ${job.job_id}`)
      } catch (error: any) {
        // Log error but don't fail the job acceptance
        mainAppSyncError = error.message || 'Unknown error'
        const errorCode = (error as StatusUpdateError).code || 'UNKNOWN'
        const retryable = isRetryableError(error as StatusUpdateError)

        console.error(`Failed to sync status to main app for job ${job.job_id}:`, {
          error: error.message,
          code: errorCode,
          retryable,
        })

        // Queue for retry if retryable
        if (retryable) {
          const mainAppUrl = Deno.env.get('MAIN_APP_URL') || ''
          await queueStatusUpdate(
            supabaseClient,
            job.job_id,
            'accepted',
            printer.id,
            `Job accepted by printer: ${printer.id}`,
            error as StatusUpdateError,
            mainAppUrl
          )
        }
      }

      // Process retry queue in background (non-blocking)
      processRetryQueue(supabaseClient, 5).catch(err => {
        console.error('Error processing retry queue:', err)
      })

      // Return success response (even if main app sync failed)
      // Job acceptance is successful regardless of main app sync status
      return new Response(
        JSON.stringify({ 
          success: true,
          message: 'Job accepted successfully',
          job: {
            id: job.id,
            job_id: job.job_id,
            status: 'accepted',
            accepted_by_printer_id: printer.id,
            acceptance_timestamp: new Date().toISOString(),
          },
          // Include sync status for debugging (optional)
          ...(mainAppSyncError && {
            warning: 'Status sync to main app failed',
            syncError: mainAppSyncError,
          }),
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // POST /jobs/:jobId/decline - Decline a print job
    // ============================================
    if (path.startsWith('/jobs/') && path.endsWith('/decline') && method === 'POST') {
      const jobId = path.split('/jobs/')[1].replace('/decline', '')

      // Verify printer authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Printer authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get printer
      const { data: printer } = await supabaseClient
        .from('printers')
        .select('id, is_active, is_approved')
        .eq('user_id', user.id)
        .single()

      if (!printer) {
        return new Response(
          JSON.stringify({ error: 'Printer profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (!printer.is_active || !printer.is_approved) {
        return new Response(
          JSON.stringify({ error: 'Printer account is not active' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get the job
      const { data: job, error: jobError } = await supabaseClient
        .from('wall_art_orders')
        .select('id, job_id, status, declined_by_printer_ids')
        .eq('job_id', jobId)
        .single()

      if (jobError || !job) {
        return new Response(
          JSON.stringify({ error: 'Job not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check if job is already accepted
      if (job.status !== 'pending_acceptance') {
        return new Response(
          JSON.stringify({ 
            error: 'Job already processed',
            details: 'This job has already been accepted or processed'
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get current declined_by_printer_ids array (handle null/undefined)
      const declinedIds: string[] = Array.isArray(job.declined_by_printer_ids) 
        ? job.declined_by_printer_ids 
        : []

      // Check if printer already declined this job
      if (declinedIds.includes(printer.id)) {
        return new Response(
          JSON.stringify({ 
            success: true,
            message: 'Job already declined by you',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Add printer ID to declined list
      const updatedDeclinedIds = [...declinedIds, printer.id]

      // Update job with declined printer ID
      const { data: updatedJob, error: updateError } = await supabaseClient
        .from('wall_art_orders')
        .update({
          declined_by_printer_ids: updatedDeclinedIds,
          updated_at: new Date().toISOString(),
        })
        .eq('job_id', jobId)
        .select()
        .single()

      if (updateError) {
        console.error('Error declining job:', updateError)
        return new Response(
          JSON.stringify({
            error: 'Failed to decline job',
            details: updateError.message
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Return success response
      return new Response(
        JSON.stringify({ 
          success: true,
          message: 'Job declined successfully',
          job: {
            id: updatedJob.id,
            job_id: updatedJob.job_id,
            declined_by_printer_ids: updatedDeclinedIds,
          },
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // PUT /jobs/:jobId/status - Update order status
    // ============================================
    if (path.startsWith('/jobs/') && path.endsWith('/status') && method === 'PUT') {
      const jobId = path.split('/jobs/')[1].replace('/status', '')

      // Verify printer authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Printer authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get printer
      const { data: printer } = await supabaseClient
        .from('printers')
        .select('id, is_active, is_approved')
        .eq('user_id', user.id)
        .single()

      if (!printer) {
        return new Response(
          JSON.stringify({ error: 'Printer profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (!printer.is_active || !printer.is_approved) {
        return new Response(
          JSON.stringify({ error: 'Printer account is not active' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Parse request body
      let body
      try {
        body = await req.json()
      } catch (error) {
        return new Response(
          JSON.stringify({ error: 'Invalid JSON in request body' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const { status: newStatus, notes } = body

      // Validate status
      const validStatuses = ['printed', 'shipped', 'delivered', 'cancelled']
      if (!newStatus || !validStatuses.includes(newStatus)) {
        return new Response(
          JSON.stringify({
            error: 'Invalid status',
            details: `Status must be one of: ${validStatuses.join(', ')}`
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Find the job
      const { data: job, error: jobError } = await supabaseClient
        .from('wall_art_orders')
        .select('*')
        .eq('job_id', jobId)
        .single()

      if (jobError || !job) {
        return new Response(
          JSON.stringify({ error: 'Job not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Verify printer owns this job
      if (job.accepted_by_printer_id !== printer.id) {
        return new Response(
          JSON.stringify({ error: 'You do not have permission to update this job' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Validate status transition (basic validation)
      const currentStatus = job.status
      const statusOrder = ['pending_acceptance', 'accepted', 'printed', 'shipped', 'delivered']
      const currentIndex = statusOrder.indexOf(currentStatus)
      const newIndex = statusOrder.indexOf(newStatus)

      // Allow cancelling from any status, but prevent going backwards
      if (newStatus !== 'cancelled' && newIndex !== -1 && newIndex < currentIndex) {
        return new Response(
          JSON.stringify({
            error: 'Invalid status transition',
            details: `Cannot change status from ${currentStatus} to ${newStatus}`
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Prepare update data
      const updateData: any = {
        status: newStatus,
        updated_at: new Date().toISOString(),
      }

      // Set timestamp based on status
      if (newStatus === 'printed' && !job.printed_at) {
        updateData.printed_at = new Date().toISOString()
      }
      if (newStatus === 'shipped' && !job.shipped_at) {
        updateData.shipped_at = new Date().toISOString()
      }
      if (newStatus === 'delivered' && !job.delivered_at) {
        updateData.delivered_at = new Date().toISOString()
      }

      // Update job in database
      const { data: updatedJob, error: updateError } = await supabaseClient
        .from('wall_art_orders')
        .update(updateData)
        .eq('job_id', jobId)
        .select()
        .single()

      if (updateError) {
        console.error('Error updating job status:', updateError)
        return new Response(
          JSON.stringify({
            error: 'Failed to update job status',
            details: updateError.message
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // ============================================
      // Sync status to main app (non-blocking)
      // ============================================
      let mainAppSyncSuccess = false
      let mainAppSyncError: string | null = null

      try {
        await updateMainAppStatus(
          job.job_id,
          newStatus as 'printed' | 'shipped' | 'delivered' | 'cancelled',
          printer.id,
          notes || `Status updated to ${newStatus}`
        )
        mainAppSyncSuccess = true
        console.log(`Status synced to main app for job: ${job.job_id} (${newStatus})`)
      } catch (error: any) {
        // Log error but don't fail the status update
        mainAppSyncError = error.message || 'Unknown error'
        const errorCode = (error as StatusUpdateError).code || 'UNKNOWN'
        const retryable = isRetryableError(error as StatusUpdateError)

        console.error(`Failed to sync status to main app for job ${job.job_id}:`, {
          error: error.message,
          code: errorCode,
          retryable,
          status: newStatus,
        })

        // Queue for retry if retryable
        if (retryable) {
          const mainAppUrl = Deno.env.get('MAIN_APP_URL') || ''
          await queueStatusUpdate(
            supabaseClient,
            job.job_id,
            newStatus as 'printed' | 'shipped' | 'delivered' | 'cancelled',
            printer.id,
            notes || `Status updated to ${newStatus}`,
            error as StatusUpdateError,
            mainAppUrl
          )
        }
      }

      // Process retry queue in background (non-blocking)
      processRetryQueue(supabaseClient, 5).catch(err => {
        console.error('Error processing retry queue:', err)
      })

      // Return success response
      return new Response(
        JSON.stringify({
          success: true,
          message: `Job status updated to ${newStatus}`,
          job: {
            id: updatedJob.id,
            job_id: updatedJob.job_id,
            status: updatedJob.status,
            printed_at: updatedJob.printed_at,
            shipped_at: updatedJob.shipped_at,
            delivered_at: updatedJob.delivered_at,
          },
          // Include sync status for debugging (optional)
          ...(mainAppSyncError && {
            warning: 'Status sync to main app failed',
            syncError: mainAppSyncError,
          }),
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // POST /retry-queue/process - Process retry queue (manual trigger)
    // ============================================
    if (path === '/retry-queue/process' && method === 'POST') {
      // Verify printer authentication (or admin)
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Process retry queue
      try {
        const result = await processRetryQueue(supabaseClient, 10)
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Retry queue processed',
            processed: result.processed,
            succeeded: result.succeeded,
            failed: result.failed,
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      } catch (error: any) {
        return new Response(
          JSON.stringify({
            error: 'Failed to process retry queue',
            details: error.message,
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // ============================================
    // GET /stats - Get printer statistics
    // ============================================
    if (path === '/stats' && method === 'GET') {
      // Verify printer authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Printer authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get printer
      const { data: printer } = await supabaseClient
        .from('printers')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!printer) {
        return new Response(
          JSON.stringify({ error: 'Printer profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get stats
      const [totalResult, pendingResult, deliveredResult, revenueResult] = await Promise.all([
        // Total received
        supabaseClient
          .from('wall_art_orders')
          .select('id', { count: 'exact', head: true })
          .eq('accepted_by_printer_id', printer.id),
        // Pending
        supabaseClient
          .from('wall_art_orders')
          .select('id', { count: 'exact', head: true })
          .eq('accepted_by_printer_id', printer.id)
          .in('status', ['accepted', 'printed']),
        // Delivered
        supabaseClient
          .from('wall_art_orders')
          .select('id', { count: 'exact', head: true })
          .eq('accepted_by_printer_id', printer.id)
          .eq('status', 'delivered'),
        // Total revenue (sum of price_naira or calculate from credits_used for delivered jobs)
        supabaseClient
          .from('wall_art_orders')
          .select('price_naira, credits_used')
          .eq('accepted_by_printer_id', printer.id)
          .eq('status', 'delivered'),
      ])

      // Calculate revenue - use price_naira if exists, otherwise calculate from credits
      const totalRevenue = (revenueResult.data || []).reduce((sum: number, job: any) => {
        if (job.price_naira) {
          return sum + job.price_naira
        } else if (job.credits_used) {
          return sum + (job.credits_used * 700) // 700 naira per credit
        }
        return sum
      }, 0)

      return new Response(
        JSON.stringify({
          stats: {
            total_received: totalResult.count || 0,
            pending: pendingResult.count || 0,
            delivered: deliveredResult.count || 0,
            total_revenue_naira: totalRevenue,
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // GET /settings - Get printer settings
    // ============================================
    if (path === '/settings' && method === 'GET') {
      // Verify printer authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Printer authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get printer
      const { data: printer } = await supabaseClient
        .from('printers')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (!printer) {
        return new Response(
          JSON.stringify({ error: 'Printer profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      return new Response(
        JSON.stringify({
          settings: {
            business_name: printer.business_name,
            email: printer.email,
            phone: printer.phone || '',
            cities_served: printer.cities_served || [],
            base_price_per_sqft: printer.base_price_per_sqft || 0,
            print_sizes: printer.print_sizes || [],
            offers: printer.offers || '',
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // PUT /settings - Update printer settings
    // ============================================
    if (path === '/settings' && method === 'PUT') {
      // Verify printer authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Printer authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const body = await req.json()

      // Get printer
      const { data: printer } = await supabaseClient
        .from('printers')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!printer) {
        return new Response(
          JSON.stringify({ error: 'Printer profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Validate
      if (body.base_price_per_sqft !== undefined && body.base_price_per_sqft < 0) {
        return new Response(
          JSON.stringify({ 
            error: 'Validation error',
            details: 'base_price_per_sqft must be a positive number'
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Update settings
      const updateData: any = {}
      if (body.cities_served !== undefined) updateData.cities_served = body.cities_served
      if (body.print_sizes !== undefined) updateData.print_sizes = body.print_sizes
      if (body.base_price_per_sqft !== undefined) updateData.base_price_per_sqft = body.base_price_per_sqft
      if (body.offers !== undefined) updateData.offers = body.offers

      const { error } = await supabaseClient
        .from('printers')
        .update(updateData)
        .eq('id', printer.id)

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true, message: 'Settings updated successfully' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return addCorsHeaders(
      new Response(
        JSON.stringify({ error: 'Not Found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    )
  } catch (error) {
    console.error('Error in portal-printers function:', error)
    return addCorsHeaders(
      new Response(
        JSON.stringify({ error: error.message || 'Internal server error', details: error.stack }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    )
  }
})

