/// <reference path="../_shared/deno.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { corsHeaders, corsResponse } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return corsResponse('ok', 200)
  }

  try {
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
    const path = url.pathname.replace('/shared-occasions', '')
    const method = req.method

    // ============================================
    // GET / - Get all occasions (public)
    // ============================================
    if (path === '/' && method === 'GET') {
      const { data: occasions, error } = await supabaseClient
        .from('occasions')
        .select('*')
        .order('name', { ascending: true })

      if (error) throw error

      return new Response(
        JSON.stringify({ occasions: occasions || [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // POST / - Create new occasion (authenticated)
    // ============================================
    if (path === '/' && method === 'POST') {
      // Verify authentication
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Authentication required' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const body = await req.json()

      // Check if occasion already exists
      const { data: existing } = await supabaseClient
        .from('occasions')
        .select('id')
        .eq('name', body.name)
        .single()

      if (existing) {
        return new Response(
          JSON.stringify({ error: 'Occasion name already exists' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Create occasion
      const { data: occasion, error } = await supabaseClient
        .from('occasions')
        .insert({
          name: body.name,
          description: body.description || null,
        })
        .select()
        .single()

      if (error) throw error

      return new Response(
        JSON.stringify({ 
          success: true,
          occasion: {
            ...occasion,
            created_at: occasion.created_at || new Date().toISOString(),
          }
        }),
        { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Not Found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message, details: error.stack }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

