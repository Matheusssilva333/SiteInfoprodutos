export const API_BASE_URL = 'http://localhost:5000/api';

export interface AccessInfo {
  has_access: boolean;
  status: 'trial' | 'active' | 'expired';
  requires_payment: boolean;
  trial_active: boolean;
  trial_ends_at: string | null;
  trial_days_remaining: number;
  trial_hours_remaining?: number;
  subscription_active: boolean;
  subscription_ends_at: string | null;
  subscription_days_remaining: number;
  current_plan: string | null;
  message: string;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  created_at: string;
  trial_ends_at: string;
  subscription_status: 'trial' | 'active' | 'expired';
  subscription_ends_at: string | null;
  current_plan: string | null;
  access: AccessInfo;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: UserProfile;
  seller_name: string;
  site_name: string;
}

export interface ContentChapter {
  title: string;
  summary: string;
  duration?: string;
}

export interface ContentItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  content_type: 'ebook' | 'videoaula';
  category: string;
  level: string;
  author: string;
  cover_gradient: string;
  duration_or_pages: string;
  is_featured: boolean;
  chapters_count: number;
  chapters?: ContentChapter[];
  video_url?: string | null;
  ebook_filename?: string | null;
  download_url?: string | null;
}

export interface Plan {
  code: 'mensal' | 'trimestral' | 'anual';
  name: string;
  price: number;
  duration_days: number;
  billing_label: string;
  badge: string;
  savings?: string;
  features: string[];
}

export interface MetaResponse {
  site_name: string;
  seller_name: string;
  trial_days: number;
  mp_sandbox_mode: boolean;
  mp_public_key_configured: boolean;
  plans: Plan[];
}

export interface PaymentRecord {
  id: number;
  plan_code: string;
  plan_name: string;
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  provider: string;
  seller_name: string;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  external_reference: string;
  init_point: string | null;
  is_sandbox: boolean;
  period_days: number;
  created_at: string;
  approved_at: string | null;
}

export interface CreatePreferenceResponse {
  payment: PaymentRecord;
  preference_id: string;
  init_point: string;
  sandbox_init_point: string;
  is_sandbox: boolean;
  mode: string;
  seller_name: string;
  site_name: string;
}
