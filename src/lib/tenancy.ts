import { User } from '@supabase/supabase-js';
import { ClinicTenant, ClinicSignUpData, SubscriptionPlan, Staff, ClinicSettings } from './types';
import { saveClinicSettings, getClinicSettings } from './clinicSettings';
import { supabase } from './supabase';
import { parseClinicBranding } from '../components/ClinicBadgeIcon';

const TENANTS_STORAGE_KEY = 'clinsyst_tenants';
const ACTIVE_CLINIC_STORAGE_KEY = 'clinsyst_active_clinic_id';
const LEGACY_CREDENTIALS_STORAGE_KEY = 'clinsyst_tenant_credentials';
export const CLINIC_TENANT_EVENT = 'clinsyst-tenant-changed';

export interface PlanSpec {
  name: string;
  max_seats: number;
  max_sessions: number;
  price: string;
  annual_price: string;
  badge?: string;
  highlight?: string;
  description: string;
}

export const PLAN_SPECS: Record<SubscriptionPlan, PlanSpec> = {
  starter: {
    name: 'Solo Practice (Starter)',
    max_seats: 2,
    max_sessions: 2,
    price: 'Rs. 1,799 / mo',
    annual_price: 'Rs. 1,499 / mo',
    badge: 'Save 25%',
    highlight: '25% cheaper than jDent',
    description: 'Perfect for solo dentists. Full EMR, dental charts, scheduling & billing.',
  },
  pro: {
    name: 'Clinic Pro (Growth)',
    max_seats: 5,
    max_sessions: 5,
    price: 'Rs. 3,499 / mo',
    annual_price: 'Rs. 2,899 / mo',
    badge: 'Popular',
    highlight: 'Best for 2-3 Chairs',
    description: 'Multi-doctor clinic management, stock expiry alerts, & revenue analytics.',
  },
  enterprise: {
    name: 'Hospital Enterprise',
    max_seats: 25,
    max_sessions: 25,
    price: 'Rs. 5,999 / mo',
    annual_price: 'Rs. 4,999 / mo',
    badge: 'Multi-Branch',
    highlight: 'Unlimited Scaling',
    description: 'Clinic chains, multi-branch switching, granular RBAC & priority support.',
  },
};

// Default seed clinic
export const DEFAULT_CLINIC_TENANT: ClinicTenant = {
  id: 'clinic-dentivista-01',
  name: 'Dentivista',
  slug: 'dentivista',
  plan: 'pro',
  max_seats: 5,
  max_concurrent_sessions: 5,
  owner_name: 'Dr. Sarah Tariq',
  owner_email: '',
  phone: '',
  address: '',
  tagline: 'Dental & Aesthetics',
  logo_url: '',
  tax_number: '',
  tooth_notation: 'fdi',
  timezone: 'Asia/Dubai',
  tax_rate: 5,
  tax_label: 'VAT (5%)',
  currency_symbol: 'AED ',
  status: 'active',
  trial_ends_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
  created_at: new Date().toISOString(),
};

/**
 * Retrieve all registered clinics from storage
 */
export function getAllClinics(): ClinicTenant[] {
  try {
    const raw = localStorage.getItem(TENANTS_STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw) as ClinicTenant[];
      if (Array.isArray(list) && list.length > 0) {
        return list;
      }
    }
  } catch (err) {
    console.error('Failed to parse tenants:', err);
  }
  // Initialize with default
  const initial = [DEFAULT_CLINIC_TENANT];
  saveAllClinics(initial);
  return initial;
}

export function saveAllClinics(clinics: ClinicTenant[]): void {
  try {
    localStorage.setItem(TENANTS_STORAGE_KEY, JSON.stringify(clinics));
  } catch (err) {
    console.error('Failed to save tenants:', err);
  }
}

/**
 * Get active clinic tenant
 */
export function getActiveClinic(): ClinicTenant {
  const all = getAllClinics();
  const activeId = localStorage.getItem(ACTIVE_CLINIC_STORAGE_KEY);
  if (activeId) {
    const found = all.find(c => c.id === activeId);
    if (found) return found;
  }
  return all[0] || DEFAULT_CLINIC_TENANT;
}

