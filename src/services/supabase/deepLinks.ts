import type { Session, SupabaseClient } from '@supabase/supabase-js';

import { getSupabaseClient } from './client';

export interface ParsedAuthDeepLink {
  isMikoAuthLink: boolean;
  intent: 'callback' | 'reset_password' | 'unknown';
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  type: string | null;
  error: string | null;
  errorDescription: string | null;
}

export interface AuthDeepLinkResult {
  handled: boolean;
  intent: ParsedAuthDeepLink['intent'];
  session: Session | null;
  errorMessage: string | null;
}

function parseParamBlock(raw: string): URLSearchParams {
  const cleaned = raw.startsWith('?') || raw.startsWith('#') ? raw.slice(1) : raw;
  return new URLSearchParams(cleaned);
}

/**
 * Parses a miko:// deep link carrying Supabase query parameters or hash fragments.
 * Never logs extracted tokens or codes.
 */
export function parseAuthDeepLink(url: string): ParsedAuthDeepLink {
  const trimmed = url.trim();
  if (!trimmed.toLowerCase().startsWith('miko://')) {
    return {
      isMikoAuthLink: false,
      intent: 'unknown',
      code: null,
      accessToken: null,
      refreshToken: null,
      type: null,
      error: null,
      errorDescription: null,
    };
  }

  const [beforeHash, hashPart = ''] = trimmed.split('#');
  const [pathPart = '', queryPart = ''] = (beforeHash ?? '').split('?');

  const queryParams = parseParamBlock(queryPart);
  const hashParams = parseParamBlock(hashPart);

  const readParam = (name: string): string | null =>
    hashParams.get(name) ?? queryParams.get(name) ?? null;

  const type = readParam('type');
  const normalizedPath = pathPart.toLowerCase();

  let intent: ParsedAuthDeepLink['intent'] = 'unknown';
  if (type === 'recovery' || normalizedPath.includes('reset-password')) {
    intent = 'reset_password';
  } else if (normalizedPath.includes('auth/callback') || normalizedPath.includes('callback')) {
    intent = 'callback';
  }

  return {
    isMikoAuthLink: true,
    intent,
    code: readParam('code'),
    accessToken: readParam('access_token'),
    refreshToken: readParam('refresh_token'),
    type,
    error: readParam('error'),
    errorDescription: readParam('error_description'),
  };
}

/**
 * Exchanges an incoming miko:// auth callback or password-recovery link with Supabase.
 * Fails safely when Supabase is unconfigured or the link carries an error.
 */
export async function handleAuthDeepLink(
  url: string,
  clientOverride?: SupabaseClient | null,
): Promise<AuthDeepLinkResult> {
  const parsed = parseAuthDeepLink(url);
  if (!parsed.isMikoAuthLink) {
    return {
      handled: false,
      intent: 'unknown',
      session: null,
      errorMessage: null,
    };
  }

  if (parsed.error || parsed.errorDescription) {
    return {
      handled: true,
      intent: parsed.intent,
      session: null,
      errorMessage:
        parsed.errorDescription ?? parsed.error ?? 'Authentication link could not be verified.',
    };
  }

  const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
  if (!client) {
    return {
      handled: true,
      intent: parsed.intent,
      session: null,
      errorMessage: 'Supabase is not configured. Add public environment variables in .env.',
    };
  }

  if (parsed.code) {
    const { data, error } = await client.auth.exchangeCodeForSession(parsed.code);
    if (error) {
      return {
        handled: true,
        intent: parsed.intent,
        session: null,
        errorMessage: error.message,
      };
    }
    return {
      handled: true,
      intent: parsed.intent,
      session: data.session ?? null,
      errorMessage: null,
    };
  }

  if (parsed.accessToken && parsed.refreshToken) {
    const { data, error } = await client.auth.setSession({
      access_token: parsed.accessToken,
      refresh_token: parsed.refreshToken,
    });
    if (error) {
      return {
        handled: true,
        intent: parsed.intent,
        session: null,
        errorMessage: error.message,
      };
    }
    return {
      handled: true,
      intent: parsed.intent,
      session: data.session ?? null,
      errorMessage: null,
    };
  }

  return {
    handled: false,
    intent: parsed.intent,
    session: null,
    errorMessage: null,
  };
}
