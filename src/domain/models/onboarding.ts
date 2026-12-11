import {
  APP_DEFAULTS,
  type ConcentrationUnit,
  type PureAlcoholUnit,
  type VolumeUnit,
} from '@/config/defaults';
import type { EligibilityCheckInput, EligibilityResolutionResult } from '@/domain/jurisdiction';
import type { ThemeMode } from '@/theme';

export const CURRENT_PRIVACY_POLICY_VERSION = '2026.02-v1';

export type OnboardingStep =
  'welcome' | 'slides' | 'eligibility' | 'preferences' | 'consent' | 'complete';

export interface OnboardingPreferences {
  locale: string;
  volumeUnit: VolumeUnit;
  pureAlcoholUnit: PureAlcoholUnit;
  concentrationUnit: ConcentrationUnit;
  themeMode: ThemeMode;
}

export interface OnboardingConsents {
  privacyPolicyAccepted: boolean;
  privacyPolicyVersion: string | null;
  privacyConsentTimestamp: string | null;
  marketingOptIn: boolean;
  marketingConsentTimestamp: string | null;
  remindersOptIn: boolean;
  remindersConsentTimestamp: string | null;
}

export interface OnboardingProgress {
  scopeKey: string;
  currentStep: OnboardingStep;
  slideIndex: number;
  eligibilityInput: EligibilityCheckInput | null;
  eligibilityResult: EligibilityResolutionResult | null;
  preferences: OnboardingPreferences;
  consents: OnboardingConsents;
  updatedAt: string;
}

export function createDefaultOnboardingProgress(scopeKey: string = 'guest'): OnboardingProgress {
  return {
    scopeKey,
    currentStep: 'welcome',
    slideIndex: 0,
    eligibilityInput: null,
    eligibilityResult: null,
    preferences: {
      locale: APP_DEFAULTS.locale,
      volumeUnit: APP_DEFAULTS.units.volume,
      pureAlcoholUnit: APP_DEFAULTS.units.pureAlcohol,
      concentrationUnit: APP_DEFAULTS.units.concentration,
      themeMode: 'light',
    },
    consents: {
      privacyPolicyAccepted: false,
      privacyPolicyVersion: null,
      privacyConsentTimestamp: null,
      marketingOptIn: false,
      marketingConsentTimestamp: null,
      remindersOptIn: false,
      remindersConsentTimestamp: null,
    },
    updatedAt: new Date().toISOString(),
  };
}
