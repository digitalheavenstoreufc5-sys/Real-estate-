import { createClient } from './supabase/server';

export interface AdminContext {
  userId: string;
  email: string;
}

export type RequireAdminResult =
  | { ok: true; context: AdminContext; supabase: Awaited<ReturnType<typeof createClient>> }
  | { ok: false; error: string };

/** Verifies BOTH an authenticated session AND membership in `admin_users` via `is_admin()`. */
export async function getAdminContext(): Promise<RequireAdminResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { ok: false, error: 'Your session has expired. Please sign in again.' };
  }
  const { data: isAdmin, error: rpcError } = await supabase.rpc('is_admin');
  if (rpcError || isAdmin !== true) {
    return { ok: false, error: 'This account is not authorised to manage properties (admin allowlist required).' };
  }
  return {
    ok: true,
    context: { userId: data.user.id, email: data.user.email ?? '' },
    supabase,
  };
}
