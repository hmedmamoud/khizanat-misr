import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

function getPublicSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment.'
    );
  }

  return { url, anonKey };
}

/**
 * Lightweight stateless Supabase client for public catalog reads.
 * Does NOT access `cookies()`, allowing Next.js App Router pages
 * (`/`, `/books/[id]`, `sitemap.xml`) to use Static / ISR rendering
 * instead of forcing Dynamic Rendering on every request.
 */
export function createPublicSupabaseClient() {
  const { url, anonKey } = getPublicSupabaseEnv();
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Session-aware Supabase server client for authenticated routes
 * (user accounts, synced personal shelves, and RLS-gated `/admin`).
 * Uses Next.js `cookies()` and therefore opts calling routes into
 * Dynamic Rendering as required for per-user sessions.
 */
export async function createServerSupabaseClient() {
  const { url, anonKey } = getPublicSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies directly; middleware/route handlers handle refresh.
        }
      },
    },
  });
}
