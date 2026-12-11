import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SignInScreen from '../app/(auth)/sign-in';
import ProtectedLayout from '../app/(protected)/_layout';
import OnboardingConsentScreen from '../app/onboarding/consent';
import OnboardingEligibilityScreen from '../app/onboarding/eligibility';
import {
  DEFAULT_JURISDICTION_POLICY_REGISTRY,
  calculateAgeYears,
  resolveJurisdictionEligibility,
  type JurisdictionPolicyRegistry,
} from '@/domain/jurisdiction';
import {
  CURRENT_PRIVACY_POLICY_VERSION,
  createDefaultOnboardingProgress,
} from '@/domain/models/onboarding';
import { evaluateAccessGate } from '@/domain/routing/accessGate';
import {
  emailSchema,
  passwordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from '@/domain/validation/auth';
import {
  createSecureStoreAdapter,
  getSupabaseClient,
  handleAuthDeepLink,
  parseAuthDeepLink,
  resetSupabaseClientCache,
  restoreAuthSession,
  signInWithEmail,
  signUpWithEmail,
  type SecureStorageBackend,
} from '@/services/supabase';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { createOnboardingStorage, type OnboardingStoreDriver } from '@/storage/onboardingStorage';
import { MikoThemeProvider } from '@/theme';

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text testID="redirect-target">{href}</Text>;
  },
  Stack: () => null,
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
  }),
}));

const TEST_INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function ScreenTestWrapper({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={TEST_INITIAL_METRICS}>
      <MikoThemeProvider>{children}</MikoThemeProvider>
    </SafeAreaProvider>
  );
}

