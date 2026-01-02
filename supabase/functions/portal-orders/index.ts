/// <reference path="../_shared/deno.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { getCorsHeaders, corsResponse } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  // Get origin for CORS validation
  const origin = req.headers.get('Origin')
  
  // Handle CORS preflight - MUST be first
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: getCorsHeaders(origin),
    })
  }

  try {
    // Only allow POST requests
    if (req.method !== 'POST') {
      return corsResponse(
        {
          success: false,
          error: 'Method not allowed. Only POST requests are accepted.',
          code: 'METHOD_NOT_ALLOWED'
        },
        405,
        origin
      )
    }

    // ============================================
    // API Key Authentication
    // ============================================
    const authHeader = req.headers.get('Authorization')
    const expectedApiKey = Deno.env.get('PRINTER_APP_API_KEY')
    
    // Check if API key is configured
    if (!expectedApiKey) {
      console.error('PRINTER_APP_API_KEY is not configured in environment variables')
      return corsResponse(
        {
          success: false,
          error: 'Server configuration error',
          code: 'CONFIG_ERROR'
        },
        500,
        origin
      )
    }

    // Validate API key
    if (!authHeader) {
      return corsResponse(
        {
          success: false,
          error: 'Authorization header is required',
          code: 'MISSING_AUTH'
        },
        401,
        origin
      )
    }

    // Extract Bearer token
    const authParts = authHeader.split(' ')
    if (authParts.length !== 2 || authParts[0] !== 'Bearer') {
      return corsResponse(
        {
          success: false,
          error: 'Invalid authorization format. Expected: Bearer {API_KEY}',
          code: 'INVALID_AUTH_FORMAT'
        },
        401,
        origin
      )
    }

    const providedApiKey = authParts[1]
    
    // SECURITY: Use timing-safe comparison to prevent timing attacks
    // In production, consider using crypto.subtle.timingSafeEqual for true constant-time comparison
    let keyMatch = true
    if (providedApiKey.length !== expectedApiKey.length) {
      keyMatch = false
    } else {
      for (let i = 0; i < providedApiKey.length; i++) {
        if (providedApiKey[i] !== expectedApiKey[i]) {
          keyMatch = false
        }
      }
    }
    
    if (!keyMatch) {
      return corsResponse(
        {
          success: false,
          error: 'Invalid API key',
          code: 'INVALID_API_KEY'
        },
        401,
        origin
      )
    }

    // Create Supabase client with service role for full access
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )
    let requestBody
    try {
      requestBody = await req.json()
    } catch (error) {
      return corsResponse(
        {
          success: false,
          error: 'Invalid JSON in request body',
          code: 'INVALID_JSON'
        },
        400,
        origin
      )
    }

    // ============================================
    // Extract and Validate Request Data
    // ============================================
    const {
      jobId,
      job_id, // Alternative field name
      upscaledImageUrl,
      upscaled_image_url, // Alternative field name
      originalImageUrl,
      original_image_url, // Alternative field name
      deliveryDetails,
      delivery_details, // Alternative field name
      frameSize,
      frame_size, // Alternative field name
      artworkName,
      artwork_name, // Alternative field name
      creditsUsed,
      credits_used, // Alternative field name
      orderType,
      order_type, // Alternative field name
      createdAt,
      created_at, // Alternative field name
    } = requestBody

    // Normalize field names (support both camelCase and snake_case)
    const orderJobId = jobId || job_id
    const upscaledImage = upscaledImageUrl || upscaled_image_url
    const originalImage = originalImageUrl || original_image_url
    const delivery = deliveryDetails || delivery_details
    const frame = frameSize || frame_size
    const artwork = artworkName || artwork_name
    const credits = creditsUsed || credits_used
    const order = orderType || order_type
    const created = createdAt || created_at

    // ============================================
    // Validate Required Fields
    // ============================================
    if (!orderJobId) {
      return corsResponse(
        {
          success: false,
          error: 'Missing required field: jobId',
          code: 'MISSING_JOB_ID'
        },
        400,
        origin
      )
    }

    if (!upscaledImage) {
      return corsResponse(
        {
          success: false,
          error: 'Missing required field: upscaledImageUrl',
          code: 'MISSING_UPSCALED_IMAGE'
        },
        400,
        origin
      )
    }

    // Validate URL format
    try {
      new URL(upscaledImage)
    } catch {
      return corsResponse(
        {
          success: false,
          error: 'Invalid URL format for upscaledImageUrl',
          code: 'INVALID_IMAGE_URL'
        },
        400,
        origin
      )
    }

    if (!delivery || typeof delivery !== 'object') {
      return corsResponse(
        {
          success: false,
          error: 'Missing or invalid required field: deliveryDetails',
          code: 'MISSING_DELIVERY_DETAILS'
        },
        400,
        origin
      )
    }

    // Validate delivery details
    if (!delivery.name || !delivery.phone || !delivery.address || !delivery.city) {
      return corsResponse(
        {
          success: false,
          error: 'Delivery details must include: name, phone, address, and city',
          code: 'INVALID_DELIVERY_DETAILS'
        },
        400,
        origin
      )
    }

    // ============================================
    // Check if Order Already Exists (Idempotent)
    // ============================================
    const { data: existingOrder, error: fetchError } = await supabaseClient
      .from('wall_art_orders')
      .select('*')
      .eq('job_id', orderJobId)
      .maybeSingle()

    if (fetchError && fetchError.code !== 'PGRST116') {
      // PGRST116 is "no rows returned" - which is fine
      // Don't expose full error details in production
      if (Deno.env.get('ENVIRONMENT') === 'development') {
        console.error('Error checking for existing order:', fetchError)
      } else {
        console.error('Error checking for existing order:', fetchError.code)
      }
      return corsResponse(
        {
          success: false,
          error: 'Database error while checking for existing order',
          code: 'DATABASE_ERROR'
        },
        500,
        origin
      )
    }

    let finalOrder

    if (existingOrder) {
      // ============================================
      // Order Exists - Update (Idempotent)
      // ============================================
      const updates: any = {
        updated_at: new Date().toISOString(),
      }

      // Update status to pending_acceptance if not already accepted/completed
      if (!['accepted', 'printed', 'shipped', 'delivered'].includes(existingOrder.status)) {
        updates.status = 'pending_acceptance'
      }

      // Update fields only if provided and missing in existing order
      if (upscaledImage && (!existingOrder.upscaled_image_url || existingOrder.upscaled_image_url !== upscaledImage)) {
        updates.upscaled_image_url = upscaledImage
      }
      if (originalImage && (!existingOrder.original_image_url || existingOrder.original_image_url !== originalImage)) {
        updates.original_image_url = originalImage
      }
      if (artwork && (!existingOrder.artwork_name || existingOrder.artwork_name !== artwork)) {
        updates.artwork_name = artwork
      }
      if (frame && (!existingOrder.frame_size || existingOrder.frame_size !== frame)) {
        updates.frame_size = frame
      }
      if (delivery.name && (!existingOrder.delivery_name || existingOrder.delivery_name !== delivery.name)) {
        updates.delivery_name = delivery.name
      }
      if (delivery.phone && (!existingOrder.delivery_phone || existingOrder.delivery_phone !== delivery.phone)) {
        updates.delivery_phone = delivery.phone
      }
      if (delivery.address && (!existingOrder.delivery_address || existingOrder.delivery_address !== delivery.address)) {
        updates.delivery_address = delivery.address
      }
      if (delivery.city && (!existingOrder.delivery_city || existingOrder.delivery_city !== delivery.city)) {
        updates.delivery_city = delivery.city
      }
      if (delivery.state !== undefined && (!existingOrder.delivery_state || existingOrder.delivery_state !== delivery.state)) {
        updates.delivery_state = delivery.state || null
      }
      if (delivery.notes !== undefined && (!existingOrder.delivery_notes || existingOrder.delivery_notes !== delivery.notes)) {
        updates.delivery_notes = delivery.notes || null
      }
      if (credits !== undefined && (!existingOrder.credits_used || existingOrder.credits_used !== credits)) {
        updates.credits_used = credits
      }

      // Calculate price_naira from credits if not set
      if (credits !== undefined && (!existingOrder.price_naira || existingOrder.price_naira === 0)) {
        updates.price_naira = credits * 700 // 700 naira per credit
      }

      // Set preview_image_url if not set
      if (!existingOrder.preview_image_url) {
        updates.preview_image_url = originalImage || upscaledImage
      }

      // Update order
      const { data: updatedOrder, error: updateError } = await supabaseClient
        .from('wall_art_orders')
        .update(updates)
        .eq('job_id', orderJobId)
        .select()
        .single()

      if (updateError) {
        // Don't expose full error details in production
        if (Deno.env.get('ENVIRONMENT') === 'development') {
          console.error('Error updating order:', updateError)
        } else {
          console.error('Error updating order:', updateError.code)
        }
        return corsResponse(
          {
            success: false,
            error: 'Failed to update order',
            code: 'UPDATE_ERROR'
          },
          500,
          origin
        )
      }

      finalOrder = updatedOrder
    } else {
      // ============================================
      // Order Doesn't Exist - Create New
      // ============================================
      const newOrder: any = {
        job_id: orderJobId,
        upscaled_image_url: upscaledImage,
        original_image_url: originalImage || upscaledImage,
        artwork_name: artwork || 'Artwork',
        frame_size: frame || null,
        delivery_name: delivery.name,
        delivery_phone: delivery.phone,
        delivery_address: delivery.address,
        delivery_city: delivery.city,
        delivery_state: delivery.state || null,
        delivery_notes: delivery.notes || null,
        credits_used: credits || 0,
        price_naira: (credits || 0) * 700, // 700 naira per credit
        preview_image_url: originalImage || upscaledImage,
        status: 'pending_acceptance',
        created_at: created || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      // Insert new order
      const { data: createdOrder, error: createError } = await supabaseClient
        .from('wall_art_orders')
        .insert(newOrder)
        .select()
        .single()

      if (createError) {
        // Check if it's a duplicate key error (race condition)
        if (createError.code === '23505' || createError.message.includes('duplicate') || createError.message.includes('unique')) {
          // Order was created by another request, fetch it
          const { data: fetchedOrder } = await supabaseClient
            .from('wall_art_orders')
            .select('*')
            .eq('job_id', orderJobId)
            .single()

          if (fetchedOrder) {
            finalOrder = fetchedOrder
          } else {
            return corsResponse(
              {
                success: false,
                error: 'Order already exists but could not be retrieved',
                code: 'DUPLICATE_ORDER'
              },
              409,
              origin
            )
          }
        } else {
          // Don't expose full error details in production
          if (Deno.env.get('ENVIRONMENT') === 'development') {
            console.error('Error creating order:', createError)
          } else {
            console.error('Error creating order:', createError.code)
          }
          return corsResponse(
            {
              success: false,
              error: 'Failed to create order',
              code: 'CREATE_ERROR'
            },
            500,
            origin
          )
        }
      } else {
        finalOrder = createdOrder
      }
    }

    // ============================================
    // Return Success Response
    // ============================================
    return corsResponse(
      {
        success: true,
        message: 'Order received successfully',
        orderId: finalOrder.id,
        jobId: finalOrder.job_id
      },
      200,
      origin
    )
  } catch (error: any) {
    // Don't expose full error details in production
    if (Deno.env.get('ENVIRONMENT') === 'development') {
      console.error('Error processing order:', error)
    } else {
      console.error('Error processing order')
    }
    return corsResponse(
      {
        success: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR'
      },
      500,
      origin
    )
  }
})
