import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { UserRole } from '@/types/catalog';

export type AdminGuardResult =
  | { status: 'unauthenticated' }
  | { status: 'forbidden'; email: string; role: UserRole }
  | {
      status: 'authorized';
      userId: string;
      email: string;
      displayName: string | null;
      supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
    };

/**
 * Server-side authorization gate for `/admin` and admin Server Actions.
 * Uses the session-aware Supabase client (`cookies()`) and checks `profiles.role === 'admin'`.
 * PostgreSQL RLS (`public.is_admin()`) additionally enforces this at the database layer.
 */
export async function checkAdminAccess(): Promise<AdminGuardResult> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: 'unauthenticated' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, display_name')
    .eq('id', user.id)
    .maybeSingle();

  const role = (profile?.role as UserRole | undefined) ?? 'reader';

  if (profileError || role !== 'admin') {
    return {
      status: 'forbidden',
      email: user.email ?? '',
      role,
    };
  }

  return {
    status: 'authorized',
    userId: user.id,
    email: user.email ?? '',
    displayName: (profile?.display_name as string | null) ?? null,
    supabase,
  };
}
