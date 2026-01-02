/**
 * Supabase Database Service
 * Direct database access using Supabase Client
 * No Edge Functions needed for most operations!
 */

import { supabase } from './supabase';
import type { PrintJob, Printer, PrinterStats, PrinterSettings } from '../types';

if (!supabase) {
  throw new Error('Supabase client not initialized. Check your environment variables.');
}

// ============================================
// PRINTER OPERATIONS
// ============================================

/**
 * Get available print jobs for printer
 */
export async function getPrinterJobs(citiesServed: string[] = []): Promise<PrintJob[]> {
  let query = supabase!
    .from('wall_art_orders')
    .select(`
      id,
      job_id,
      artwork_name,
      frame_size,
      price_naira,
      preview_image_url,
      upscaled_image_url,
      delivery_city,
      delivery_address,
      delivery_state,
      created_at,
      status,
      printed_at,
      shipped_at,
      delivered_at,
      accepted_by_printer_id
    `)
    .is('accepted_by_printer_id', null) // Only unaccepted jobs
    .order('created_at', { ascending: false });

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching printer jobs:', error);
    throw new Error(`Failed to fetch jobs: ${error.message}`);
  }

  let jobs = (data || []) as any[];

  // Filter by cities OR states in memory to handle case-insensitivity and state matching
  if (citiesServed.length > 0) {
    const normalizedLocations = citiesServed.map(c => c.toLowerCase().trim());

    jobs = jobs.filter(job => {
      const jobCity = (job.delivery_city || '').toLowerCase().trim();
      const jobState = (job.delivery_state || '').toLowerCase().trim();

      return normalizedLocations.some(location => {
        const stateMatch = jobState.includes(location) || location.includes(jobState);
        const cityMatch = jobCity.includes(location) || location.includes(jobCity);
        return stateMatch || cityMatch;
      });
    });
  }

  // Transform to PrintJob format
  return jobs.map((order: any) => ({
    id: order.id,
    job_id: order.job_id,
    artwork_name: order.artwork_name || 'Untitled Artwork',
    frame_size: order.frame_size,
    price_naira: order.price_naira || 0,
    preview_image_url: order.preview_image_url || '',
    upscaled_image_url: order.upscaled_image_url || order.preview_image_url || '',
    delivery_city: order.delivery_city || '',
    delivery_address: order.delivery_address || '',
    delivery_state: order.delivery_state,
    created_at: order.created_at,
    can_accept: true,
    status: order.status,
    printed_at: order.printed_at,
    shipped_at: order.shipped_at,
    delivered_at: order.delivered_at,
  }));
}

/**
 * Get jobs accepted by current printer
 */
export async function getMyAcceptedJobs(printerId: string): Promise<PrintJob[]> {
  const { data, error } = await supabase!
    .from('wall_art_orders')
    .select(`
      id,
      job_id,
      artwork_name,
      frame_size,
      price_naira,
      preview_image_url,
      upscaled_image_url,
      delivery_city,
      delivery_address,
      delivery_state,
      created_at,
      status,
      printed_at,
      shipped_at,
      delivered_at
    `)
    .eq('accepted_by_printer_id', printerId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching accepted jobs:', error);
    throw new Error(`Failed to fetch accepted jobs: ${error.message}`);
  }

  return (data || []).map((order: any) => ({
    id: order.id,
    job_id: order.job_id,
    artwork_name: order.artwork_name || 'Untitled Artwork',
    frame_size: order.frame_size,
    price_naira: order.price_naira || 0,
    preview_image_url: order.preview_image_url || '',
    upscaled_image_url: order.upscaled_image_url || order.preview_image_url || '',
    delivery_city: order.delivery_city || '',
    delivery_address: order.delivery_address || '',
    delivery_state: order.delivery_state,
    created_at: order.created_at,
    can_accept: false,
    status: order.status || 'accepted',
    printed_at: order.printed_at,
    shipped_at: order.shipped_at,
    delivered_at: order.delivered_at,
  }));
}

/**
 * Accept a job
 */
export async function acceptJob(jobId: string, printerId: string): Promise<{ success: boolean }> {
  const { error } = await supabase!
    .from('wall_art_orders')
    .update({
      accepted_by_printer_id: printerId,
      status: 'accepted',
      updated_at: new Date().toISOString(),
    })
    .eq('job_id', jobId)
    .is('accepted_by_printer_id', null); // Only if not already accepted

  if (error) {
    console.error('Error accepting job:', error);
    throw new Error(`Failed to accept job: ${error.message}`);
  }

  // TODO: Sync status to main app (can be done via Edge Function or directly)

  return { success: true };
}

