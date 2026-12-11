import type { AuthChangeEvent, Session, SupabaseClient, User } from '@supabase/supabase-js';

import { getSupabaseClient } from './client';

export const AUTH_CALLBACK_REDIRECT_URL = 'miko://auth/callback';
export const PASSWORD_RESET_REDIRECT_URL = 'miko://auth/reset-password';

export type AuthFailureCode = 'supabase_not_configured' | 'auth_error' | 'unknown_error';

export type AuthServiceResult<T = void> =
  { ok: true; data: T } | { ok: false; code: AuthFailureCode; message: string };

const NOT_CONFIGURED_MESSAGE =
  'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file.';

function requireClient(
  override?: SupabaseClient | null,
): { client: SupabaseClient } | { error: AuthServiceResult<never> } {
  const client = override !== undefined ? override : getSupabaseClient();
  if (!client) {
    return {
      error: {
        ok: false,
        code: 'supabase_not_configured',
        message: NOT_CONFIGURED_MESSAGE,
      },
    };
  }
  return { client };
}

/** Restores any persisted Supabase session from Expo SecureStore without fabricating one. */
export async function restoreAuthSession(
  clientOverride?: SupabaseClient | null,
): Promise<AuthServiceResult<{ session: Session | null; user: User | null }>> {
  const resolved = requireClient(clientOverride);
  if ('error' in resolved) {
    return resolved.error;
  }

  const { data, error } = await resolved.client.auth.getSession();
  if (error) {
    return { ok: false, code: 'auth_error', message: error.message };
  }

  return {
    ok: true,
    data: {
      session: data.session ?? null,
      user: data.session?.user ?? null,
    },
  };
}

/** Registers a new account with email verification redirect enabled. */
export async function signUpWithEmail(
  email: string,
  password: string,
  clientOverride?: SupabaseClient | null,
): Promise<
  AuthServiceResult<{
    user: User | null;
    session: Session | null;
    requiresEmailVerification: boolean;
  }>
> {
  const resolved = requireClient(clientOverride);
  if ('error' in resolved) {
    return resolved.error;
  }

  const { data, error } = await resolved.client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: AUTH_CALLBACK_REDIRECT_URL,
    },
  });

  if (error) {
    return { ok: false, code: 'auth_error', message: error.message };
  }

  const user = data.user ?? null;
  const session = data.session ?? null;
  const requiresEmailVerification = Boolean(user && !user.email_confirmed_at);

  return {
    ok: true,
    data: {
      user,
      session,
      requiresEmailVerification,
    },
  };
}

/** Signs in an existing user using email and password. */
export async function signInWithEmail(
  email: string,
  password: string,
  clientOverride?: SupabaseClient | null,
): Promise<AuthServiceResult<{ session: Session | null; user: User | null }>> {
  const resolved = requireClient(clientOverride);
  if ('error' in resolved) {
    return resolved.error;
  }

  const { data, error } = await resolved.client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { ok: false, code: 'auth_error', message: error.message };
  }

  return {
    ok: true,
    data: {
      session: data.session ?? null,
      user: data.user ?? null,
    },
  };
}

/** Re-sends a Supabase email verification link. */
export async function resendVerificationEmail(
  email: string,
  clientOverride?: SupabaseClient | null,
): Promise<AuthServiceResult> {
  const resolved = requireClient(clientOverride);
  if ('error' in resolved) {
    return resolved.error;
  }

  const { error } = await resolved.client.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: AUTH_CALLBACK_REDIRECT_URL,
    },
  });

  if (error) {
    return { ok: false, code: 'auth_error', message: error.message };
  }

  return { ok: true, data: undefined };
}

/** Sends a Supabase password recovery email targeting the miko://auth/reset-password deep link. */
export async function sendPasswordRecoveryEmail(
  email: string,
  clientOverride?: SupabaseClient | null,
): Promise<AuthServiceResult> {
  const resolved = requireClient(clientOverride);
  if ('error' in resolved) {
    return resolved.error;
  }

  const { error } = await resolved.client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: PASSWORD_RESET_REDIRECT_URL,
  });

  if (error) {
    return { ok: false, code: 'auth_error', message: error.message };
  }

  return { ok: true, data: undefined };
}

/** Updates the authenticated recovery user's password. */
export async function updateAccountPassword(
  newPassword: string,
  clientOverride?: SupabaseClient | null,
): Promise<AuthServiceResult<{ user: User | null }>> {
  const resolved = requireClient(clientOverride);
  if ('error' in resolved) {
    return resolved.error;
  }

  const { data, error } = await resolved.client.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    return { ok: false, code: 'auth_error', message: error.message };
  }

  return { ok: true, data: { user: data.user ?? null } };
}

/** Signs the current user out and clears SecureStore-persisted session state. */
export async function signOutAccount(
  clientOverride?: SupabaseClient | null,
): Promise<AuthServiceResult> {
  const resolved = requireClient(clientOverride);
  if ('error' in resolved) {
    return resolved.error;
  }

  const { error } = await resolved.client.auth.signOut();
  if (error) {
    return { ok: false, code: 'auth_error', message: error.message };
  }

  return { ok: true, data: undefined };
}

/** Subscribes to Supabase auth lifecycle events when configured. */
export function subscribeToAuthChanges(
  onChange: (event: AuthChangeEvent, session: Session | null) => void,
  clientOverride?: SupabaseClient | null,
): () => void {
  const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
  if (!client) {
    return () => {};
  }

  const { data } = client.auth.onAuthStateChange(onChange);
  return () => data.subscription.unsubscribe();
}
