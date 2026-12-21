import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicKey, getSupabaseUrl } from '../env';

/**
 * Cookie-less client using the public key ONLY (no user session).
 * Even when an admin is signed in on the same browser, public catalogue pages
 * evaluate RLS as `anon`, so sold/rented/reserved/unavailable/unpublished rows
 * can NEVER appear publicly.
 */
export function createPublicClient() {
  return createClient(getSupabaseUrl(), getSupabasePublicKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
