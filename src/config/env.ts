/**
 * Public client-side environment configuration.
 * Only EXPO_PUBLIC_* variables are exposed to the React Native bundle.
 * Never store service-role keys or private secrets in client code.
 */
export interface PublicEnvConfig {
  appEnv: 'development' | 'staging' | 'production';
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  isSupabaseConfigured: boolean;
}

const VALID_APP_ENVS = new Set(['development', 'staging', 'production']);

/** Reads validated public environment variables without throwing when optional setup is pending. */
export function getPublicEnvConfig(): PublicEnvConfig {
  const rawEnv = process.env.EXPO_PUBLIC_APP_ENV ?? 'development';
  const appEnv = VALID_APP_ENVS.has(rawEnv) ? (rawEnv as PublicEnvConfig['appEnv']) : 'development';

  const supabaseUrl = normalizeSupabaseUrl(process.env.EXPO_PUBLIC_SUPABASE_URL);
  const supabaseAnonKey = normalizeEnvValue(process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

  return {
    appEnv,
    supabaseUrl,
    supabaseAnonKey,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  };
}

function normalizeEnvValue(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (
    trimmed.length === 0 ||
    trimmed === 'undefined' ||
    trimmed === 'null' ||
    trimmed.includes('your-project-ref') ||
    trimmed.includes('your-supabase-anon-key')
  ) {
    return null;
  }
  return trimmed;
}

function normalizeSupabaseUrl(value: string | undefined): string | null {
  const normalized = normalizeEnvValue(value);
  if (!normalized) {
    return null;
  }
  if (!/^https?:\/\/.+/i.test(normalized)) {
    return null;
  }
  return normalized;
}
