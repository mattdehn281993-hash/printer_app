/// <reference path="./_shared/deno.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'
import { corsHeaders, corsResponse } from './_shared/cors.ts'

Deno.serve(async (req) => {
  // Handle CORS preflight - MUST be first, before any other processing
  if (req.method === 'OPTIONS') {
    const origin = req.headers.get('Origin') || '*';
    console.log('OPTIONS preflight request received from origin:', origin);
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    })
  }

  // Add CORS headers to all responses
  const addCorsHeaders = (response: Response): Response => {
    const origin = req.headers.get('Origin') || '*';
    const newHeaders = new Headers(response.headers);
    Object.entries(corsHeaders).forEach(([key, value]) => {
      newHeaders.set(key, value);
    });
    newHeaders.set('Access-Control-Allow-Origin', origin);
    newHeaders.set('Access-Control-Allow-Credentials', 'true');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders,
    });
  };

  try {
    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization') || '' },
        },
      }
    )

    // Verify user authentication
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return addCorsHeaders(
        new Response(
          JSON.stringify({ error: 'Unauthorized', details: 'Authentication required' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      )
    }

    const url = new URL(req.url)
    const path = url.pathname.replace('/portal-creators', '')
    const method = req.method

    // ============================================
    // GET /me - Get creator profile
    // ============================================
    if (path === '/me' && method === 'GET') {
      const { data: creator, error } = await supabaseClient
        .from('creators')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found', details: error.message }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      return new Response(
        JSON.stringify({ creator }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // GET /stats - Get creator statistics
    // ============================================
    if (path === '/stats' && method === 'GET') {
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id, approval_status')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get counts
      const [packsResult, templatesResult] = await Promise.all([
        supabaseClient
          .from('prompt_packs')
          .select('id', { count: 'exact', head: true })
          .eq('creator_id', creator.id),
        supabaseClient
          .from('prompt_templates')
          .select('id', { count: 'exact', head: true })
          .eq('creator_id', creator.id),
      ])

      return new Response(
        JSON.stringify({
          stats: {
            total_packs: packsResult.count || 0,
            total_templates: templatesResult.count || 0,
            account_status: creator.approval_status,
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // GET /packs - Get creator's packs
    // ============================================
    if (path === '/packs' && method === 'GET') {
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get packs with occasion names
      const { data: packs, error } = await supabaseClient
        .from('prompt_packs')
        .select(`
          *,
          occasions:occasion_id (name)
        `)
        .eq('creator_id', creator.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Format response
      const formattedPacks = packs.map((pack: any) => ({
        id: pack.id,
        name: pack.name,
        occasion_id: pack.occasion_id,
        occasion_name: pack.occasions?.name || 'Unknown',
        gender: pack.gender,
        template_count: pack.template_count || 0,
        created_at: pack.created_at,
        description: pack.description || null,
      }))

      return new Response(
        JSON.stringify({ packs: formattedPacks }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // POST /packs - Create new pack
    // ============================================
    if (path === '/packs' && method === 'POST') {
      const body = await req.json()
      
      // Check if creator is approved
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id, is_approved')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (!creator.is_approved) {
        return new Response(
          JSON.stringify({ 
            error: 'Creator account not approved',
            details: 'Your account must be approved before creating packs'
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get occasion name
      const { data: occasion } = await supabaseClient
        .from('occasions')
        .select('name')
        .eq('id', body.occasion_id)
        .single()

      // Create pack
      const { data: pack, error } = await supabaseClient
        .from('prompt_packs')
        .insert({
          name: body.name,
          occasion_id: body.occasion_id,
          gender: body.gender.toLowerCase(),
          description: body.description || null,
          creator_id: creator.id,
          created_by: 'creator',
          template_count: 0,
        })
        .select()
        .single()

      if (error) throw error

      return new Response(
        JSON.stringify({
          success: true,
          pack: {
            ...pack,
            occasion_name: occasion?.name || 'Unknown',
          }
        }),
        { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // PUT /packs/:id - Update pack
    // ============================================
    if (path.startsWith('/packs/') && method === 'PUT') {
      const packId = path.split('/packs/')[1]
      const body = await req.json()

      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check ownership
      const { data: existingPack } = await supabaseClient
        .from('prompt_packs')
        .select('creator_id')
        .eq('id', packId)
        .single()

      if (!existingPack || existingPack.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to update this pack' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Update pack
      const updateData: any = {}
      if (body.name) updateData.name = body.name
      if (body.description !== undefined) updateData.description = body.description

      const { data: pack, error } = await supabaseClient
        .from('prompt_packs')
        .update(updateData)
        .eq('id', packId)
        .select()
        .single()

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true, pack }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // DELETE /packs/:id - Delete pack
    // ============================================
    if (path.startsWith('/packs/') && method === 'DELETE') {
      const packId = path.split('/packs/')[1]

      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check if pack has templates
      const { count: templateCount } = await supabaseClient
        .from('prompt_templates')
        .select('id', { count: 'exact', head: true })
        .eq('prompt_pack_id', packId)

      if (templateCount && templateCount > 0) {
        return new Response(
          JSON.stringify({ 
            error: 'Cannot delete pack with templates',
            details: 'Please delete all templates first'
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check ownership
      const { data: existingPack } = await supabaseClient
        .from('prompt_packs')
        .select('creator_id')
        .eq('id', packId)
        .single()

      if (!existingPack || existingPack.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to delete this pack' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Delete pack
      const { error } = await supabaseClient
        .from('prompt_packs')
        .delete()
        .eq('id', packId)

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true, message: 'Pack deleted successfully' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // GET /packs/:id/templates - Get pack templates
    // ============================================
    if (path.startsWith('/packs/') && path.endsWith('/templates') && method === 'GET') {
      const packId = path.split('/packs/')[1].replace('/templates', '')

      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Verify pack ownership
      const { data: pack } = await supabaseClient
        .from('prompt_packs')
        .select('creator_id')
        .eq('id', packId)
        .single()

      if (!pack || pack.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to view this pack' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get templates
      const { data: templates, error } = await supabaseClient
        .from('prompt_templates')
        .select('*')
        .eq('prompt_pack_id', packId)
        .order('created_at', { ascending: false })

      if (error) throw error

      return new Response(
        JSON.stringify({ templates: templates || [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // POST /templates - Create template
    // ============================================
    if (path === '/templates' && method === 'POST') {
      // Handle FormData for image upload
      const formData = await req.formData()
      
      const prompt_pack_id = formData.get('prompt_pack_id') as string
      const name = formData.get('name') as string
      const description = formData.get('description') as string | null
      const base_prompt = formData.get('base_prompt') as string
      const props = formData.get('props') as string
      const category = formData.get('category') as string
      const gender = formData.get('gender') as string
      const imageFile = formData.get('image') as File

      if (!imageFile) {
        return new Response(
          JSON.stringify({ error: 'Validation error', details: 'Image file is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check if creator is approved
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id, is_approved')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (!creator.is_approved) {
        return new Response(
          JSON.stringify({ error: 'Creator account not approved' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Verify pack ownership
      const { data: pack } = await supabaseClient
        .from('prompt_packs')
        .select('creator_id, gender')
        .eq('id', prompt_pack_id)
        .single()

      if (!pack || pack.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to add template to this pack' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Upload image to Supabase Storage
      const fileExt = imageFile.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `template-images/${fileName}`

      const { data: uploadData, error: uploadError } = await supabaseClient.storage
        .from('template-images')
        .upload(filePath, imageFile, {
          contentType: imageFile.type,
          upsert: false,
        })

      if (uploadError) {
        return new Response(
          JSON.stringify({ error: 'Failed to upload image', details: uploadError.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get public URL
      const { data: { publicUrl } } = supabaseClient.storage
        .from('template-images')
        .getPublicUrl(filePath)

      // Parse props
      let parsedProps = {}
      if (props) {
        try {
          parsedProps = JSON.parse(props)
        } catch {
          parsedProps = {}
        }
      }

      // Create template
      const { data: template, error } = await supabaseClient
        .from('prompt_templates')
        .insert({
          name,
          description: description || null,
          base_prompt,
          props: parsedProps,
          category: category.toLowerCase(),
          gender: gender.toLowerCase(),
          sample_image_url: publicUrl,
          prompt_pack_id,
          creator_id: creator.id,
          created_by: 'creator',
        })
        .select()
        .single()

      if (error) {
        // Delete uploaded image if template creation fails
        await supabaseClient.storage.from('template-images').remove([filePath])
        throw error
      }

      // Update pack template count
      await supabaseClient.rpc('increment_template_count', { pack_id: prompt_pack_id })

      return new Response(
        JSON.stringify({ success: true, template }),
        { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // PUT /templates/:id - Update template
    // ============================================
    if (path.startsWith('/templates/') && method === 'PUT') {
      const templateId = path.split('/templates/')[1]
      const formData = await req.formData()

      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check ownership
      const { data: existingTemplate } = await supabaseClient
        .from('prompt_templates')
        .select('creator_id, sample_image_url')
        .eq('id', templateId)
        .single()

      if (!existingTemplate || existingTemplate.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to update this template' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const updateData: any = {}
      if (formData.get('name')) updateData.name = formData.get('name')
      if (formData.get('description') !== null) updateData.description = formData.get('description')
      if (formData.get('base_prompt')) updateData.base_prompt = formData.get('base_prompt')
      if (formData.get('props')) {
        try {
          updateData.props = JSON.parse(formData.get('props') as string)
        } catch {
          updateData.props = {}
        }
      }
      if (formData.get('category')) updateData.category = formData.get('category')?.toString().toLowerCase()
      if (formData.get('gender')) updateData.gender = formData.get('gender')?.toString().toLowerCase()

      // Handle image update if provided
      const imageFile = formData.get('image') as File | null
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `template-images/${fileName}`

        const { data: uploadData, error: uploadError } = await supabaseClient.storage
          .from('template-images')
          .upload(filePath, imageFile, {
            contentType: imageFile.type,
            upsert: false,
          })

        if (uploadError) {
          return new Response(
            JSON.stringify({ error: 'Failed to upload image', details: uploadError.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        // Delete old image
        if (existingTemplate.sample_image_url) {
          const oldFilePath = existingTemplate.sample_image_url.split('/').pop()
          await supabaseClient.storage.from('template-images').remove([oldFilePath!])
        }

        // Get new public URL
        const { data: { publicUrl } } = supabaseClient.storage
          .from('template-images')
          .getPublicUrl(filePath)

        updateData.sample_image_url = publicUrl
      }

      // Update template
      const { data: template, error } = await supabaseClient
        .from('prompt_templates')
        .update(updateData)
        .eq('id', templateId)
        .select()
        .single()

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true, template }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // DELETE /templates/:id - Delete template
    // ============================================
    if (path.startsWith('/templates/') && method === 'DELETE') {
      const templateId = path.split('/templates/')[1]

      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get template to check ownership and get image URL
      const { data: template } = await supabaseClient
        .from('prompt_templates')
        .select('creator_id, sample_image_url, prompt_pack_id')
        .eq('id', templateId)
        .single()

      if (!template || template.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to delete this template' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Delete image from storage
      if (template.sample_image_url) {
        const filePath = template.sample_image_url.split('/').pop()
        await supabaseClient.storage.from('template-images').remove([filePath!])
      }

      // Delete template
      const { error } = await supabaseClient
        .from('prompt_templates')
        .delete()
        .eq('id', templateId)

      if (error) throw error

      // Decrement pack template count
      await supabaseClient.rpc('decrement_template_count', { pack_id: template.prompt_pack_id })

      return new Response(
        JSON.stringify({ success: true, message: 'Template deleted successfully' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // GET /marketing-templates - Get creator's marketing ad templates
    // ============================================
    if (path === '/marketing-templates' && method === 'GET') {
      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get marketing ad templates
      const { data: templates, error } = await supabaseClient
        .from('marketing_ad_templates')
        .select('*')
        .eq('creator_id', creator.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      return new Response(
        JSON.stringify({ templates: templates || [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // POST /marketing-templates - Create marketing ad template
    // ============================================
    if (path === '/marketing-templates' && method === 'POST') {
      // Handle FormData for image uploads
      const formData = await req.formData()
      
      const name = formData.get('name') as string
      const description = formData.get('description') as string | null
      const business_type = formData.get('business_type') as string
      const ad_type = formData.get('ad_type') as string
      const template_type = formData.get('template_type') as string
      const generation_method = formData.get('generation_method') as string
      const base_prompt = formData.get('base_prompt') as string
      const category = formData.get('category') as string | null
      const aspect_ratio = formData.get('aspect_ratio') as string || '1:1'
      const requires_product_images = formData.get('requires_product_images') === 'true'
      const max_product_images = parseInt(formData.get('max_product_images') as string) || 3
      const model_metadata = formData.get('model_metadata') as string | null
      const sampleImageFile = formData.get('sample_image') as File | null
      const modelImageFile = formData.get('model_image') as File | null

      if (!sampleImageFile) {
        return new Response(
          JSON.stringify({ error: 'Validation error', details: 'Sample image is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check if creator is approved
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id, is_approved')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      if (!creator.is_approved) {
        return new Response(
          JSON.stringify({ 
            error: 'Creator account not approved',
            details: 'Your account must be approved before creating marketing templates'
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Upload sample image to Supabase Storage
      const sampleFileExt = sampleImageFile.name.split('.').pop()
      const sampleFileName = `${Date.now()}-sample-${Math.random().toString(36).substring(7)}.${sampleFileExt}`
      const sampleFilePath = `marketing-templates/creators/${creator.id}/${sampleFileName}`

      const { data: sampleUploadData, error: sampleUploadError } = await supabaseClient.storage
        .from('marketing-templates')
        .upload(sampleFilePath, sampleImageFile, {
          contentType: sampleImageFile.type,
          upsert: false,
        })

      if (sampleUploadError) {
        return new Response(
          JSON.stringify({ error: 'Failed to upload sample image', details: sampleUploadError.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get sample image public URL
      const { data: { publicUrl: sampleImageUrl } } = supabaseClient.storage
        .from('marketing-templates')
        .getPublicUrl(sampleFilePath)

      // Upload model image if provided (required for image_to_image template type)
      let modelImageUrl: string | null = null
      if (modelImageFile) {
        const modelFileExt = modelImageFile.name.split('.').pop()
        const modelFileName = `${Date.now()}-model-${Math.random().toString(36).substring(7)}.${modelFileExt}`
        const modelFilePath = `marketing-templates/creators/${creator.id}/${modelFileName}`

        const { data: modelUploadData, error: modelUploadError } = await supabaseClient.storage
          .from('marketing-templates')
          .upload(modelFilePath, modelImageFile, {
            contentType: modelImageFile.type,
            upsert: false,
          })

        if (modelUploadError) {
          // Clean up sample image if model upload fails
          await supabaseClient.storage.from('marketing-templates').remove([sampleFilePath])
          return new Response(
            JSON.stringify({ error: 'Failed to upload model image', details: modelUploadError.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        const { data: { publicUrl } } = supabaseClient.storage
          .from('marketing-templates')
          .getPublicUrl(modelFilePath)
        modelImageUrl = publicUrl
      }

      // Parse model metadata
      let parsedModelMetadata: any = null
      if (model_metadata) {
        try {
          parsedModelMetadata = JSON.parse(model_metadata)
        } catch {
          parsedModelMetadata = null
        }
      }

      // Create marketing ad template
      const { data: template, error } = await supabaseClient
        .from('marketing_ad_templates')
        .insert({
          name,
          description: description || null,
          business_type: business_type.toLowerCase(),
          ad_type: ad_type || null,
          template_type: template_type || 'prompt',
          generation_method: generation_method || 'prompt',
          base_prompt,
          category: category || null,
          sample_image_url: sampleImageUrl,
          model_image_url: modelImageUrl,
          model_metadata: parsedModelMetadata,
          aspect_ratio,
          requires_product_images: requires_product_images,
          max_product_images: max_product_images,
          creator_id: creator.id,
          created_by: 'creator',
          is_active: false, // Not active until admin approves
        })
        .select()
        .single()

      if (error) {
        // Clean up uploaded images if template creation fails
        await supabaseClient.storage.from('marketing-templates').remove([sampleFilePath])
        if (modelImageUrl) {
          const modelFilePath = modelImageUrl.split('/').pop()
          await supabaseClient.storage.from('marketing-templates').remove([modelFilePath!])
        }
        throw error
      }

      return new Response(
        JSON.stringify({ success: true, template }),
        { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // PUT /marketing-templates/:id - Update marketing ad template
    // ============================================
    if (path.startsWith('/marketing-templates/') && method === 'PUT') {
      const templateId = path.split('/marketing-templates/')[1]
      const formData = await req.formData()

      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check ownership
      const { data: existingTemplate } = await supabaseClient
        .from('marketing_ad_templates')
        .select('creator_id, sample_image_url, model_image_url')
        .eq('id', templateId)
        .single()

      if (!existingTemplate || existingTemplate.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to update this template' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const updateData: any = {}
      if (formData.get('name')) updateData.name = formData.get('name')
      if (formData.get('description') !== null) updateData.description = formData.get('description')
      if (formData.get('base_prompt')) updateData.base_prompt = formData.get('base_prompt')
      if (formData.get('ad_type')) updateData.ad_type = formData.get('ad_type')
      if (formData.get('template_type')) updateData.template_type = formData.get('template_type')
      if (formData.get('generation_method')) updateData.generation_method = formData.get('generation_method')
      if (formData.get('category')) updateData.category = formData.get('category')
      if (formData.get('aspect_ratio')) updateData.aspect_ratio = formData.get('aspect_ratio')
      if (formData.get('requires_product_images') !== null) {
        updateData.requires_product_images = formData.get('requires_product_images') === 'true'
      }
      if (formData.get('max_product_images')) {
        updateData.max_product_images = parseInt(formData.get('max_product_images') as string)
      }
      if (formData.get('model_metadata')) {
        try {
          updateData.model_metadata = JSON.parse(formData.get('model_metadata') as string)
        } catch {
          updateData.model_metadata = null
        }
      }

      // Handle sample image update if provided
      const sampleImageFile = formData.get('sample_image') as File | null
      if (sampleImageFile) {
        const fileExt = sampleImageFile.name.split('.').pop()
        const fileName = `${Date.now()}-sample-${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `marketing-templates/creators/${creator.id}/${fileName}`

        const { data: uploadData, error: uploadError } = await supabaseClient.storage
          .from('marketing-templates')
          .upload(filePath, sampleImageFile, {
            contentType: sampleImageFile.type,
            upsert: false,
          })

        if (uploadError) {
          return new Response(
            JSON.stringify({ error: 'Failed to upload sample image', details: uploadError.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        // Delete old sample image
        if (existingTemplate.sample_image_url) {
          const oldFilePath = existingTemplate.sample_image_url.split('/').pop()
          await supabaseClient.storage.from('marketing-templates').remove([oldFilePath!])
        }

        // Get new public URL
        const { data: { publicUrl } } = supabaseClient.storage
          .from('marketing-templates')
          .getPublicUrl(filePath)

        updateData.sample_image_url = publicUrl
      }

      // Handle model image update if provided
      const modelImageFile = formData.get('model_image') as File | null
      if (modelImageFile) {
        const fileExt = modelImageFile.name.split('.').pop()
        const fileName = `${Date.now()}-model-${Math.random().toString(36).substring(7)}.${fileExt}`
        const filePath = `marketing-templates/creators/${creator.id}/${fileName}`

        const { data: uploadData, error: uploadError } = await supabaseClient.storage
          .from('marketing-templates')
          .upload(filePath, modelImageFile, {
            contentType: modelImageFile.type,
            upsert: false,
          })

        if (uploadError) {
          return new Response(
            JSON.stringify({ error: 'Failed to upload model image', details: uploadError.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        // Delete old model image
        if (existingTemplate.model_image_url) {
          const oldFilePath = existingTemplate.model_image_url.split('/').pop()
          await supabaseClient.storage.from('marketing-templates').remove([oldFilePath!])
        }

        // Get new public URL
        const { data: { publicUrl } } = supabaseClient.storage
          .from('marketing-templates')
          .getPublicUrl(filePath)

        updateData.model_image_url = publicUrl
      }

      // Update template
      const { data: template, error } = await supabaseClient
        .from('marketing_ad_templates')
        .update(updateData)
        .eq('id', templateId)
        .select()
        .single()

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true, template }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // ============================================
    // DELETE /marketing-templates/:id - Delete marketing ad template
    // ============================================
    if (path.startsWith('/marketing-templates/') && method === 'DELETE') {
      const templateId = path.split('/marketing-templates/')[1]

      // Verify ownership
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (!creator) {
        return new Response(
          JSON.stringify({ error: 'Creator profile not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get template to check ownership and get image URLs
      const { data: template } = await supabaseClient
        .from('marketing_ad_templates')
        .select('creator_id, sample_image_url, model_image_url')
        .eq('id', templateId)
        .single()

      if (!template || template.creator_id !== creator.id) {
        return new Response(
          JSON.stringify({ error: 'Not authorized to delete this template' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Delete images from storage
      if (template.sample_image_url) {
        const filePath = template.sample_image_url.split('/').pop()
        await supabaseClient.storage.from('marketing-templates').remove([filePath!])
      }
      if (template.model_image_url) {
        const filePath = template.model_image_url.split('/').pop()
        await supabaseClient.storage.from('marketing-templates').remove([filePath!])
      }

      // Delete template
      const { error } = await supabaseClient
        .from('marketing_ad_templates')
        .delete()
        .eq('id', templateId)

      if (error) throw error

      return new Response(
        JSON.stringify({ success: true, message: 'Marketing template deleted successfully' }),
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
    console.error('Error in portal-creators function:', error);
    return addCorsHeaders(
      new Response(
        JSON.stringify({ error: error.message || 'Internal server error', details: error.stack }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    )
  }
})