/**
 * Update clinic tenant branding and identity profile.
 * Synchronizes local tenancy store, Supabase remote clinics table, and dispatches clinic update events.
 */
export async function updateClinicTenantProfile(
  clinicId: string,
  profile: {
    name: string;
    tagline?: string | null;
    logo_url?: string | null;
    address?: string | null;
    phone?: string | null;
    owner_email?: string | null;
    website?: string | null;
    tax_number?: string | null;
    badge_icon?: string | null;
    tooth_notation?: 'fdi' | 'universal' | null;
    timezone?: string | null;
    tax_rate?: number | null;
    tax_label?: string | null;
    currency_symbol?: string | null;
  }
): Promise<ClinicTenant> {
  const all = getAllClinics();
  const idx = all.findIndex(c => c.id === clinicId);
  const current = idx !== -1 ? all[idx] : getActiveClinic();

  const rawBadge = profile.badge_icon !== undefined && profile.badge_icon !== null ? profile.badge_icon : (current.badge_icon || 'stethoscope');
  const branding = parseClinicBranding(profile.logo_url, rawBadge);

  const updated: ClinicTenant = {
    ...current,
    name: profile.name.trim(),
    tagline: profile.tagline !== undefined && profile.tagline !== null ? profile.tagline.trim() : (profile.tagline === null ? '' : current.tagline),
    logo_url: branding.isCustomLogo ? branding.logoUrl : `badge:${branding.badgeIcon}`,
    badge_icon: branding.badgeIcon,
    address: profile.address !== undefined && profile.address !== null ? profile.address.trim() : (profile.address === null ? '' : current.address),
    phone: profile.phone !== undefined && profile.phone !== null ? profile.phone.trim() : (profile.phone === null ? '' : current.phone),
    owner_email: profile.owner_email !== undefined && profile.owner_email !== null ? profile.owner_email.trim() : (profile.owner_email === null ? '' : current.owner_email),
    tax_number: profile.tax_number !== undefined ? profile.tax_number : current.tax_number,
    tooth_notation: profile.tooth_notation !== undefined ? profile.tooth_notation : current.tooth_notation,
    timezone: profile.timezone !== undefined ? profile.timezone : current.timezone,
    tax_rate: profile.tax_rate !== undefined ? profile.tax_rate : current.tax_rate,
    tax_label: profile.tax_label !== undefined ? profile.tax_label : current.tax_label,
    currency_symbol: profile.currency_symbol !== undefined ? profile.currency_symbol : current.currency_symbol,
  };

  if (idx !== -1) {
    all[idx] = updated;
  } else {
    all.push(updated);
  }
  saveAllClinics(all);

  // Synchronize clinicSettings storage
  saveClinicSettings({
    clinic_name: updated.name,
    tagline: updated.tagline || '',
    logo_url: branding.isCustomLogo ? branding.logoUrl : '',
    badge_icon: branding.badgeIcon,
    address: updated.address || '',
    phone: updated.phone || '',
    email: updated.owner_email || '',
    ...(profile.website !== undefined ? { website: profile.website || '' } : {}),
    ...(profile.tax_number !== undefined ? { tax_number: profile.tax_number || '' } : {}),
    ...(profile.tooth_notation !== undefined ? { tooth_notation: profile.tooth_notation || 'fdi' } : {}),
    ...(profile.timezone !== undefined ? { timezone: profile.timezone || 'Asia/Dubai' } : {}),
    ...(profile.tax_rate !== undefined ? { tax_rate: profile.tax_rate ?? 5 } : {}),
    ...(profile.tax_label !== undefined ? { tax_label: profile.tax_label || 'VAT (5%)' } : {}),
    ...(profile.currency_symbol !== undefined ? { currency_symbol: profile.currency_symbol || 'AED ' } : {}),
  }, clinicId);

  // Sync with Supabase clinics table
  try {
    const dbUpdate: any = {
      name: updated.name,
      tagline: updated.tagline,
      address: updated.address,
      phone: updated.phone,
      owner_email: updated.owner_email,
      logo_url: updated.logo_url,
      tax_number: updated.tax_number !== undefined ? updated.tax_number : null,
      tooth_notation: updated.tooth_notation || 'fdi',
      timezone: updated.timezone || 'Asia/Dubai',
      tax_rate: typeof updated.tax_rate === 'number' ? updated.tax_rate : 5,
      tax_label: updated.tax_label || 'VAT (5%)',
      currency_symbol: updated.currency_symbol || 'AED ',
    };
    const { error } = await supabase
      .from('clinics')
      .update(dbUpdate)
      .eq('id', clinicId);

    if (error) {
      console.warn('Supabase clinic tenant profile update notice:', error.message);
    }
  } catch (err) {
    console.warn('Supabase clinic profile sync notice:', err);
  }

  // Ensure active clinic key points to this clinic
  localStorage.setItem(ACTIVE_CLINIC_STORAGE_KEY, updated.id);

  window.dispatchEvent(new CustomEvent(CLINIC_TENANT_EVENT, { detail: updated }));
  return updated;
}

