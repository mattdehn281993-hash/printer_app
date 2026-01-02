/// <reference path="../_shared/deno.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return corsResponse('ok', 200)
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

    // Verify admin authentication
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return corsResponse(
        { error: 'Authentication required' },
        401
      )
    }

    // Check if user is admin (you'll need to implement admin check based on your system)
    // For now, we'll check if user email is in a specific list or has admin role
    // TODO: Implement proper admin role check (e.g., check profiles table for admin role)
    const isAdmin = user.email?.endsWith('@admin.com') || user.user_metadata?.role === 'admin'
    
    if (!isAdmin) {
      return corsResponse(
        { error: 'Admin access required' },
        403
      )
    }

    const url = new URL(req.url)
    const path = url.pathname.replace('/portal-admin', '')
    const method = req.method

    // ============================================
    // GET /creators/pending - Get pending creators
    // ============================================
    if (path === '/creators/pending' && method === 'GET') {
      const { data: creators, error } = await supabaseClient
        .from('creators')
        .select('id, name, email, bio, website_url, approval_status, is_approved, created_at')
        .in('approval_status', ['pending'])
        .order('created_at', { ascending: false })

      if (error) throw error

      // Get pack counts for each creator
      const creatorsWithCounts = await Promise.all(
        (creators || []).map(async (creator) => {
          const { count } = await supabaseClient
            .from('prompt_packs')
            .select('id', { count: 'exact', head: true })
            .eq('creator_id', creator.id)

          return {
            ...creator,
            packs_count: count || 0,
          }
        })
      )

      return corsResponse({
        creators: creatorsWithCounts,
      })
    }

    // ============================================
    // GET /printers/pending - Get pending printers
    // ============================================
    if (path === '/printers/pending' && method === 'GET') {
      const { data: printers, error } = await supabaseClient
        .from('printers')
        .select('id, business_name, email, phone, approval_status, is_approved, created_at')
        .in('approval_status', ['pending'])
        .order('created_at', { ascending: false })

      if (error) throw error

      return corsResponse({
        printers: printers || [],
      })
    }

    // ============================================
    // POST /creators/:id/approve - Approve creator
    // ============================================
    if (path.startsWith('/creators/') && path.endsWith('/approve') && method === 'POST') {
      const creatorId = path.split('/creators/')[1].replace('/approve', '')

      const { data: creator, error } = await supabaseClient
        .from('creators')
        .update({
          approval_status: 'approved',
          is_approved: true,
        })
        .eq('id', creatorId)
        .select()
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return corsResponse({ error: 'Creator not found' }, 404)
        }
        throw error
      }

      return corsResponse({
        success: true,
        message: 'Creator approved successfully',
        creator: {
          id: creator.id,
          approval_status: creator.approval_status,
          is_approved: creator.is_approved,
        },
      })
    }

    // ============================================
    // POST /creators/:id/reject - Reject creator
    // ============================================
    if (path.startsWith('/creators/') && path.endsWith('/reject') && method === 'POST') {
      const creatorId = path.split('/creators/')[1].replace('/reject', '')

      const { data: creator, error } = await supabaseClient
        .from('creators')
        .update({
          approval_status: 'rejected',
          is_approved: false,
        })
        .eq('id', creatorId)
        .select()
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return corsResponse({ error: 'Creator not found' }, 404)
        }
        throw error
      }

      return corsResponse({
        success: true,
        message: 'Creator rejected',
        creator: {
          id: creator.id,
          approval_status: creator.approval_status,
          is_approved: creator.is_approved,
        },
      })
    }

    // ============================================
    // POST /printers/:id/approve - Approve printer
    // ============================================
    if (path.startsWith('/printers/') && path.endsWith('/approve') && method === 'POST') {
      const printerId = path.split('/printers/')[1].replace('/approve', '')

      const { data: printer, error } = await supabaseClient
        .from('printers')
        .update({
          approval_status: 'approved',
          is_approved: true,
        })
        .eq('id', printerId)
        .select()
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return corsResponse({ error: 'Printer not found' }, 404)
        }
        throw error
      }

      return corsResponse({
        success: true,
        message: 'Printer approved successfully',
        printer: {
          id: printer.id,
          approval_status: printer.approval_status,
          is_approved: printer.is_approved,
        },
      })
    }

    // ============================================
    // POST /printers/:id/reject - Reject printer
    // ============================================
    if (path.startsWith('/printers/') && path.endsWith('/reject') && method === 'POST') {
      const printerId = path.split('/printers/')[1].replace('/reject', '')

      const { data: printer, error } = await supabaseClient
        .from('printers')
        .update({
          approval_status: 'rejected',
          is_approved: false,
        })
        .eq('id', printerId)
        .select()
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return corsResponse({ error: 'Printer not found' }, 404)
        }
        throw error
      }

      return corsResponse({
        success: true,
        message: 'Printer rejected',
        printer: {
          id: printer.id,
          approval_status: printer.approval_status,
          is_approved: printer.is_approved,
        },
      })
    }

    return corsResponse({ error: 'Not Found' }, 404)
  } catch (error: any) {
    return corsResponse(
      { error: error.message || 'Internal server error', details: error.stack },
      500
    )
  }
})

