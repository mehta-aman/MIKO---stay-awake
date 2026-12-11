import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { getPublicEnvConfig } from '@/config/env';
import { secureStoreAdapter } from './secureStorage';

let cachedClient: SupabaseClient | null = null;
let cachedSignature: string | null = null;

/**
 * Returns the configured Supabase client backed by Expo SecureStore session persistence,
 * or null when EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY are not configured.
 * Never invents credentials or bundles service-role keys.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const env = getPublicEnvConfig();
  if (!env.isSupabaseConfigured || !env.supabaseUrl || !env.supabaseAnonKey) {
    return null;
  }

  const signature = `${env.supabaseUrl}::${env.supabaseAnonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedSignature = signature;
  cachedClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      storage: secureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });

  return cachedClient;
}

/** Clears cached client instance (intended for unit tests). */
export function resetSupabaseClientCache(): void {
  cachedClient = null;
  cachedSignature = null;
}
