export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

// --- Creator Types ---

export interface Creator {
  id: string;
  name: string;
  email: string;
  bio?: string | null;
  website?: string | null; // Backend returns "website" not "website_url"
  website_url?: string | null; // Keep for backward compatibility
  approval_status: ApprovalStatus;
  is_approved: boolean;
  created_at: string;
}

export interface Stats {
  total_packs: number;
  total_templates: number;
  total_usage: number;
  account_status: ApprovalStatus;
}

export interface Occasion {
  id: string;
  name: string;
  description?: string | null; // Backend may include this
}

export interface PromptPack {
  id: string;
  name: string;
  occasion_id: string;
  occasion_name: string;
  gender: 'Male' | 'Female' | 'male' | 'female' | 'unisex'; // Backend uses lowercase
  template_count: number;
  created_at: string;
  description?: string | null;
  status?: 'Active' | 'Pending Approval'; // Optional, not always returned by backend
}

export type TemplateCategory = 'Pack' | 'Trending';
export type Gender = 'Male' | 'Female';

export interface Template {
  id: string;
  name: string;
  category: TemplateCategory | 'pack' | 'trending'; // Backend uses lowercase
  gender: Gender | 'male' | 'female' | 'unisex'; // Backend uses lowercase
  sample_image_url: string;
  created_at: string;
  base_prompt: string;
  description?: string | null;
  props?: Record<string, any> | Record<string, any>[]; // Backend returns object, not array
  prompt_pack_id: string;
}

// --- Printer Types ---

export interface Printer {
    id: string;
    user_id: string;
    business_name: string;
    email: string;
    phone?: string;
    approval_status: ApprovalStatus;
    is_active: boolean;
    is_approved: boolean;
    created_at: string;
}

export interface PrinterSettings {
    business_name: string;
    email: string;
    phone: string;
    cities_served: string[];
    print_sizes: string[];
    base_price_per_sqft: number;
    offers: string;
}

export interface PrinterStats {
    total_received: number;
    pending: number;
    delivered: number;
    total_revenue_naira: number;
}

export interface PrintJob {
    id: string;
    job_id: string;
    artwork_name: string;
    frame_size: string | null;
    price_naira: number;
    preview_image_url: string;
    upscaled_image_url: string; // Backend provides this
    delivery_city: string;
    delivery_address: string; // Backend provides this
    delivery_state: string | null;
    created_at: string;
    can_accept: boolean;
    status?: 'pending_acceptance' | 'accepted' | 'printed' | 'shipped' | 'delivered' | 'cancelled';
    printed_at?: string;
    shipped_at?: string;
    delivered_at?: string;
}

// --- Marketing Ad Template Types ---

export interface MarketingAdTemplate {
    id: string;
    name: string;
    description?: string | null;
    business_type: 'influencers' | 'fashion_models' | 'perfume_ad' | 'accessories';
    ad_type?: 'ai_influencer' | 'product_promo' | 'unboxing_demo' | 'poster_graphic' | 'ugc_style' | 'fashion_showcase' | null;
    template_type?: 'prompt' | 'image_to_image' | 'direct_video';
    generation_method?: 'prompt' | 'image_to_image' | 'direct_video';
    base_prompt: string;
    category?: string | null;
    sample_image_url: string;
    model_image_url?: string | null;
    model_metadata?: {
        gender?: string;
        age_range?: string;
        race?: string;
        body_type?: string;
    } | null;
    aspect_ratio?: string;
    requires_product_images?: boolean;
    max_product_images?: number;
    creator_id?: string;
    created_by?: 'admin' | 'creator';
    is_active: boolean;
    created_at: string;
    updated_at?: string;
}
