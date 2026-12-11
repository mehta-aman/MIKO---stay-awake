export {
  AUTH_CALLBACK_REDIRECT_URL,
  resendVerificationEmail,
  restoreAuthSession,
  sendPasswordRecoveryEmail,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  subscribeToAuthChanges,
  updateAccountPassword,
  PASSWORD_RESET_REDIRECT_URL,
} from './authService';
export type { AuthFailureCode, AuthServiceResult } from './authService';
export { getSupabaseClient, resetSupabaseClientCache } from './client';
export { handleAuthDeepLink, parseAuthDeepLink } from './deepLinks';
export type { AuthDeepLinkResult, ParsedAuthDeepLink } from './deepLinks';
export { submitAuthoritativeEligibility } from './eligibilityService';
export type { ServerEligibilityResult } from './eligibilityService';
export { createSecureStoreAdapter, secureStoreAdapter } from './secureStorage';
export type { SecureStorageBackend, SupabaseStorageAdapter } from './secureStorage';
