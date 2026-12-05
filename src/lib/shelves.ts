import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import type { UserRole } from '@/types/catalog';

export const SHELF_STORAGE_KEY = 'khizanat_shelf_v3';

export interface ClientSessionState {
  userId: string;
  email: string;
  displayName: string | null;
  role: UserRole;
}

export function readLocalShelf(): string[] | null {
  try {
    const raw = localStorage.getItem(SHELF_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return null;
  }
}

export function writeLocalShelf(bookIds: string[]): void {
  try {
    localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify(bookIds));
  } catch {
    // ignore storage errors
  }
}

/**
 * Checks if a reader is currently signed in on the client.
 * Returns null for guests (zero login wall).
 */
export async function getClientSession(): Promise<ClientSessionState | null> {
  try {
    const supabase = createBrowserSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name, role')
      .eq('id', user.id)
      .maybeSingle();

    return {
      userId: user.id,
      email: user.email ?? '',
      displayName: (profile?.display_name as string | null) ?? null,
      role: (profile?.role as UserRole) ?? 'reader',
    };
  } catch {
    return null;
  }
}

/**
 * Loads the signed-in reader's `user_shelves` from Supabase and merges any
 * locally saved IDs (restricted to valid catalog IDs) so nothing is lost on sign-in.
 */
export async function syncUserShelfFromCloud(
  userId: string,
  localIds: string[] | null,
  validBookIds?: Set<string>
): Promise<string[]> {
  const supabase = createBrowserSupabaseClient();
  const { data, error } = await supabase
    .from('user_shelves')
    .select('book_id')
    .eq('user_id', userId);

  if (error) {
    throw error;
  }

  const cloudIds = (data ?? []).map((row) => String(row.book_id));
  const cloudSet = new Set(cloudIds);

  const missingFromCloud = (localIds ?? []).filter(
    (id) => !cloudSet.has(id) && (!validBookIds || validBookIds.has(id))
  );

  if (missingFromCloud.length > 0) {
    await supabase.from('user_shelves').upsert(
      missingFromCloud.map((bookId) => ({
        user_id: userId,
        book_id: bookId,
      })),
      { onConflict: 'user_id,book_id', ignoreDuplicates: true }
    );
  }

  const merged = Array.from(new Set([...cloudIds, ...missingFromCloud]));
  writeLocalShelf(merged);
  return merged;
}

/**
 * Persists a single add/remove shelf change to Supabase `user_shelves`.
 */
export async function persistCloudShelfToggle(
  userId: string,
  bookId: string,
  shouldSave: boolean
): Promise<void> {
  const supabase = createBrowserSupabaseClient();
  if (shouldSave) {
    await supabase.from('user_shelves').upsert(
      { user_id: userId, book_id: bookId },
      { onConflict: 'user_id,book_id', ignoreDuplicates: true }
    );
  } else {
    await supabase
      .from('user_shelves')
      .delete()
      .eq('user_id', userId)
      .eq('book_id', bookId);
  }
}
