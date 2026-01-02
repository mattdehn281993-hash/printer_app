/**
 * API Service
 * Real API implementation replacing mockApi
 * Based on BACKEND_API_DOCUMENTATION.md
 */
import { apiClient } from '../utils/apiClient';
import { getAuthToken, getUserType } from '../utils/auth';
import type {
  Creator,
  Stats,
  PromptPack,
  Occasion,
  Template,
  Printer,
  PrintJob,
  PrinterStats,
  PrinterSettings,
  MarketingAdTemplate,
} from '../types';

type UserType = 'creator' | 'printer';

// API Response Types (matching backend format)
interface CreatorResponse {
  creator: Creator;
}

interface CreatorStatsResponse {
  stats: Omit<Stats, 'total_usage'>; // Backend doesn't return total_usage
}

interface OccasionsResponse {
  occasions: Occasion[];
}

interface OccasionResponse {
  success: boolean;
  occasion: Occasion & { created_at?: string };
}

interface PacksResponse {
  packs: PromptPack[];
}

interface PackResponse {
  success: boolean;
  pack: PromptPack & { creator_id?: string; created_at?: string };
}

interface TemplatesResponse {
  templates: Template[];
}

interface TemplateResponse {
  success: boolean;
  template: Template & { created_at?: string; updated_at?: string };
}

interface PrinterJobsResponse {
  jobs: PrintJob[];
  total?: number;
  filtered?: boolean;
}

interface PrinterStatsResponse {
  stats: PrinterStats;
}

interface PrinterSettingsResponse {
  settings: PrinterSettings;
}

interface SuccessResponse {
  success: boolean;
  message?: string;
}

