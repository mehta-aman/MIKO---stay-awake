import type { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';

import { getPublicEnvConfig } from '@/config/env';
import type { EligibilityCheckInput, EligibilityResolutionResult } from '@/domain/jurisdiction';
import {
  CURRENT_PRIVACY_POLICY_VERSION,
  createDefaultOnboardingProgress,
  type OnboardingPreferences,
  type OnboardingProgress,
  type OnboardingStep,
} from '@/domain/models/onboarding';
import { evaluateAccessGate, type AccessGateEvaluation } from '@/domain/routing/accessGate';
import {
  getSupabaseClient,
  handleAuthDeepLink,
  restoreAuthSession,
  signOutAccount,
  subscribeToAuthChanges,
} from '@/services/supabase';
import { onboardingStorage } from '@/storage/onboardingStorage';

export interface AppSessionState {
  initialized: boolean;
  authStatus: 'loading' | 'unauthenticated' | 'authenticated';
  supabaseConfigured: boolean;
  session: Session | null;
  user: User | null;
  emailVerified: boolean;
  pendingVerificationEmail: string | null;
  isPasswordRecoveryMode: boolean;
  deepLinkError: string | null;
  onboardingLoaded: boolean;
  onboarding: OnboardingProgress;
  bootstrap: () => Promise<void>;
  applySession: (session: Session | null) => Promise<void>;
  processIncomingUrl: (url: string) => Promise<void>;
  setPendingVerificationEmail: (email: string | null) => void;
  setPasswordRecoveryMode: (active: boolean) => void;
  clearDeepLinkError: () => void;
  setOnboardingStep: (step: OnboardingStep, slideIndex?: number) => Promise<void>;
  saveEligibilityCheck: (
    input: EligibilityCheckInput,
    result: EligibilityResolutionResult,
  ) => Promise<void>;
  savePreferences: (preferences: OnboardingPreferences) => Promise<void>;
  saveConsents: (params: {
    privacyPolicyAccepted: boolean;
    marketingOptIn: boolean;
    remindersOptIn: boolean;
  }) => Promise<void>;
  signOut: () => Promise<{ ok: boolean; message?: string }>;
  getAccessGate: () => AccessGateEvaluation;
}

let unsubscribeAuth: (() => void) | null = null;

function isUserEmailVerified(user: User | null): boolean {
  return Boolean(user?.email_confirmed_at || user?.confirmed_at);
}

export const useAppSessionStore = create<AppSessionState>((set, get) => ({
  initialized: false,
  authStatus: 'loading',
  supabaseConfigured: getPublicEnvConfig().isSupabaseConfigured,
  session: null,
  user: null,
  emailVerified: false,
  pendingVerificationEmail: null,
  isPasswordRecoveryMode: false,
  deepLinkError: null,
  onboardingLoaded: false,
  onboarding: createDefaultOnboardingProgress('guest'),

  async bootstrap() {
    const env = getPublicEnvConfig();
    const client = getSupabaseClient();

    set({
      supabaseConfigured: env.isSupabaseConfigured,
      authStatus: 'loading',
    });

    if (!client) {
      const guestProgress = await onboardingStorage.load('guest');
      set({
        initialized: true,
        authStatus: 'unauthenticated',
        session: null,
        user: null,
        emailVerified: false,
        onboardingLoaded: true,
        onboarding: guestProgress,
      });
      return;
    }

    if (unsubscribeAuth) {
      unsubscribeAuth();
      unsubscribeAuth = null;
    }

    unsubscribeAuth = subscribeToAuthChanges((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        set({ isPasswordRecoveryMode: true });
      }
      void get().applySession(nextSession);
    }, client);

    const restored = await restoreAuthSession(client);
    if (restored.ok) {
      await get().applySession(restored.data.session);
    } else {
      await get().applySession(null);
    }

    set({ initialized: true });
  },

  async applySession(session: Session | null) {
    const user = session?.user ?? null;
    const scopeKey = user?.id ?? 'guest';
    const progress = await onboardingStorage.load(scopeKey);

    set({
      authStatus: session && user ? 'authenticated' : 'unauthenticated',
      session,
      user,
      emailVerified: isUserEmailVerified(user),
      pendingVerificationEmail: user && !isUserEmailVerified(user) ? (user.email ?? null) : null,
      onboardingLoaded: true,
      onboarding: progress,
    });
  },

  async processIncomingUrl(url: string) {
    const result = await handleAuthDeepLink(url);
    if (!result.handled) {
      return;
    }

    if (result.errorMessage) {
      set({ deepLinkError: result.errorMessage });
      return;
    }

    if (result.intent === 'reset_password') {
      set({ isPasswordRecoveryMode: true, deepLinkError: null });
    } else {
      set({ deepLinkError: null });
    }

    if (result.session) {
      await get().applySession(result.session);
    }
  },

  setPendingVerificationEmail(email) {
    set({ pendingVerificationEmail: email });
  },

  setPasswordRecoveryMode(active) {
    set({ isPasswordRecoveryMode: active });
  },

  clearDeepLinkError() {
    set({ deepLinkError: null });
  },

  async setOnboardingStep(step, slideIndex) {
    const current = get().onboarding;
    const next: OnboardingProgress = {
      ...current,
      currentStep: step,
      slideIndex: slideIndex ?? current.slideIndex,
    };
    set({ onboarding: next });
    await onboardingStorage.save(next);
  },

  async saveEligibilityCheck(input, result) {
    const current = get().onboarding;
    const next: OnboardingProgress = {
      ...current,
      eligibilityInput: input,
      eligibilityResult: result,
      currentStep: result.isEligible ? 'preferences' : 'eligibility',
    };
    set({ onboarding: next });
    await onboardingStorage.save(next);
  },

  async savePreferences(preferences) {
    const current = get().onboarding;
    const next: OnboardingProgress = {
      ...current,
      preferences,
      currentStep: 'consent',
    };
    set({ onboarding: next });
    await onboardingStorage.save(next);
  },

  async saveConsents({ privacyPolicyAccepted, marketingOptIn, remindersOptIn }) {
    const current = get().onboarding;
    const now = new Date().toISOString();
    const canComplete = privacyPolicyAccepted && Boolean(current.eligibilityResult?.isEligible);

    const next: OnboardingProgress = {
      ...current,
      consents: {
        privacyPolicyAccepted,
        privacyPolicyVersion: privacyPolicyAccepted ? CURRENT_PRIVACY_POLICY_VERSION : null,
        privacyConsentTimestamp: privacyPolicyAccepted ? now : null,
        marketingOptIn,
        marketingConsentTimestamp: marketingOptIn ? now : null,
        remindersOptIn,
        remindersConsentTimestamp: remindersOptIn ? now : null,
      },
      currentStep: canComplete ? 'complete' : 'consent',
    };
    set({ onboarding: next });
    await onboardingStorage.save(next);
  },

  async signOut() {
    const result = await signOutAccount();
    if (!result.ok) {
      return { ok: false, message: result.message };
    }
    set({ isPasswordRecoveryMode: false, pendingVerificationEmail: null });
    await get().applySession(null);
    return { ok: true };
  },

  getAccessGate() {
    const state = get();
    const env = getPublicEnvConfig();
    return evaluateAccessGate({
      authStatus: state.authStatus,
      emailVerified: state.emailVerified,
      requiresEmailVerification: true,
      isPasswordRecoveryMode: state.isPasswordRecoveryMode,
      onboardingLoaded: state.onboardingLoaded,
      onboarding: state.onboarding,
      appEnv: env.appEnv,
    });
  },
}));
