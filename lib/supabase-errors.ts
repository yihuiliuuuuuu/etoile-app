/** PostgREST error when a table was never created (schema.sql not run). */
export function isSchemaMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string };
  return (
    e.code === 'PGRST205' ||
    (typeof e.message === 'string' && e.message.includes('Could not find the table'))
  );
}

export function isAvatarsBucketMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { message?: string };
  return typeof e.message === 'string' && e.message.includes('Bucket not found');
}

/**
 * The request never reached the server: device offline, or the Supabase project
 * is paused/deleted (host no longer resolves). Distinct from a server-side error.
 */
export function isNetworkError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { name?: string; message?: string };
  if (e.name === 'AuthRetryableFetchError') return true;
  const message = typeof e.message === 'string' ? e.message : '';
  return /network request failed|failed to fetch|network error/i.test(message);
}
