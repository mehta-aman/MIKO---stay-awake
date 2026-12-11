import {
  resolveJurisdictionEligibility,
  type EligibilityResolutionResult,
  type JurisdictionPolicyRegistry,
} from '@/domain/jurisdiction';
import {
  CURRENT_PRIVACY_POLICY_VERSION,
  type OnboardingProgress,
} from '@/domain/models/onboarding';

export type AccessGateState =
  | 'loading'
  | 'unauthenticated'
  | 'password_recovery'
  | 'email_unverified'
  | 'onboarding_incomplete'
  | 'eligibility_pending'
  | 'eligibility_failed'
  | 'consent_pending'
  | 'fully_onboarded';

export interface AccessGateInput {
  authStatus: 'loading' | 'unauthenticated' | 'authenticated';
  emailVerified: boolean;
  requiresEmailVerification: boolean;
  isPasswordRecoveryMode: boolean;
  onboardingLoaded: boolean;
  onboarding: OnboardingProgress;
  appEnv?: 'development' | 'staging' | 'production';
  policyRegistry?: JurisdictionPolicyRegistry;
  referenceDate?: Date;
}

export interface AccessGateEvaluation {
  gate: AccessGateState;
  route: string;
  eligibilityEvaluation: EligibilityResolutionResult | null;
}

/**
 * Evaluates explicit application routing gates.
 * Stored onboarding flags can never bypass server auth, email verification,
 * configurable jurisdiction age eligibility, or explicit privacy consent.
 */
export function evaluateAccessGate(input: AccessGateInput): AccessGateEvaluation {
  if (
    input.authStatus === 'loading' ||
    (input.authStatus === 'authenticated' && !input.onboardingLoaded)
  ) {
    return {
      gate: 'loading',
      route: '/',
      eligibilityEvaluation: null,
    };
  }

  if (input.isPasswordRecoveryMode && input.authStatus === 'authenticated') {
    return {
      gate: 'password_recovery',
      route: '/(auth)/reset-password',
      eligibilityEvaluation: null,
    };
  }

  if (input.authStatus !== 'authenticated') {
    return {
      gate: 'unauthenticated',
      route: '/(auth)/sign-in',
      eligibilityEvaluation: null,
    };
  }

  if (input.requiresEmailVerification && !input.emailVerified) {
    return {
      gate: 'email_unverified',
      route: '/(auth)/verify-email',
      eligibilityEvaluation: null,
    };
  }

  const { onboarding } = input;
  const eligibilityEvaluation = onboarding.eligibilityInput
    ? resolveJurisdictionEligibility(onboarding.eligibilityInput, {
        registry: input.policyRegistry,
        appEnv: input.appEnv,
        referenceDate: input.referenceDate,
      })
    : null;

  if (eligibilityEvaluation && !eligibilityEvaluation.isEligible) {
    return {
      gate: 'eligibility_failed',
      route: '/onboarding/eligibility',
      eligibilityEvaluation,
    };
  }

  if (onboarding.currentStep === 'welcome') {
    return {
      gate: 'onboarding_incomplete',
      route: '/onboarding',
      eligibilityEvaluation,
    };
  }

  if (onboarding.currentStep === 'slides') {
    return {
      gate: 'onboarding_incomplete',
      route: '/onboarding/slides',
      eligibilityEvaluation,
    };
  }

  if (!eligibilityEvaluation || onboarding.currentStep === 'eligibility') {
    return {
      gate: 'eligibility_pending',
      route: '/onboarding/eligibility',
      eligibilityEvaluation,
    };
  }

  if (onboarding.currentStep === 'preferences') {
    return {
      gate: 'onboarding_incomplete',
      route: '/onboarding/preferences',
      eligibilityEvaluation,
    };
  }

  const hasValidConsent =
    onboarding.consents.privacyPolicyAccepted &&
    onboarding.consents.privacyPolicyVersion === CURRENT_PRIVACY_POLICY_VERSION &&
    Boolean(onboarding.consents.privacyConsentTimestamp);

  if (!hasValidConsent || onboarding.currentStep === 'consent') {
    return {
      gate: 'consent_pending',
      route: '/onboarding/consent',
      eligibilityEvaluation,
    };
  }

  if (
    onboarding.currentStep === 'complete' &&
    eligibilityEvaluation.isEligible &&
    hasValidConsent
  ) {
    return {
      gate: 'fully_onboarded',
      route: '/(protected)/home',
      eligibilityEvaluation,
    };
  }

  return {
    gate: 'onboarding_incomplete',
    route: '/onboarding',
    eligibilityEvaluation,
  };
}