export const api = {
  // --- AUTH ---
  checkAuth: async (): Promise<{ isAuthenticated: boolean; userType: UserType | null }> => {
    // Check Supabase session (secure, no localStorage)
    const token = await getAuthToken();
    const userType = getUserType();

    // If no token, definitely not authenticated
    if (!token) {
      return { isAuthenticated: false, userType: null };
    }

    // If we have a token and userType, assume authenticated
    // The token is validated by Supabase and comes from secure session storage
    return { isAuthenticated: true, userType };
  },

  // Note: Authentication is handled by Supabase Auth
  logout: async (): Promise<void> => {
    // Use Supabase signOut
    const { signOut } = await import('./supabase');
    await signOut();
  },

  // ============================================
  // CREATOR OPERATIONS - Using Supabase Client Directly
  // ============================================

  getCreatorProfile: async (): Promise<Creator> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('creators')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error('Creator profile not found');
      }
      throw new Error(`Failed to fetch creator profile: ${error.message}`);
    }

    // Normalize website field
    return {
      ...data,
      website_url: data.website || data.website_url || null,
      website: data.website || data.website_url || null,
    } as Creator;
  },

  getCreatorStats: async (): Promise<Stats> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id, approval_status')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Get counts
    const [packsResult, templatesResult] = await Promise.all([
      supabase
        .from('prompt_packs')
        .select('id', { count: 'exact', head: true })
        .eq('creator_id', creator.id),
      supabase
        .from('prompt_templates')
        .select('id', { count: 'exact', head: true })
        .eq('creator_id', creator.id),
    ]);

    return {
      total_packs: packsResult.count || 0,
      total_templates: templatesResult.count || 0,
      total_usage: 0, // Can be calculated later if needed
      account_status: creator.approval_status,
    };
  },

  // --- OCCASIONS ---
  getOccasions: async (): Promise<Occasion[]> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data, error } = await supabase
      .from('occasions')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw new Error(`Failed to fetch occasions: ${error.message}`);

    return (data || []) as Occasion[];
  },

  createOccasion: async (name: string, description?: string): Promise<Occasion> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    // Check if occasion already exists
    const { data: existing } = await supabase
      .from('occasions')
      .select('id')
      .eq('name', name)
      .single();

    if (existing) {
      throw new Error('Occasion name already exists');
    }

    // Create occasion
    const { data, error } = await supabase
      .from('occasions')
      .insert({
        name,
        description: description || null,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create occasion: ${error.message}`);

    return data as Occasion;
  },

  // --- PACKS ---
  getCreatorPacks: async (): Promise<PromptPack[]> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Get packs
    const { data: packs, error: packsError } = await supabase
      .from('prompt_packs')
      .select('*')
      .eq('creator_id', creator.id)
      .order('created_at', { ascending: false });

    if (packsError) throw new Error(`Failed to fetch packs: ${packsError.message}`);

    if (!packs || packs.length === 0) {
      return [];
    }

    // Get all unique occasion IDs
    const occasionIds = [...new Set(packs.map((pack: any) => pack.occasion_id).filter(Boolean))];

    // Fetch occasions in one query
    let occasionsMap: Record<string, string> = {};
    if (occasionIds.length > 0) {
      const { data: occasions, error: occasionsError } = await supabase
        .from('occasions')
        .select('id, name')
        .in('id', occasionIds);

      if (!occasionsError && occasions) {
        // Create a map of occasion_id -> occasion_name
        occasionsMap = occasions.reduce((acc: Record<string, string>, occasion: any) => {
          acc[occasion.id] = occasion.name;
          return acc;
        }, {});
      }
    }

    // Format response and normalize gender
    return packs.map((pack: any) => {
      const normalizedGender = typeof pack.gender === 'string' && pack.gender.length > 0
        ? pack.gender.charAt(0).toUpperCase() + pack.gender.slice(1).toLowerCase()
        : pack.gender;

      return {
        id: pack.id,
        name: pack.name,
        occasion_id: pack.occasion_id,
        occasion_name: occasionsMap[pack.occasion_id] || 'Unknown',
        gender: normalizedGender,
        template_count: pack.template_count || 0,
        created_at: pack.created_at,
        description: pack.description || null,
      } as PromptPack;
    });
  },

  getPackDetails: async (packId: string): Promise<PromptPack> => {
    const packs = await api.getCreatorPacks();
    const pack = packs.find(p => p.id === packId);
    if (!pack) {
      throw new Error('Pack not found');
    }
    return pack;
  },

  createPack: async (data: {
    occasion_id: string;
    gender: 'Male' | 'Female';
    name: string;
    description?: string;
  }): Promise<PromptPack> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID and check approval
    const { data: creator } = await supabase
      .from('creators')
      .select('id, is_approved')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    if (!creator.is_approved) {
      throw new Error('Creator account not approved. Your account must be approved before creating packs.');
    }

    // Verify occasion exists
    const { data: occasion } = await supabase
      .from('occasions')
      .select('id, name')
      .eq('id', data.occasion_id)
      .single();

    if (!occasion) {
      throw new Error('Occasion not found');
    }

    // Create pack
    const insertData: any = {
      name: data.name,
      occasion_id: data.occasion_id,
      gender: data.gender.toLowerCase(),
      creator_id: creator.id,
      created_by: 'creator',
    };

    // Only include description if provided (column might not exist in some databases)
    if (data.description && data.description.trim()) {
      insertData.description = data.description.trim();
    }

    console.log('Creating pack with data:', {
      ...insertData,
      creator_id: creator.id,
      creator_approved: creator.is_approved,
    });

    const { data: pack, error } = await supabase
      .from('prompt_packs')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error('Pack creation error details:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
        insertData,
      });
      throw new Error(`Failed to create pack: ${error.message}${error.details ? ` (${error.details})` : ''}${error.hint ? ` Hint: ${error.hint}` : ''}`);
    }

    // Normalize gender
    const normalizedGender = typeof pack.gender === 'string' && pack.gender.length > 0
      ? pack.gender.charAt(0).toUpperCase() + pack.gender.slice(1).toLowerCase()
      : pack.gender;

    return {
      ...pack,
      occasion_name: occasion.name,
      gender: normalizedGender,
    } as PromptPack;
  },

  updatePack: async (packId: string, data: { name?: string; description?: string }): Promise<PromptPack> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Check ownership
    const { data: existingPack } = await supabase
      .from('prompt_packs')
      .select('creator_id')
      .eq('id', packId)
      .single();

    if (!existingPack || existingPack.creator_id !== creator.id) {
      throw new Error('Not authorized to update this pack');
    }

    // Update pack
    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;

    const { error } = await supabase
      .from('prompt_packs')
      .update(updateData)
      .eq('id', packId);

    if (error) throw new Error(`Failed to update pack: ${error.message}`);

    // Get updated pack
    return api.getPackDetails(packId);
  },

  deletePack: async (packId: string): Promise<void> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Check if pack has templates
    const { count: templateCount } = await supabase
      .from('prompt_templates')
      .select('id', { count: 'exact', head: true })
      .eq('prompt_pack_id', packId);

    if (templateCount && templateCount > 0) {
      throw new Error('Cannot delete pack with templates. Please delete all templates first.');
    }

    // Check ownership
    const { data: existingPack } = await supabase
      .from('prompt_packs')
      .select('creator_id')
      .eq('id', packId)
      .single();

    if (!existingPack || existingPack.creator_id !== creator.id) {
      throw new Error('Not authorized to delete this pack');
    }

    // Delete pack
    const { error } = await supabase
      .from('prompt_packs')
      .delete()
      .eq('id', packId);

    if (error) throw new Error(`Failed to delete pack: ${error.message}`);
  },

  // --- TEMPLATES ---
  getPackTemplates: async (packId: string): Promise<Template[]> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Verify pack ownership
    const { data: pack } = await supabase
      .from('prompt_packs')
      .select('creator_id')
      .eq('id', packId)
      .single();

    if (!pack || pack.creator_id !== creator.id) {
      throw new Error('Not authorized to view this pack');
    }

    // Get templates
    const { data: templates, error } = await supabase
      .from('prompt_templates')
      .select('*')
      .eq('prompt_pack_id', packId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch templates: ${error.message}`);

    // Normalize category and gender from lowercase to capitalized
    return (templates || []).map((t: any) => {
      const normalizedCategory = typeof t.category === 'string' && t.category.length > 0
        ? t.category.charAt(0).toUpperCase() + t.category.slice(1).toLowerCase()
        : t.category;
      const normalizedGender = typeof t.gender === 'string' && t.gender.length > 0
        ? t.gender.charAt(0).toUpperCase() + t.gender.slice(1).toLowerCase()
        : t.gender;

      return {
        ...t,
        category: normalizedCategory as 'Pack' | 'Trending',
        gender: normalizedGender as 'Male' | 'Female',
        sample_image_url: t.sample_image_url || t.image_url || '',
        // Normalize props - backend returns object, frontend expects array
        props: Array.isArray(t.props) ? t.props : (t.props ? [t.props] : []),
      };
    });
  },

  createTemplate: async (data: {
    prompt_pack_id: string;
    name: string;
    description?: string;
    base_prompt: string;
    props: string; // JSON string
    category: 'Pack' | 'Trending';
    gender: 'Male' | 'Female';
    image: File;
  }): Promise<Template> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID and check approval
    const { data: creator } = await supabase
      .from('creators')
      .select('id, is_approved')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    if (!creator.is_approved) {
      throw new Error('Creator account not approved. Your account must be approved before creating templates.');
    }

    // Verify pack ownership
    const { data: pack } = await supabase
      .from('prompt_packs')
      .select('creator_id, gender')
      .eq('id', data.prompt_pack_id)
      .single();

    if (!pack || pack.creator_id !== creator.id) {
      throw new Error('Not authorized to add template to this pack');
    }

    // Upload image to Supabase Storage
    const fileExt = data.image.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `template-images/${fileName}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('template-images')
      .upload(filePath, data.image, {
        contentType: data.image.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('template-images')
      .getPublicUrl(filePath);

    // Parse props
    let parsedProps = {};
    if (data.props) {
      try {
        parsedProps = JSON.parse(data.props);
      } catch {
        parsedProps = {};
      }
    }

    // Create template
    const { data: template, error } = await supabase
      .from('prompt_templates')
      .insert({
        name: data.name,
        description: data.description || null,
        base_prompt: data.base_prompt,
        props: parsedProps,
        category: data.category.toLowerCase(),
        gender: data.gender.toLowerCase(),
        sample_image_url: publicUrl,
        prompt_pack_id: data.prompt_pack_id,
        creator_id: creator.id,
        created_by: 'creator',
      })
      .select()
      .single();

    if (error) {
      // Delete uploaded image if template creation fails
      await supabase.storage.from('template-images').remove([filePath]);
      throw new Error(`Failed to create template: ${error.message}`);
    }

    // Update pack template count (if RPC function exists, otherwise manual update)
    try {
      await supabase.rpc('increment_template_count', { pack_id: data.prompt_pack_id });
    } catch {
      // If RPC doesn't exist, manually update count
      const { count } = await supabase
        .from('prompt_templates')
        .select('id', { count: 'exact', head: true })
        .eq('prompt_pack_id', data.prompt_pack_id);

      await supabase
        .from('prompt_packs')
        .update({ template_count: count || 0 })
        .eq('id', data.prompt_pack_id);
    }

    // Normalize response
    const normalizedCategory = typeof template.category === 'string' && template.category.length > 0
      ? template.category.charAt(0).toUpperCase() + template.category.slice(1).toLowerCase()
      : template.category;
    const normalizedGender = typeof template.gender === 'string' && template.gender.length > 0
      ? template.gender.charAt(0).toUpperCase() + template.gender.slice(1).toLowerCase()
      : template.gender;

    return {
      ...template,
      category: normalizedCategory as 'Pack' | 'Trending',
      gender: normalizedGender as 'Male' | 'Female',
      sample_image_url: publicUrl,
      props: Array.isArray(template.props) ? template.props : (template.props ? [template.props] : []),
    } as Template;
  },

  updateTemplate: async (
    templateId: string,
    data: {
      name?: string;
      description?: string;
      base_prompt?: string;
      props?: string;
      category?: 'Pack' | 'Trending';
      gender?: 'Male' | 'Female';
      image?: File;
    }
  ): Promise<Template> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Check ownership
    const { data: existingTemplate } = await supabase
      .from('prompt_templates')
      .select('creator_id, sample_image_url')
      .eq('id', templateId)
      .single();

    if (!existingTemplate || existingTemplate.creator_id !== creator.id) {
      throw new Error('Not authorized to update this template');
    }

    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.base_prompt) updateData.base_prompt = data.base_prompt;
    if (data.props) {
      try {
        updateData.props = JSON.parse(data.props);
      } catch {
        updateData.props = {};
      }
    }
    if (data.category) updateData.category = data.category.toLowerCase();
    if (data.gender) updateData.gender = data.gender.toLowerCase();

    // Handle image update if provided
    if (data.image) {
      const fileExt = data.image.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `template-images/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('template-images')
        .upload(filePath, data.image, {
          contentType: data.image.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Failed to upload image: ${uploadError.message}`);
      }

      // Delete old image (if exists)
      if (existingTemplate.sample_image_url) {
        try {
          // Extract file path from URL
          const urlParts = existingTemplate.sample_image_url.split('/');
          const oldFilePath = urlParts[urlParts.length - 1];
          await supabase.storage.from('template-images').remove([`template-images/${oldFilePath}`]);
        } catch {
          // Ignore errors when deleting old image
        }
      }

      // Get new public URL
      const { data: { publicUrl } } = supabase.storage
        .from('template-images')
        .getPublicUrl(filePath);

      updateData.sample_image_url = publicUrl;
    }

    // Update template
    const { data: template, error } = await supabase
      .from('prompt_templates')
      .update(updateData)
      .eq('id', templateId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update template: ${error.message}`);

    // Normalize response
    const normalizedCategory = typeof template.category === 'string' && template.category.length > 0
      ? template.category.charAt(0).toUpperCase() + template.category.slice(1).toLowerCase()
      : template.category;
    const normalizedGender = typeof template.gender === 'string' && template.gender.length > 0
      ? template.gender.charAt(0).toUpperCase() + template.gender.slice(1).toLowerCase()
      : template.gender;

    return {
      ...template,
      category: normalizedCategory as 'Pack' | 'Trending',
      gender: normalizedGender as 'Male' | 'Female',
      sample_image_url: template.sample_image_url || '',
      props: Array.isArray(template.props) ? template.props : (template.props ? [template.props] : []),
    } as Template;
  },

  deleteTemplate: async (templateId: string): Promise<void> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Get template to check ownership and get image URL
    const { data: template } = await supabase
      .from('prompt_templates')
      .select('creator_id, sample_image_url, prompt_pack_id')
      .eq('id', templateId)
      .single();

    if (!template || template.creator_id !== creator.id) {
      throw new Error('Not authorized to delete this template');
    }

    // Delete image from storage
    if (template.sample_image_url) {
      try {
        // Extract file path from URL
        const urlParts = template.sample_image_url.split('/');
        const filePath = urlParts[urlParts.length - 1];
        await supabase.storage.from('template-images').remove([`template-images/${filePath}`]);
      } catch {
        // Ignore errors when deleting image
      }
    }

    // Delete template
    const { error } = await supabase
      .from('prompt_templates')
      .delete()
      .eq('id', templateId);

    if (error) throw new Error(`Failed to delete template: ${error.message}`);

    // Decrement pack template count (if RPC function exists, otherwise manual update)
    try {
      await supabase.rpc('decrement_template_count', { pack_id: template.prompt_pack_id });
    } catch {
      // If RPC doesn't exist, manually update count
      const { count } = await supabase
        .from('prompt_templates')
        .select('id', { count: 'exact', head: true })
        .eq('prompt_pack_id', template.prompt_pack_id);

      await supabase
        .from('prompt_packs')
        .update({ template_count: count || 0 })
        .eq('id', template.prompt_pack_id);
    }
  },

  // --- PRINTER API ---
  // NOTE: To bypass Edge Function CORS issues, all printer operations below
  // use the Supabase client directly instead of calling /portal-printers.
  // RLS policies protect access, and we avoid any CORS problems completely.

  getPrinterProfile: async (): Promise<Printer | null> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('printers')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error) {
      // Handle "not found" cases
      if (error.code === 'PGRST116') return null; // Not found

      // Handle RLS blocking (406 Not Acceptable) or any access denied errors
      const errorStatus = (error as any).status || (error as any).statusCode;
      if (errorStatus === 406 || error.code === '42501' || error.message?.includes('406') || error.message?.includes('Not Acceptable')) {
        console.log('RLS blocked printer profile access - treating as profile not found');
        return null;
      }

      // For any other error, treat as "profile not found" to allow user to complete profile
      console.log('Error fetching printer profile - treating as profile not found:', error);
      return null;
    }

    return data as Printer;
  },

  // ============================================
  // PRINTER OPERATIONS - Using Supabase Client
  // ============================================

  getPrinterStats: async (): Promise<PrinterStats> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer ID
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    const printerId = printer.id;

    // Run stats queries in parallel
    const [totalResult, pendingResult, deliveredResult, revenueResult] = await Promise.all([
      supabase
        .from('wall_art_orders')
        .select('id', { count: 'exact', head: true })
        .eq('accepted_by_printer_id', printerId),
      supabase
        .from('wall_art_orders')
        .select('id', { count: 'exact', head: true })
        .eq('accepted_by_printer_id', printerId)
        .in('status', ['accepted', 'printed', 'shipped']),
      supabase
        .from('wall_art_orders')
        .select('id', { count: 'exact', head: true })
        .eq('accepted_by_printer_id', printerId)
        .eq('status', 'delivered'),
      supabase
        .from('wall_art_orders')
        .select('price_naira')
        .eq('accepted_by_printer_id', printerId)
        .eq('status', 'delivered'),
    ]);

    const revenueRows = (revenueResult.data || []) as { price_naira: number | null }[];
    const totalRevenue = revenueRows.reduce((sum, row) => sum + (row.price_naira || 0), 0);

    return {
      total_received: totalResult.count || 0,
      pending: pendingResult.count || 0,
      delivered: deliveredResult.count || 0,
      total_revenue_naira: totalRevenue,
    };
  },

  getPrinterJobs: async (): Promise<PrintJob[]> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer with cities served
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id, cities_served')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    const citiesServed: string[] = printer.cities_served || [];

    let query = supabase
      .from('wall_art_orders')
      .select('*')
      .is('accepted_by_printer_id', null) // Only unaccepted jobs
      .order('created_at', { ascending: false });

    // Removed database-level city filtering to handle case-insensitivity in memory
    // if (citiesServed.length > 0) {
    //   query = query.in('delivery_city', citiesServed);
    // }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching printer jobs:', error);
      throw new Error(`Failed to fetch printer jobs: ${error.message}`);
    }

    let jobs = (data || []) as any[];

    // Filter by cities OR states in memory to handle case-insensitivity
    if (citiesServed.length > 0) {
      const normalizedLocations = citiesServed.map(c => c.toLowerCase().trim());

      jobs = jobs.filter(job => {
        const jobCity = (job.delivery_city || '').toLowerCase().trim();
        const jobState = (job.delivery_state || '').toLowerCase().trim();

        // Check if any served location matches city or state (partial match allowed)
        return normalizedLocations.some(location => {
          const stateMatch = jobState.includes(location) || (location.length > 3 && location.includes(jobState));
          const cityMatch = jobCity.includes(location) || (location.length > 3 && location.includes(jobCity));
          return stateMatch || cityMatch;
        });
      });
    }

    return jobs.map((job) => ({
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
      can_accept: true,
      status: job.status || 'pending_acceptance',
      printed_at: job.printed_at || null,
      shipped_at: job.shipped_at || null,
      delivered_at: job.delivered_at || null,
    }));
  },

  getMyAcceptedJobs: async (): Promise<PrintJob[]> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer ID
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    const { data, error } = await supabase
      .from('wall_art_orders')
      .select('*')
      .eq('accepted_by_printer_id', printer.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching accepted jobs:', error);
      throw new Error(`Failed to fetch accepted jobs: ${error.message}`);
    }

    const jobs = (data || []) as any[];

    return jobs.map((job) => ({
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
    }));
  },

  acceptJob: async (jobId: string): Promise<{ success: boolean }> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer ID
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    const { error } = await supabase
      .from('wall_art_orders')
      .update({
        accepted_by_printer_id: printer.id,
        status: 'accepted',
        updated_at: new Date().toISOString(),
      })
      .eq('job_id', jobId)
      .is('accepted_by_printer_id', null);

    if (error) {
      console.error('Error accepting job:', error);
      throw new Error(`Failed to accept job: ${error.message}`);
    }

    return { success: true };
  },

  declineJob: async (jobId: string): Promise<{ success: boolean }> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer ID
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    // Get current declined list for this job
    const { data: job, error: jobError } = await supabase
      .from('wall_art_orders')
      .select('id, declined_by_printer_ids, status')
      .eq('job_id', jobId)
      .single();

    if (jobError || !job) {
      throw new Error('Job not found');
    }

    // Only allow declining pending jobs
    if (job.status !== 'pending_acceptance') {
      return { success: true };
    }

    const declinedIds: string[] = Array.isArray(job.declined_by_printer_ids)
      ? job.declined_by_printer_ids
      : [];

    if (declinedIds.includes(printer.id)) {
      return { success: true };
    }

    const updatedDeclinedIds = [...declinedIds, printer.id];

    const { error: updateError } = await supabase
      .from('wall_art_orders')
      .update({
        declined_by_printer_ids: updatedDeclinedIds,
        updated_at: new Date().toISOString(),
      })
      .eq('job_id', jobId);

    if (updateError) {
      console.error('Error declining job:', updateError);
      throw new Error(`Failed to decline job: ${updateError.message}`);
    }

    return { success: true };
  },

  updateJobStatus: async (
    jobId: string,
    status: 'printed' | 'shipped' | 'delivered' | 'cancelled',
    _notes?: string
  ): Promise<{ success: boolean }> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer ID
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (status === 'printed') {
      updateData.printed_at = new Date().toISOString();
    } else if (status === 'shipped') {
      updateData.shipped_at = new Date().toISOString();
    } else if (status === 'delivered') {
      updateData.delivered_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('wall_art_orders')
      .update(updateData)
      .eq('job_id', jobId)
      .eq('accepted_by_printer_id', printer.id);

    if (error) {
      console.error('Error updating job status:', error);
      throw new Error(`Failed to update job status: ${error.message}`);
    }

    return { success: true };
  },

  getPrinterSettings: async (): Promise<PrinterSettings> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer ID
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id, business_name, email, phone, cities_served, print_sizes, base_price_per_sqft, offers')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    return {
      business_name: printer.business_name,
      email: printer.email,
      phone: printer.phone,
      cities_served: printer.cities_served || [],
      print_sizes: printer.print_sizes || [],
      base_price_per_sqft: printer.base_price_per_sqft || 0,
      offers: printer.offers || '',
    };
  },

  updatePrinterSettings: async (settings: Partial<PrinterSettings>): Promise<{ success: boolean }> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get printer ID
    const { data: printer, error: printerError } = await supabase
      .from('printers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (printerError || !printer) {
      throw new Error('Printer profile not found');
    }

    const { error } = await supabase
      .from('printers')
      .update({
        business_name: settings.business_name,
        email: settings.email,
        phone: settings.phone,
        cities_served: settings.cities_served,
        print_sizes: settings.print_sizes,
        base_price_per_sqft: settings.base_price_per_sqft,
        offers: settings.offers,
        updated_at: new Date().toISOString(),
      })
      .eq('id', printer.id);

    if (error) {
      console.error('Error updating printer settings:', error);
      throw new Error(`Failed to update printer settings: ${error.message}`);
    }

    return { success: true };
  },

  getMarketingTemplates: async (): Promise<MarketingAdTemplate[]> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Get marketing templates
    const { data: templates, error } = await supabase
      .from('marketing_ad_templates')
      .select('*')
      .eq('creator_id', creator.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch marketing templates: ${error.message}`);

    return (templates || []) as MarketingAdTemplate[];
  },

  createMarketingTemplate: async (data: {
    name: string;
    description?: string;
    business_type: 'influencers' | 'fashion_models' | 'perfume_ad' | 'accessories';
    ad_type: string; // Required per new schema
    template_type: 'prompt' | 'image_to_image' | 'direct_video'; // Required per new schema
    generation_method: 'prompt' | 'image_to_image' | 'direct_video'; // Required per new schema
    base_prompt: string;
    category?: string;
    aspect_ratio: string; // Required per new schema
    requires_product_images?: boolean;
    max_product_images?: number;
    model_metadata?: string; // JSON string
    sample_image: File;
    model_image?: File;
  }): Promise<MarketingAdTemplate> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID and check approval
    const { data: creator } = await supabase
      .from('creators')
      .select('id, is_approved')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    if (!creator.is_approved) {
      throw new Error('Creator account not approved. Your account must be approved before creating marketing templates.');
    }

    // Upload sample image to Supabase Storage
    const sampleFileExt = data.sample_image.name.split('.').pop();
    const sampleFileName = `${Date.now()}-sample-${Math.random().toString(36).substring(7)}.${sampleFileExt}`;
    const sampleFilePath = `marketing-templates/creators/${creator.id}/${sampleFileName}`;

    const { data: sampleUploadData, error: sampleUploadError } = await supabase.storage
      .from('marketing-templates')
      .upload(sampleFilePath, data.sample_image, {
        cacheControl: '3600',
        upsert: false
      });

    if (sampleUploadError) {
      throw new Error(`Failed to upload sample image: ${sampleUploadError.message}`);
    }

    // Get public URL for sample image
    const { data: { publicUrl: sampleImageUrl } } = supabase.storage
      .from('marketing-templates')
      .getPublicUrl(sampleFilePath);

    // Upload model image if provided
    let modelImageUrl: string | null = null;
    if (data.model_image) {
      const modelFileExt = data.model_image.name.split('.').pop();
      const modelFileName = `${Date.now()}-model-${Math.random().toString(36).substring(7)}.${modelFileExt}`;
      const modelFilePath = `marketing-templates/creators/${creator.id}/${modelFileName}`;

      const { data: modelUploadData, error: modelUploadError } = await supabase.storage
        .from('marketing-templates')
        .upload(modelFilePath, data.model_image, {
          cacheControl: '3600',
          upsert: false
        });

      if (modelUploadError) {
        // Delete sample image if model upload fails
        await supabase.storage.from('marketing-templates').remove([sampleFilePath]);
        throw new Error(`Failed to upload model image: ${modelUploadError.message}`);
      }

      const { data: { publicUrl } } = supabase.storage
        .from('marketing-templates')
        .getPublicUrl(modelFilePath);
      modelImageUrl = publicUrl;
    }

    // Parse model metadata
    let parsedModelMetadata: any = null;
    if (data.model_metadata) {
      try {
        parsedModelMetadata = JSON.parse(data.model_metadata);
      } catch {
        parsedModelMetadata = null;
      }
    }

    // Create marketing ad template
    const { data: template, error: templateError } = await supabase
      .from('marketing_ad_templates')
      .insert({
        name: data.name,
        description: data.description || null,
        business_type: data.business_type,
        ad_type: data.ad_type,
        template_type: data.template_type,
        generation_method: data.generation_method,
        base_prompt: data.base_prompt,
        category: data.category || null,
        sample_image_url: sampleImageUrl,
        model_image_url: modelImageUrl,
        model_metadata: parsedModelMetadata,
        aspect_ratio: data.aspect_ratio,
        requires_product_images: data.requires_product_images ?? true,
        max_product_images: data.max_product_images ?? 3,
        creator_id: creator.id,
        created_by: 'creator',
        is_active: false, // Not active until admin approves
      })
      .select()
      .single();

    if (templateError) {
      // Delete uploaded images if template creation fails
      await supabase.storage.from('marketing-templates').remove([sampleFilePath]);
      if (modelImageUrl) {
        const modelFilePath = modelImageUrl.split('/').pop();
        if (modelFilePath) {
          await supabase.storage.from('marketing-templates').remove([`marketing-templates/creators/${creator.id}/${modelFilePath}`]);
        }
      }
      throw new Error(`Failed to create marketing template: ${templateError.message}`);
    }

    return template as MarketingAdTemplate;
  },

  updateMarketingTemplate: async (
    templateId: string,
    data: {
      name?: string;
      description?: string;
      ad_type?: string;
      template_type?: 'prompt' | 'image_to_image' | 'direct_video';
      generation_method?: 'prompt' | 'image_to_image' | 'direct_video';
      base_prompt?: string;
      category?: string;
      aspect_ratio?: string;
      requires_product_images?: boolean;
      max_product_images?: number;
      model_metadata?: string; // JSON string
      sample_image?: File;
      model_image?: File;
    }
  ): Promise<MarketingAdTemplate> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Check ownership
    const { data: existingTemplate } = await supabase
      .from('marketing_ad_templates')
      .select('creator_id, sample_image_url, model_image_url')
      .eq('id', templateId)
      .single();

    if (!existingTemplate || existingTemplate.creator_id !== creator.id) {
      throw new Error('Not authorized to update this template');
    }

    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.ad_type) updateData.ad_type = data.ad_type;
    if (data.template_type) updateData.template_type = data.template_type;
    if (data.generation_method) updateData.generation_method = data.generation_method;
    if (data.base_prompt) updateData.base_prompt = data.base_prompt;
    if (data.category) updateData.category = data.category;
    if (data.aspect_ratio) updateData.aspect_ratio = data.aspect_ratio;
    if (data.requires_product_images !== undefined) {
      updateData.requires_product_images = data.requires_product_images;
    }
    if (data.max_product_images) updateData.max_product_images = data.max_product_images;

    // Parse model metadata if provided
    if (data.model_metadata) {
      try {
        updateData.model_metadata = JSON.parse(data.model_metadata);
      } catch {
        updateData.model_metadata = null;
      }
    }

    // Handle sample image update if provided
    if (data.sample_image) {
      const fileExt = data.sample_image.name.split('.').pop();
      const fileName = `${Date.now()}-sample-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `marketing-templates/creators/${creator.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('marketing-templates')
        .upload(filePath, data.sample_image, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Failed to upload sample image: ${uploadError.message}`);
      }

      // Delete old sample image (if exists)
      if (existingTemplate.sample_image_url) {
        try {
          // Extract file path from URL
          const urlParts = existingTemplate.sample_image_url.split('/');
          const fileName = urlParts[urlParts.length - 1];
          await supabase.storage.from('marketing-templates').remove([`marketing-templates/creators/${creator.id}/${fileName}`]);
        } catch {
          // Ignore errors when deleting old image
        }
      }

      // Get new public URL
      const { data: { publicUrl } } = supabase.storage
        .from('marketing-templates')
        .getPublicUrl(filePath);

      updateData.sample_image_url = publicUrl;
    }

    // Handle model image update if provided
    if (data.model_image) {
      const fileExt = data.model_image.name.split('.').pop();
      const fileName = `${Date.now()}-model-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `marketing-templates/creators/${creator.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('marketing-templates')
        .upload(filePath, data.model_image, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Failed to upload model image: ${uploadError.message}`);
      }

      // Delete old model image (if exists)
      if (existingTemplate.model_image_url) {
        try {
          // Extract file path from URL
          const urlParts = existingTemplate.model_image_url.split('/');
          const fileName = urlParts[urlParts.length - 1];
          await supabase.storage.from('marketing-templates').remove([`marketing-templates/creators/${creator.id}/${fileName}`]);
        } catch {
          // Ignore errors when deleting old image
        }
      }

      // Get new public URL
      const { data: { publicUrl } } = supabase.storage
        .from('marketing-templates')
        .getPublicUrl(filePath);

      updateData.model_image_url = publicUrl;
    }

    // Update template
    const { data: template, error } = await supabase
      .from('marketing_ad_templates')
      .update(updateData)
      .eq('id', templateId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update marketing template: ${error.message}`);

    return template as MarketingAdTemplate;
  },

  deleteMarketingTemplate: async (templateId: string): Promise<void> => {
    const { supabase } = await import('./supabase');
    if (!supabase) throw new Error('Supabase not initialized');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get creator ID
    const { data: creator } = await supabase
      .from('creators')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!creator) {
      throw new Error('Creator profile not found');
    }

    // Get template to check ownership and get image URLs
    const { data: template } = await supabase
      .from('marketing_ad_templates')
      .select('creator_id, sample_image_url, model_image_url')
      .eq('id', templateId)
      .single();

    if (!template || template.creator_id !== creator.id) {
      throw new Error('Not authorized to delete this template');
    }

    // Delete images from storage
    if (template.sample_image_url) {
      try {
        const urlParts = template.sample_image_url.split('/');
        const fileName = urlParts[urlParts.length - 1];
        await supabase.storage.from('marketing-templates').remove([`marketing-templates/creators/${creator.id}/${fileName}`]);
      } catch {
        // Ignore errors when deleting image
      }
    }

    if (template.model_image_url) {
      try {
        const urlParts = template.model_image_url.split('/');
        const fileName = urlParts[urlParts.length - 1];
        await supabase.storage.from('marketing-templates').remove([`marketing-templates/creators/${creator.id}/${fileName}`]);
      } catch {
        // Ignore errors when deleting image
      }
    }

    // Delete template
    const { error } = await supabase
      .from('marketing_ad_templates')
      .delete()
      .eq('id', templateId);

    if (error) throw new Error(`Failed to delete marketing template: ${error.message}`);
  },
};

