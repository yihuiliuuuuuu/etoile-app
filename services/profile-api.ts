import * as FileSystem from 'expo-file-system/legacy';

import { getSupabase } from '@/lib/supabase';
import { isNetworkError } from '@/lib/supabase-errors';
import { stripUriQuery, withAvatarCacheBuster } from '@/utils/avatar-uri';

/** Network failures are expected offline / when the backend is down — keep them non-fatal. */
function logSupabaseFailure(label: string, error: unknown, context: Record<string, unknown>) {
  if (isNetworkError(error)) {
    console.warn(`${label} (network unavailable — will retry later)`, context);
  } else {
    console.error(label, context);
  }
}

export async function fetchProfile(userId: string) {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('email, avatar_url, sign_up_prompt_shown')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Insert or update the row for the signed-in user (id must equal auth.uid()). */
export async function upsertProfile(userId: string, email: string | null): Promise<void> {
  const payload = {
    id: userId,
    email,
    updated_at: new Date().toISOString(),
  };

  const { error } = await getSupabase().from('profiles').upsert(payload, { onConflict: 'id' });

  if (error) {
    logSupabaseFailure('[profile] upsert failed', error, {
      userId,
      email: email ?? null,
      code: error.code,
      message: error.message,
    });
    throw error;
  }

  console.log('[profile] upsert ok', { userId, email: email ?? null });
}

/** Guarantees a profiles row exists after sign-up / sign-in. */
export async function ensureUserProfile(userId: string, email: string | null): Promise<void> {
  try {
    await upsertProfile(userId, email);
    const row = await fetchProfile(userId);
    if (!row) {
      console.warn('[profile] upsert reported success but select returned no row', { userId });
      return;
    }
    console.log('[profile] verified', {
      userId,
      email: row.email ?? null,
      hasAvatar: Boolean(row.avatar_url),
    });
  } catch (err) {
    logSupabaseFailure('[profile] ensureUserProfile failed', err, {
      userId,
      email: email ?? null,
      err,
    });
    throw err;
  }
}

export async function updateSignUpPromptShown(userId: string, shown: boolean): Promise<void> {
  const { error } = await getSupabase()
    .from('profiles')
    .update({ sign_up_prompt_shown: shown, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}

/**
 * Removes all of the user's cloud data. Row deletes rely on RLS ("users can
 * delete their own rows"). Removing the auth user itself requires a
 * SECURITY DEFINER `delete_user` SQL function in Supabase — called best-effort.
 */
export async function deleteAccountData(userId: string): Promise<void> {
  const supabase = getSupabase();

  await Promise.all([
    supabase.from('practice_entries').delete().eq('user_id', userId),
    supabase.from('class_entries').delete().eq('user_id', userId),
    supabase.from('user_goals').delete().eq('user_id', userId),
    supabase.from('user_schools').delete().eq('user_id', userId),
  ]);

  try {
    await supabase.storage.from('avatars').remove([`${userId}/avatar.jpg`]);
  } catch (err) {
    logSupabaseFailure('[profile] avatar delete failed', err, { userId });
  }

  await supabase.from('profiles').delete().eq('id', userId);

  const { error } = await supabase.rpc('delete_user');
  if (error) {
    logSupabaseFailure('[profile] auth user delete rpc failed', error, {
      userId,
      code: error.code,
      message: error.message,
    });
  }
}

async function readLocalImageBytes(localUri: string): Promise<ArrayBuffer> {
  const path = stripUriQuery(localUri);
  const base64 = await FileSystem.readAsStringAsync(path, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function uploadAvatar(userId: string, localUri: string): Promise<string> {
  const path = `${userId}/avatar.jpg`;
  const bytes = await readLocalImageBytes(localUri);

  const { error: uploadError } = await getSupabase().storage.from('avatars').upload(path, bytes, {
    contentType: 'image/jpeg',
    upsert: true,
  });

  if (uploadError) {
    logSupabaseFailure('[profile] avatar storage upload failed', uploadError, {
      userId,
      code: uploadError.name,
      message: uploadError.message,
    });
    throw uploadError;
  }

  const { data } = getSupabase().storage.from('avatars').getPublicUrl(path);
  const avatarUrl = withAvatarCacheBuster(data.publicUrl);

  const { error: profileError } = await getSupabase()
    .from('profiles')
    .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (profileError) {
    logSupabaseFailure('[profile] avatar_url update failed', profileError, {
      userId,
      code: profileError.code,
      message: profileError.message,
    });
    throw profileError;
  }

  console.log('[profile] avatar upload ok', { userId });
  return avatarUrl;
}
