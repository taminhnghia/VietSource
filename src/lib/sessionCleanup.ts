/**
 * VietSource Global — Logout Session Cleanup Helper (SMP14 Section 13)
 *
 * Removes user-specific client state (scoped saved searches, admin setup wizard drafts)
 * and clears non-static browser runtime caches upon sign-out without deleting public
 * application shell assets or global UI language preference.
 */

const USER_SCOPED_KEY_PREFIXES = [
  'vietsource_saved_searches',
  'vietsource_setup_wizard_',
  'vietsource_recent_org_',
  'sb-',
];

export function clearUserLocalState(
  storage?: Pick<Storage, 'length' | 'key' | 'removeItem'>,
): string[] {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return [];
  const removed: string[] = [];
  const keysToRemove: string[] = [];
  for (let i = 0; i < target.length; i += 1) {
    const k = target.key(i);
    if (!k) continue;
    if (USER_SCOPED_KEY_PREFIXES.some((prefix) => k.startsWith(prefix))) {
      keysToRemove.push(k);
    }
  }
  for (const k of keysToRemove) {
    try {
      target.removeItem(k);
      removed.push(k);
    } catch {
      // Ignore storage access errors in restricted modes
    }
  }
  return removed;
}

export async function clearPrivateRuntimeCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const names = await window.caches.keys();
    await Promise.all(
      names
        .filter((n) => !n.startsWith('workbox-precache') && !n.includes('fonts'))
        .map((n) => window.caches.delete(n)),
    );
  } catch {
    // CacheStorage may be blocked in private browsing
  }
}
