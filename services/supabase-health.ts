import { isSupabaseConfigured } from '@/lib/env';
import {
  isAvatarsBucketMissingError,
  isNetworkError,
  isSchemaMissingError,
} from '@/lib/supabase-errors';
import { getSupabaseOrNull } from '@/lib/supabase';

const REQUIRED_TABLES = [
  'profiles',
  'class_entries',
  'practice_entries',
  'user_goals',
] as const;

export type SupabaseHealth = {
  envConfigured: boolean;
  /** False when the project host can't be reached (offline, or paused/deleted project). */
  reachable: boolean;
  schemaReady: boolean;
  avatarsBucketReady: boolean;
  missingTables: string[];
};

export function getSchemaSetupMessage(missingTables: string[]): string {
  const list = missingTables.length > 0 ? missingTables.join(', ') : 'database tables';
  return `Missing Supabase tables (${list}). In the Supabase Dashboard open SQL → New query, paste the full contents of supabase/schema.sql from this project, and run it. Then create a public Storage bucket named avatars.`;
}

/** Probes API so we can warn before cloud save/restore silently fails. */
export async function checkSupabaseHealth(): Promise<SupabaseHealth> {
  if (!isSupabaseConfigured()) {
    return {
      envConfigured: false,
      reachable: false,
      schemaReady: false,
      avatarsBucketReady: false,
      missingTables: [...REQUIRED_TABLES],
    };
  }

  const supabase = getSupabaseOrNull();
  if (!supabase) {
    return {
      envConfigured: false,
      reachable: false,
      schemaReady: false,
      avatarsBucketReady: false,
      missingTables: [...REQUIRED_TABLES],
    };
  }

  const missingTables: string[] = [];
  let networkFailed = false;

  await Promise.all(
    REQUIRED_TABLES.map(async (table) => {
      const { error } = await supabase.from(table).select('*').limit(0);
      if (!error) return;
      if (isNetworkError(error)) {
        networkFailed = true;
      } else if (isSchemaMissingError(error)) {
        missingTables.push(table);
      }
    }),
  );

  if (networkFailed) {
    return {
      envConfigured: true,
      reachable: false,
      schemaReady: false,
      avatarsBucketReady: false,
      missingTables: [],
    };
  }

  const { error: bucketError } = await supabase.storage.from('avatars').list('', { limit: 1 });
  if (bucketError && isNetworkError(bucketError)) {
    return {
      envConfigured: true,
      reachable: false,
      schemaReady: missingTables.length === 0,
      avatarsBucketReady: false,
      missingTables,
    };
  }
  const avatarsBucketReady = !bucketError || !isAvatarsBucketMissingError(bucketError);

  return {
    envConfigured: true,
    reachable: true,
    schemaReady: missingTables.length === 0,
    avatarsBucketReady,
    missingTables,
  };
}