describe('Phase 2 Authentication & Onboarding', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockPush.mockReset();
    mockBack.mockReset();
    resetSupabaseClientCache();
  });

  describe('Auth Zod Validation', () => {
    it('validates email addresses', () => {
      expect(emailSchema.safeParse('user@miko.app').success).toBe(true);
      expect(emailSchema.safeParse('not-an-email').success).toBe(false);
      expect(emailSchema.safeParse('').success).toBe(false);
    });

    it('enforces password complexity (min 8 chars, letter + number)', () => {
      expect(passwordSchema.safeParse('StayAware1').success).toBe(true);
      expect(passwordSchema.safeParse('short1').success).toBe(false);
      expect(passwordSchema.safeParse('onlyletters').success).toBe(false);
      expect(passwordSchema.safeParse('12345678').success).toBe(false);
    });

    it('validates signUp, signIn, and resetPassword forms including confirmation match', () => {
      expect(
        signUpSchema.safeParse({
          email: 'user@miko.app',
          password: 'Password1',
          confirmPassword: 'Password2',
        }).success,
      ).toBe(false);

      expect(
        signUpSchema.safeParse({
          email: 'user@miko.app',
          password: 'Password1',
          confirmPassword: 'Password1',
        }).success,
      ).toBe(true);

      expect(signInSchema.safeParse({ email: 'bad', password: '' }).success).toBe(false);
      expect(
        resetPasswordSchema.safeParse({
          password: 'NewPassword1',
          confirmPassword: 'NewPassword1',
        }).success,
      ).toBe(true);
    });
  });

  describe('SecureStore Adapter', () => {
    it('stores, reads, chunks oversized sessions, and deletes cleanly', async () => {
      const store = new Map<string, string>();
      const mockBackend: SecureStorageBackend = {
        getItemAsync: jest.fn(async (key) => store.get(key) ?? null),
        setItemAsync: jest.fn(async (key, value) => {
          store.set(key, value);
        }),
        deleteItemAsync: jest.fn(async (key) => {
          store.delete(key);
        }),
      };

      const adapter = createSecureStoreAdapter(mockBackend);

      // Small payload
      await adapter.setItem('sb:session', 'small-token');
      expect(await adapter.getItem('sb:session')).toBe('small-token');

      // Oversized payload (> 1800 chars) triggers chunking
      const largePayload = 'x'.repeat(4200);
      await adapter.setItem('sb:session', largePayload);
      expect(await adapter.getItem('sb:session')).toBe(largePayload);
      expect(store.get('sb_session__chunks')).toBe('3');

      await adapter.removeItem('sb:session');
      expect(await adapter.getItem('sb:session')).toBeNull();
      expect(store.size).toBe(0);
    });
  });

  describe('Missing Env Config & Real Session Restoration', () => {
    it('fails safely without fake sessions when Supabase env vars are missing', async () => {
      const origUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const origKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      delete process.env.EXPO_PUBLIC_SUPABASE_URL;
      delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      resetSupabaseClientCache();

      expect(getSupabaseClient()).toBeNull();

      const signInRes = await signInWithEmail('user@miko.app', 'Password1');
      const signUpRes = await signUpWithEmail('user@miko.app', 'Password1');
      const restoreRes = await restoreAuthSession();

      expect(signInRes).toEqual({
        ok: false,
        code: 'supabase_not_configured',
        message: expect.stringContaining('EXPO_PUBLIC_SUPABASE_URL'),
      });
      expect(signUpRes.ok).toBe(false);
      expect(restoreRes.ok).toBe(false);

      process.env.EXPO_PUBLIC_SUPABASE_URL = origUrl;
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = origKey;
    });

    it('restores a real session returned by a Supabase client instance', async () => {
      const fakeSession = {
        access_token: 'jwt-token',
        refresh_token: 'refresh-token',
        user: { id: 'user-1', email: 'test@miko.app', email_confirmed_at: '2026-01-01T00:00:00Z' },
      } as unknown as Session;

      const mockClient = {
        auth: {
          getSession: jest.fn(async () => ({ data: { session: fakeSession }, error: null })),
        },
      } as unknown as SupabaseClient;

      const restored = await restoreAuthSession(mockClient);
      expect(restored.ok).toBe(true);
      if (restored.ok) {
        expect(restored.data.session).toBe(fakeSession);
        expect(restored.data.user?.id).toBe('user-1');
      }
    });
  });

  describe('Deep-Link Handling (miko://)', () => {
    it('parses PKCE callbacks, password recovery hash links, and errors', async () => {
      const pkce = parseAuthDeepLink('miko://auth/callback?code=auth-code-123');
      expect(pkce.isMikoAuthLink).toBe(true);
      expect(pkce.intent).toBe('callback');
      expect(pkce.code).toBe('auth-code-123');

      const recovery = parseAuthDeepLink(
        'miko://auth/reset-password#access_token=abc&refresh_token=def&type=recovery',
      );
      expect(recovery.isMikoAuthLink).toBe(true);
      expect(recovery.intent).toBe('reset_password');
      expect(recovery.accessToken).toBe('abc');
      expect(recovery.refreshToken).toBe('def');

      const mockSession = { user: { id: 'u1' } } as unknown as Session;
      const mockClient = {
        auth: {
          exchangeCodeForSession: jest.fn(async () => ({
            data: { session: mockSession },
            error: null,
          })),
          setSession: jest.fn(async () => ({
            data: { session: mockSession },
            error: null,
          })),
        },
      } as unknown as SupabaseClient;

      const exchanged = await handleAuthDeepLink('miko://auth/callback?code=abc', mockClient);
      expect(exchanged.handled).toBe(true);
      expect(exchanged.session).toBe(mockSession);

      const recovered = await handleAuthDeepLink(
        'miko://auth/reset-password#access_token=a&refresh_token=b&type=recovery',
        mockClient,
      );
      expect(recovered.handled).toBe(true);
      expect(recovered.intent).toBe('reset_password');
      expect(recovered.session).toBe(mockSession);

      const errRes = await handleAuthDeepLink(
        'miko://auth/callback?error_description=Link+expired',
        mockClient,
      );
      expect(errRes.handled).toBe(true);
      expect(errRes.errorMessage).toBe('Link expired');
    });
  });

  describe('Jurisdiction Eligibility Resolver', () => {
    const refDate = new Date('2026-12-11T00:00:00Z');

    it('computes strict calendar ages and rejects invalid calendar dates', () => {
      expect(calculateAgeYears('2005-12-11', refDate)).toBe(21);
      expect(calculateAgeYears('2005-12-12', refDate)).toBe(20);
      expect(calculateAgeYears('2000-02-30', refDate)).toBeNull();
      expect(calculateAgeYears('2030-01-01', refDate)).toBeNull();
    });

    it('applies state-specific India rules without hardcoding one age', () => {
      // 22-year-old: eligible in Goa (18) and Karnataka (21), underage in Delhi/Maharashtra (25)
      const goa = resolveJurisdictionEligibility(
        { dateOfBirth: '2004-05-01', countryCode: 'IN', stateCode: 'IN-GA' },
        { referenceDate: refDate, appEnv: 'development' },
      );
      const karnataka = resolveJurisdictionEligibility(
        { dateOfBirth: '2004-05-01', countryCode: 'IN', stateCode: 'IN-KA' },
        { referenceDate: refDate, appEnv: 'development' },
      );
      const delhi = resolveJurisdictionEligibility(
        { dateOfBirth: '2004-05-01', countryCode: 'IN', stateCode: 'IN-DL' },
        { referenceDate: refDate, appEnv: 'development' },
      );

      expect(goa.isEligible).toBe(true);
      expect(karnataka.isEligible).toBe(true);
      expect(delhi.isEligible).toBe(false);
      expect(delhi.status).toBe('underage');
      expect(delhi.minimumLegalAgeYears).toBe(25);
    });

    it('rejects unsupported, prohibited, and production-unreviewed jurisdictions', () => {
      const prohibited = resolveJurisdictionEligibility(
        { dateOfBirth: '1990-01-01', countryCode: 'IN', stateCode: 'IN-GJ' },
        { referenceDate: refDate, appEnv: 'development' },
      );
      expect(prohibited.isEligible).toBe(false);
      expect(prohibited.status).toBe('prohibited_jurisdiction');

      const unsupportedCountry = resolveJurisdictionEligibility(
        { dateOfBirth: '1990-01-01', countryCode: 'ZZ', stateCode: null },
        { referenceDate: refDate, appEnv: 'development' },
      );
      expect(unsupportedCountry.isEligible).toBe(false);
      expect(unsupportedCountry.status).toBe('unsupported_jurisdiction');

      const missingState = resolveJurisdictionEligibility(
        { dateOfBirth: '1990-01-01', countryCode: 'IN', stateCode: null },
        { referenceDate: refDate, appEnv: 'development' },
      );
      expect(missingState.isEligible).toBe(false);
      expect(missingState.status).toBe('unsupported_jurisdiction');

      // Production requires legalReviewStatus === 'approved'
      const prodUnreviewed = resolveJurisdictionEligibility(
        { dateOfBirth: '1990-01-01', countryCode: 'IN', stateCode: 'IN-KA' },
        { referenceDate: refDate, appEnv: 'production' },
      );
      expect(prodUnreviewed.isEligible).toBe(false);
      expect(prodUnreviewed.status).toBe('policy_pending_legal_review');

      const approvedRegistry: JurisdictionPolicyRegistry = {
        ...DEFAULT_JURISDICTION_POLICY_REGISTRY,
        legalReviewStatus: 'approved',
      };
      const prodApproved = resolveJurisdictionEligibility(
        { dateOfBirth: '1990-01-01', countryCode: 'IN', stateCode: 'IN-KA' },
        { referenceDate: refDate, appEnv: 'production', registry: approvedRegistry },
      );
      expect(prodApproved.isEligible).toBe(true);
    });
  });

  describe('Onboarding Persistence & Access Gate Routing', () => {
    it('saves and restores onboarding progress per user scope', async () => {
      const table = new Map<string, string>();
      const driver: OnboardingStoreDriver = {
        ensureTable: async () => undefined,
        readPayload: async (key) => table.get(key) ?? null,
        writePayload: async (key, json) => {
          table.set(key, json);
        },
        deletePayload: async (key) => {
          table.delete(key);
        },
      };

      const storage = createOnboardingStorage(driver);
      const userProgress = createDefaultOnboardingProgress('user-42');
      userProgress.currentStep = 'slides';
      userProgress.slideIndex = 2;

      await storage.save(userProgress);

      const restored = await storage.load('user-42');
      expect(restored.currentStep).toBe('slides');
      expect(restored.slideIndex).toBe(2);

      // Isolated from another user scope
      const other = await storage.load('user-99');
      expect(other.currentStep).toBe('welcome');
      expect(other.slideIndex).toBe(0);
    });

    it('enforces auth, email verification, eligibility, and consent gates without bypass', () => {
      const refDate = new Date('2026-12-11T00:00:00Z');
      const baseOnboarding = createDefaultOnboardingProgress('user-1');

      expect(
        evaluateAccessGate({
          authStatus: 'unauthenticated',
          emailVerified: false,
          requiresEmailVerification: true,
          isPasswordRecoveryMode: false,
          onboardingLoaded: true,
          onboarding: baseOnboarding,
          referenceDate: refDate,
        }).gate,
      ).toBe('unauthenticated');

      expect(
        evaluateAccessGate({
          authStatus: 'authenticated',
          emailVerified: false,
          requiresEmailVerification: true,
          isPasswordRecoveryMode: false,
          onboardingLoaded: true,
          onboarding: baseOnboarding,
          referenceDate: refDate,
        }).gate,
      ).toBe('email_unverified');

      // Even if tampered to currentStep = 'complete', missing eligibility blocks access
      const tampered = createDefaultOnboardingProgress('user-1');
      tampered.currentStep = 'complete';
      expect(
        evaluateAccessGate({
          authStatus: 'authenticated',
          emailVerified: true,
          requiresEmailVerification: true,
          isPasswordRecoveryMode: false,
          onboardingLoaded: true,
          onboarding: tampered,
          referenceDate: refDate,
        }).gate,
      ).toBe('eligibility_pending');

      // Underage input blocks even if currentStep = 'complete'
      tampered.eligibilityInput = {
        dateOfBirth: '2010-01-01',
        countryCode: 'IN',
        stateCode: 'IN-KA',
      };
      expect(
        evaluateAccessGate({
          authStatus: 'authenticated',
          emailVerified: true,
          requiresEmailVerification: true,
          isPasswordRecoveryMode: false,
          onboardingLoaded: true,
          onboarding: tampered,
          referenceDate: refDate,
        }).gate,
      ).toBe('eligibility_failed');

      // Valid age, missing privacy consent -> consent_pending
      tampered.eligibilityInput = {
        dateOfBirth: '1995-01-01',
        countryCode: 'IN',
        stateCode: 'IN-KA',
      };
      expect(
        evaluateAccessGate({
          authStatus: 'authenticated',
          emailVerified: true,
          requiresEmailVerification: true,
          isPasswordRecoveryMode: false,
          onboardingLoaded: true,
          onboarding: tampered,
          referenceDate: refDate,
        }).gate,
      ).toBe('consent_pending');

      // Valid age + explicit consent -> fully_onboarded
      tampered.consents.privacyPolicyAccepted = true;
      tampered.consents.privacyPolicyVersion = CURRENT_PRIVACY_POLICY_VERSION;
      tampered.consents.privacyConsentTimestamp = '2026-12-11T10:00:00Z';

      const ready = evaluateAccessGate({
        authStatus: 'authenticated',
        emailVerified: true,
        requiresEmailVerification: true,
        isPasswordRecoveryMode: false,
        onboardingLoaded: true,
        onboarding: tampered,
        referenceDate: refDate,
      });
      expect(ready.gate).toBe('fully_onboarded');
      expect(ready.route).toBe('/(protected)/home');
    });

    it('redirects unauthenticated users away from ProtectedLayout', async () => {
      useAppSessionStore.setState({
        initialized: true,
        authStatus: 'unauthenticated',
        emailVerified: false,
        onboardingLoaded: true,
        onboarding: createDefaultOnboardingProgress('guest'),
      });

      await render(
        <ScreenTestWrapper>
          <ProtectedLayout />
        </ScreenTestWrapper>,
      );

      expect(screen.getByTestId('redirect-target').props.children).toBe('/(auth)/sign-in');
    });
  });

  describe('Auth & Onboarding Screen Flows', () => {
    it('shows development notice when Supabase env is missing and validates sign-in form', async () => {
      useAppSessionStore.setState({
        supabaseConfigured: false,
        deepLinkError: null,
      });

      await render(
        <ScreenTestWrapper>
          <SignInScreen />
        </ScreenTestWrapper>,
      );

      expect(screen.getByTestId('supabase-config-banner')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('sign-in-submit-button'));
      expect(screen.getByText('Email is required.')).toBeTruthy();
      expect(screen.getByText('Password is required.')).toBeTruthy();
    });

    it('blocks onboarding eligibility on underage submission and separates consent toggles', async () => {
      useAppSessionStore.setState({
        onboarding: createDefaultOnboardingProgress('user-1'),
      });

      await render(
        <ScreenTestWrapper>
          <OnboardingEligibilityScreen />
        </ScreenTestWrapper>,
      );

      await fireEvent.changeText(screen.getByTestId('eligibility-dob-input'), '2012-05-01');
      await fireEvent.press(screen.getByTestId('eligibility-state-select'));
      await fireEvent.press(screen.getByText('Karnataka'));
      await fireEvent.press(screen.getByTestId('eligibility-submit-button'));

      expect(screen.getByText('Age eligibility not met')).toBeTruthy();
      expect(mockReplace).not.toHaveBeenCalled();

      await render(
        <ScreenTestWrapper>
          <OnboardingConsentScreen />
        </ScreenTestWrapper>,
      );

      await fireEvent.press(screen.getByTestId('consent-complete-button'));
      expect(screen.getByText('Please accept the MIKO Privacy Policy to continue.')).toBeTruthy();
    });
  });
});