/**
 * Switch active clinic tenant
 */
export function setActiveClinic(clinicId: string): ClinicTenant {
  const all = getAllClinics();
  let found = all.find(c => c.id === clinicId);
  if (!found && clinicId) {
    found = {
      ...DEFAULT_CLINIC_TENANT,
      id: clinicId,
      name: 'Loading Clinic...',
      slug: clinicId,
      owner_name: '',
      owner_email: '',
      phone: '',
      address: '',
      tagline: '',
      status: 'active',
      created_at: new Date().toISOString(),
    };
    all.push(found);
    saveAllClinics(all);
  }
  if (!found) {
    found = all[0] || DEFAULT_CLINIC_TENANT;
  }
  if (found) {
    localStorage.setItem(ACTIVE_CLINIC_STORAGE_KEY, found.id);
    const existing = getClinicSettings(found.id);

    // Synchronize clinic settings with this tenant's real identity from database
    const settings: ClinicSettings = {
      ...existing,
      clinic_name: found.name,
      tagline: found.tagline !== undefined && found.tagline !== null ? found.tagline : '',
      logo_url: found.logo_url || '',
      address: found.address || '',
      email: found.owner_email || '',
      phone: found.phone || '',
      tooth_notation: (found.tooth_notation as any) || existing.tooth_notation || 'fdi',
      timezone: found.timezone || existing.timezone || 'Asia/Dubai',
      currency_symbol: found.currency_symbol || existing.currency_symbol || 'AED ',
      tax_rate: typeof found.tax_rate === 'number' ? found.tax_rate : (typeof existing.tax_rate === 'number' ? existing.tax_rate : 5),
      tax_label: found.tax_label || existing.tax_label || 'VAT (5%)',
      tax_number: found.tax_number !== undefined && found.tax_number !== null ? found.tax_number : (existing.tax_number || ''),
    };
    saveClinicSettings(settings, found.id);
    window.dispatchEvent(new CustomEvent(CLINIC_TENANT_EVENT, { detail: found }));
  }
  return found;
}


const TENANT_STAFF_STORAGE_KEY = 'clinsyst_tenant_staff';

/**
 * Earlier versions kept login details in the browser. Supabase Auth is the only sign-in path now.
 */
export function removeLegacyStoredCredentials(): void {
  try {
    localStorage.removeItem(LEGACY_CREDENTIALS_STORAGE_KEY);
    localStorage.removeItem('clinsyst_active_staff_session');
  } catch {}
}

/**
 * Retrieve all locally registered staff members across clinics
 */
