import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    // Provide a lock bypass to prevent Web Locks API (navigator.locks) deadlock on page reload or transition
    lock: async (_name, _acquireTimeout, fn) => {
      return await fn();
    },
  },
});

/**
 * Creates a login for someone else without replacing the current user's session.
 */
export function createDetachedAuthClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'clinsyst-detached-auth',
    },
  });
}
