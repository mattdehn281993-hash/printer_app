# Supabase Edge Functions Implementation Guide

## 🎯 Complete Implementation Plan

This guide shows how to replace your backend API with Supabase Edge Functions.

---

## 📦 Step 1: Set Up Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Initialize in your project
supabase init

# Link to your project
supabase link --project-ref your-project-ref
```

---

## 🏗️ Step 2: Create Edge Functions Structure

```bash
# Create functions
supabase functions new portal-creators
supabase functions new portal-printers
supabase functions new portal-shared
```

**Structure:**
```
supabase/
├── functions/
│   ├── portal-creators/
│   │   └── index.ts
│   ├── portal-printers/
│   │   └── index.ts
│   └── shared/
│       ├── auth.ts
│       ├── db.ts
│       └── types.ts
```

---

## 💻 Step 3: Implement Edge Functions

### Example: Creator Packs Function

**File: `supabase/functions/portal-creators/index.ts`**

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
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

    // Verify user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const url = new URL(req.url)
    const path = url.pathname.replace('/portal-creators', '')
    const method = req.method

    // Route: GET /packs
    if (path === '/packs' && method === 'GET') {
      // Check if user is creator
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

      // Get packs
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
      const formattedPacks = packs.map(pack => ({
        id: pack.id,
        name: pack.name,
        occasion_id: pack.occasion_id,
        occasion_name: pack.occasions?.name || 'Unknown',
        gender: pack.gender,
        template_count: pack.template_count || 0,
        created_at: pack.created_at,
        description: pack.description,
      }))

      return new Response(
        JSON.stringify({ packs: formattedPacks }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Route: POST /packs
    if (path === '/packs' && method === 'POST') {
      const body = await req.json()
      
      // Check approval
      const { data: creator } = await supabaseClient
        .from('creators')
        .select('id, is_approved')
        .eq('user_id', user.id)
        .single()

      if (!creator?.is_approved) {
        return new Response(
          JSON.stringify({ error: 'Creator account not approved' }),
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
          description: body.description,
          creator_id: creator.id,
          created_by: 'creator',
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

    // Route: GET /stats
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

      // Get stats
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

    return new Response('Not Found', { status: 404, headers: corsHeaders })
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
```

---

## 🔄 Step 4: Update Portal to Use Edge Functions

### Update `services/api.ts`

**Before:**
```typescript
getCreatorPacks: async (): Promise<PromptPack[]> => {
  const response = await apiClient.get<PacksResponse>('/api/creators/packs');
  return response.packs;
}
```

**After:**
```typescript
import { supabase } from './supabase';

getCreatorPacks: async (): Promise<PromptPack[]> => {
  const { data, error } = await supabase.functions.invoke('portal-creators', {
    method: 'GET',
    body: {},
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (error) throw new Error(error.message);
  return data.packs;
}
```

---

## 🚀 Step 5: Deploy Edge Functions

```bash
# Deploy all functions
supabase functions deploy portal-creators
supabase functions deploy portal-printers

# Or deploy all at once
supabase functions deploy
```

---

## 📊 Complete Function List

### Portal Creators Function:
- ✅ GET `/packs` - Get creator's packs
- ✅ POST `/packs` - Create pack
- ✅ GET `/packs/:id` - Get pack details
- ✅ PUT `/packs/:id` - Update pack
- ✅ DELETE `/packs/:id` - Delete pack
- ✅ GET `/packs/:id/templates` - Get templates
- ✅ POST `/templates` - Create template (with image upload)
- ✅ PUT `/templates/:id` - Update template
- ✅ DELETE `/templates/:id` - Delete template
- ✅ GET `/stats` - Get creator stats
- ✅ GET `/me` - Get creator profile

### Portal Printers Function:
- ✅ GET `/jobs` - Get available jobs
- ✅ POST `/jobs/:id/accept` - Accept job (with race condition handling)
- ✅ GET `/stats` - Get printer stats
- ✅ GET `/settings` - Get settings
- ✅ PUT `/settings` - Update settings

---

## 🎯 Benefits

1. ✅ **One Platform** - Everything in Supabase
2. ✅ **No Backend Server** - Serverless functions
3. ✅ **Automatic Scaling** - Supabase handles it
4. ✅ **Free Tier** - Generous limits
5. ✅ **Clean Separation** - Different functions for different apps
6. ✅ **Direct DB Access** - Faster than API layer

---

## 📝 Next Steps

Would you like me to:
1. **Create all Edge Functions** code?
2. **Update portal** to use Edge Functions?
3. **Show deployment** process?

**This will eliminate the need for a separate backend API!**