/**
 * Update job status
 */
export async function updateJobStatus(
  jobId: string,
  status: 'printed' | 'shipped' | 'delivered' | 'cancelled',
  printerId: string
): Promise<{ success: boolean }> {
  const updateData: any = {
    status,
    updated_at: new Date().toISOString(),
  };

  // Set timestamp based on status
  if (status === 'printed') {
    updateData.printed_at = new Date().toISOString();
  } else if (status === 'shipped') {
    updateData.shipped_at = new Date().toISOString();
  } else if (status === 'delivered') {
    updateData.delivered_at = new Date().toISOString();
  }

  const { error } = await supabase!
    .from('wall_art_orders')
    .update(updateData)
    .eq('job_id', jobId)
    .eq('accepted_by_printer_id', printerId); // Ensure printer owns this job

  if (error) {
    console.error('Error updating job status:', error);
    throw new Error(`Failed to update job status: ${error.message}`);
  }

  // TODO: Sync status to main app (can be done via Edge Function or directly)

  return { success: true };
}

/**
 * Get printer stats
 */
export async function getPrinterStats(printerId: string): Promise<PrinterStats> {
  const [totalResult, pendingResult, deliveredResult, revenueResult] = await Promise.all([
    // Total received
    supabase!
      .from('wall_art_orders')
      .select('id', { count: 'exact', head: true })
      .eq('accepted_by_printer_id', printerId),
    // Pending
    supabase!
      .from('wall_art_orders')
      .select('id', { count: 'exact', head: true })
      .eq('accepted_by_printer_id', printerId)
      .in('status', ['accepted', 'printed', 'shipped']),
    // Delivered
    supabase!
      .from('wall_art_orders')
      .select('id', { count: 'exact', head: true })
      .eq('accepted_by_printer_id', printerId)
      .eq('status', 'delivered'),
    // Total revenue
    supabase!
      .from('wall_art_orders')
      .select('price_naira')
      .eq('accepted_by_printer_id', printerId)
      .eq('status', 'delivered'),
  ]);

  const totalRevenue = (revenueResult.data || []).reduce((sum, order) => sum + (order.price_naira || 0), 0);

  return {
    total_received: totalResult.count || 0,
    pending: pendingResult.count || 0,
    delivered: deliveredResult.count || 0,
    total_revenue_naira: totalRevenue,
  };
}

/**
 * Get printer settings
 */
export async function getPrinterSettings(printerId: string): Promise<PrinterSettings> {
  const { data, error } = await supabase!
    .from('printers')
    .select('business_name, email, phone, cities_served, print_sizes, base_price_per_sqft, offers')
    .eq('id', printerId)
    .single();

  if (error) {
    console.error('Error fetching printer settings:', error);
    throw new Error(`Failed to fetch settings: ${error.message}`);
  }

  return {
    business_name: data.business_name || '',
    email: data.email || '',
    phone: data.phone || '',
    cities_served: data?.cities_served || [],
    print_sizes: data?.print_sizes || [],
    base_price_per_sqft: data?.base_price_per_sqft || 0,
    offers: data?.offers || '',
  };
}

/**
 * Update printer settings
 */
export async function updatePrinterSettings(
  printerId: string,
  settings: Partial<PrinterSettings>
): Promise<{ success: boolean }> {
  const { error } = await supabase!
    .from('printers')
    .update({
      cities_served: settings.cities_served,
      print_sizes: settings.print_sizes,
      base_price_per_sqft: settings.base_price_per_sqft,
      offers: settings.offers,
      updated_at: new Date().toISOString(),
    })
    .eq('id', printerId);

  if (error) {
    console.error('Error updating printer settings:', error);
    throw new Error(`Failed to update settings: ${error.message}`);
  }

  return { success: true };
}

/**
 * Get printer profile
 */
export async function getPrinterProfile(userId: string): Promise<Printer | null> {
  const { data, error } = await supabase!
    .from('printers')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No printer found
      return null;
    }
    console.error('Error fetching printer profile:', error);
    throw new Error(`Failed to fetch printer profile: ${error.message}`);
  }

  return data as Printer;
}

/**
 * DEBUG: Get all orders without filters
 */
export async function debugGetAllOrders(): Promise<any[]> {
  const { data, error } = await supabase!
    .from('wall_art_orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error fetching debug orders:', error);
    return [];
  }

  return data || [];
}