export function getAllStoredStaff(): Staff[] {
  try {
    const raw = localStorage.getItem(TENANT_STAFF_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Save full list of tenant staff to local storage
 */
export function saveAllStoredStaff(staffList: Staff[]): void {
  try {
    localStorage.setItem(TENANT_STAFF_STORAGE_KEY, JSON.stringify(staffList));
  } catch (e) {
    console.error('Failed to save tenant staff list:', e);
  }
}

/**
 * Get staff members belonging to a specific clinic ID
 */
export function getTenantStaff(clinicId?: string): Staff[] {
  const all = getAllStoredStaff();
  if (!clinicId) return all;
  return all.filter(s => s.clinic_id === clinicId);
}

/**
 * Save or update a single staff member in local multi-tenant store
 */
export function saveTenantStaff(staff: Staff): void {
  const all = getAllStoredStaff();
  const idx = all.findIndex(
    s => s.id === staff.id || (s.email.toLowerCase() === staff.email.toLowerCase() && s.clinic_id === staff.clinic_id)
  );
  if (idx !== -1) {
    all[idx] = { ...all[idx], ...staff };
  } else {
    all.push(staff);
  }
  saveAllStoredStaff(all);
}

/**
 * Load the signed-in user's staff record.
 * For an owner's first sign-in, this also creates the clinic from their sign-up details.
 * Returns null when the account isn't linked to a clinic.
 */
export async function loadStaffForUser(user: User): Promise<Staff | null> {
  const findStaff = async (): Promise<Staff | null> => {
    const { data, error } = await supabase.from('staff').select('*').eq('user_id', user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return data as Staff | null;
  };

  const existing = await findStaff();
  if (existing) return existing;

  if (!user.user_metadata?.clinic_name || !user.user_metadata?.owner_name) return null;

  const { error } = await supabase.rpc('register_my_clinic');
  if (error) {
    if (error.code === 'P0002') return null;
    throw new Error(error.message);
  }
  return findStaff();
}

/**
 * Sign up a clinic owner and create their clinic.
 * When email confirmation is on, the clinic is created at their first sign-in instead.
 */
export async function registerNewClinic(data: ClinicSignUpData): Promise<{
  user: User | null;
  staff: Staff | null;
  needsEmailConfirmation: boolean;
  error: string | null;
}> {
  const failure = (error: string) => ({ user: null, staff: null, needsEmailConfirmation: false, error });
  try {
    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email.trim().toLowerCase(),
      password: data.password,
      options: {
        data: {
          name: data.owner_name.trim(),
          owner_name: data.owner_name.trim(),
          clinic_name: data.clinic_name.trim(),
          phone: data.phone.trim(),
          address: data.address.trim(),
          tagline: data.tagline?.trim() || '',
          plan: data.plan,
          billing_cycle: data.billing_cycle || 'annual',
        },
      },
    });
    if (error) return failure(error.message);
    if (!authData.session || !authData.user) {
      return { user: null, staff: null, needsEmailConfirmation: true, error: null };
    }

    const staff = await loadStaffForUser(authData.user);
    if (!staff) {
      return failure('Your login was created, but it could not be linked to a clinic. Please contact support.');
    }
    return { user: authData.user, staff, needsEmailConfirmation: false, error: null };
  } catch (err: any) {
    console.error('Registration failed:', err);
    return failure(err?.message || 'Failed to complete clinic registration. Please try again.');
  }
}

/**
 * Check if the active clinic can add more staff accounts based on subscription seat limit
 */
export function checkSeatLimit(currentStaffCount: number, clinicId?: string): {
  allowed: boolean;
  currentCount: number;
  maxSeats: number;
  remainingSeats: number;
  plan: SubscriptionPlan;
  clinicName: string;
} {
  const clinic = clinicId
    ? getAllClinics().find(c => c.id === clinicId) || getActiveClinic()
    : getActiveClinic();

  const maxSeats = clinic.max_seats || 2;
  const allowed = currentStaffCount < maxSeats;
  const remainingSeats = Math.max(0, maxSeats - currentStaffCount);

  return {
    allowed,
    currentCount: currentStaffCount,
    maxSeats,
    remainingSeats,
    plan: clinic.plan,
    clinicName: clinic.name,
  };
}

/**
 * Sync clinic status and details from Supabase database table into local state
 */
export async function syncClinicFromDatabase(clinicId: string): Promise<ClinicTenant | null> {
  if (!clinicId) return null;
  try {
    let { data, error } = await supabase
      .from('clinics')
      .select('*')
      .eq('id', clinicId)
      .maybeSingle();

    // Fallback: If not found by exact ID, attempt lookup by slug
    if (!data && !error) {
      const { data: bySlug } = await supabase
        .from('clinics')
        .select('*')
        .eq('slug', clinicId)
        .maybeSingle();
      if (bySlug) {
        data = bySlug;
      }
    }

    if (data && !error) {
      const all = getAllClinics();
      const idx = all.findIndex(c => c.id === data.id || c.id === clinicId);
      const existing = idx !== -1 ? all[idx] : null;

      // Authoritative database values from the 'clinics' table against user's clinic ID!
      // Do NOT overwrite with hardcoded defaults or wrong legacy cache.
      const effectiveName = (data.name && data.name.trim()) ? data.name.trim() : (existing?.name || '');
      const effectiveTagline = data.tagline !== undefined && data.tagline !== null ? data.tagline.trim() : (existing?.tagline || '');
      const effectivePhone = data.phone !== undefined && data.phone !== null ? data.phone.trim() : (existing?.phone || '');
      const effectiveAddress = data.address !== undefined && data.address !== null ? data.address.trim() : (existing?.address || '');
      const effectiveEmail = data.owner_email !== undefined && data.owner_email !== null ? data.owner_email.trim() : (existing?.owner_email || '');
      const rawLogo = data.logo_url !== undefined && data.logo_url !== null ? data.logo_url : (existing?.logo_url || '');
      const rawBadge = (data as any).badge_icon || existing?.badge_icon || 'stethoscope';
      const branding = parseClinicBranding(rawLogo, rawBadge);

      const updated: ClinicTenant = {
        id: data.id,
        name: effectiveName,
        slug: data.slug || existing?.slug || 'clinic',
        plan: data.plan || existing?.plan || 'pro',
        max_seats: data.max_seats || existing?.max_seats || 5,
        max_concurrent_sessions: data.max_concurrent_sessions || existing?.max_concurrent_sessions || 5,
        owner_name: data.owner_name || existing?.owner_name || '',
        owner_email: effectiveEmail,
        phone: effectivePhone,
        address: effectiveAddress,
        tagline: effectiveTagline,
        logo_url: branding.isCustomLogo ? branding.logoUrl : `badge:${branding.badgeIcon}`,
        badge_icon: branding.badgeIcon,
        tax_number: data.tax_number !== undefined && data.tax_number !== null ? data.tax_number : (existing?.tax_number || null),
        tooth_notation: (data.tooth_notation as any) || existing?.tooth_notation || 'fdi',
        timezone: data.timezone || existing?.timezone || 'Asia/Dubai',
        tax_rate: typeof data.tax_rate === 'number' ? data.tax_rate : (typeof existing?.tax_rate === 'number' ? existing.tax_rate : 5),
        tax_label: data.tax_label || existing?.tax_label || 'VAT (5%)',
        currency_symbol: data.currency_symbol || existing?.currency_symbol || 'AED ',
        status: data.status || existing?.status || 'active',
        trial_ends_at: data.trial_ends_at || existing?.trial_ends_at || new Date(Date.now() + 14 * 86400000).toISOString(),
        created_at: data.created_at || existing?.created_at || new Date().toISOString(),
      };

      if (idx !== -1) {
        all[idx] = updated;
      } else {
        all.push(updated);
      }
      saveAllClinics(all);

      // Keep active clinic storage key pointing to this clinic
      localStorage.setItem(ACTIVE_CLINIC_STORAGE_KEY, data.id);

      // Synchronize clinicSettings storage for this clinic ID so useClinicSettings() and getClinicSettings() reflect database data
      const existingSettings = getClinicSettings(data.id);
      saveClinicSettings({
        ...existingSettings,
        clinic_name: updated.name,
        tagline: updated.tagline || '',
        logo_url: branding.isCustomLogo ? branding.logoUrl : '',
        badge_icon: branding.badgeIcon,
        address: updated.address || '',
        phone: updated.phone || '',
        email: updated.owner_email || '',
        website: existingSettings.website || (updated.slug ? `www.${updated.slug}.com` : ''),
        tax_number: updated.tax_number || '',
        tooth_notation: (updated.tooth_notation as any) || 'fdi',
        timezone: updated.timezone || 'Asia/Dubai',
        tax_rate: typeof updated.tax_rate === 'number' ? updated.tax_rate : 5,
        tax_label: updated.tax_label || 'VAT (5%)',
        currency_symbol: updated.currency_symbol || 'AED ',
      }, data.id);

      window.dispatchEvent(new CustomEvent(CLINIC_TENANT_EVENT, { detail: updated }));
      return updated;
    }
  } catch (err) {
    console.warn('Could not sync clinic from database:', err);
  }
  return null;
}

