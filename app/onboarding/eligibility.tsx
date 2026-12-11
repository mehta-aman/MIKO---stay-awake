import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getPublicEnvConfig } from '@/config/env';
import {
  ErrorState,
  MikoCaption,
  MikoCard,
  MikoMascot,
  MikoText,
  MikoTextInput,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  SelectField,
  StatusBadge,
  type SelectOption,
} from '@/components';
import {
  DEFAULT_JURISDICTION_POLICY_REGISTRY,
  resolveJurisdictionEligibility,
  type EligibilityResolutionResult,
} from '@/domain/jurisdiction';
import { submitAuthoritativeEligibility } from '@/services/supabase';
import { useAppSessionStore } from '@/state/useAppSessionStore';

const OTHER_COUNTRY_CODE = 'OTHER';
const OTHER_STATE_CODE = 'UNLISTED';

/**
 * Jurisdiction & age eligibility gate.
 * Collects only Date of Birth, Country, and State/Jurisdiction—never identity documents.
 */
export default function OnboardingEligibilityScreen() {
  const router = useRouter();
  const savedInput = useAppSessionStore((state) => state.onboarding.eligibilityInput);
  const savedResult = useAppSessionStore((state) => state.onboarding.eligibilityResult);
  const saveEligibilityCheck = useAppSessionStore((state) => state.saveEligibilityCheck);
  const signOut = useAppSessionStore((state) => state.signOut);

  const [dob, setDob] = useState(savedInput?.dateOfBirth ?? '');
  const [countryCode, setCountryCode] = useState<string | null>(
    savedInput?.countryCode ??
      DEFAULT_JURISDICTION_POLICY_REGISTRY.countries[0]?.countryCode ??
      'IN',
  );
  const [stateCode, setStateCode] = useState<string | null>(savedInput?.stateCode ?? null);
  const [result, setResult] = useState<EligibilityResolutionResult | null>(savedResult);

  const countryOptions = useMemo<readonly SelectOption[]>(() => {
    const configured = DEFAULT_JURISDICTION_POLICY_REGISTRY.countries.map((country) => ({
      label: country.countryName,
      value: country.countryCode,
      description: 'Initial launch market',
    }));
    return [
      ...configured,
      {
        label: 'Other / Country not listed',
        value: OTHER_COUNTRY_CODE,
        description: 'Region outside current launch availability',
      },
    ];
  }, []);

  const selectedCountry = DEFAULT_JURISDICTION_POLICY_REGISTRY.countries.find(
    (c) => c.countryCode === countryCode,
  );

  const stateOptions = useMemo<readonly SelectOption[]>(() => {
    if (!selectedCountry) {
      return [];
    }
    const items: SelectOption[] = selectedCountry.states.map((state) => ({
      label: state.name,
      value: state.code,
      description:
        state.ruleType === 'prohibited'
          ? 'Local restriction applies'
          : state.minimumLegalAgeYears !== null
            ? `Policy threshold: ${state.minimumLegalAgeYears}+`
            : undefined,
    }));
    items.push({
      label: 'State / territory not listed',
      value: OTHER_STATE_CODE,
      description: 'Jurisdiction cannot be verified',
    });
    return items;
  }, [selectedCountry]);

  const handleVerifyEligibility = async () => {
    const env = getPublicEnvConfig();
    const checkInput = {
      dateOfBirth: dob,
      countryCode: countryCode ?? '',
      stateCode,
    };

    let evaluation: EligibilityResolutionResult;
    if (env.isSupabaseConfigured) {
      const serverRes = await submitAuthoritativeEligibility(checkInput);
      if (!serverRes.ok) {
        evaluation = {
          isEligible: false,
          status: 'policy_pending_legal_review',
          policyVersion: DEFAULT_JURISDICTION_POLICY_REGISTRY.policyVersion,
          legalReviewStatus: DEFAULT_JURISDICTION_POLICY_REGISTRY.legalReviewStatus,
          minimumLegalAgeYears: null,
          calculatedAgeYears: null,
          countryCode: checkInput.countryCode.trim().toUpperCase(),
          stateCode: checkInput.stateCode?.trim().toUpperCase() || null,
          message: serverRes.message,
        };
      } else {
        evaluation = serverRes.data;
      }
    } else {
      evaluation = resolveJurisdictionEligibility(checkInput, {
        registry: DEFAULT_JURISDICTION_POLICY_REGISTRY,
        appEnv: env.appEnv,
      });
    }

    setResult(evaluation);
    await saveEligibilityCheck(checkInput, evaluation);

    if (evaluation.isEligible) {
      router.replace('/onboarding/preferences' as never);
    }
  };

  return (
    <ScreenContainer testID="onboarding-eligibility-screen">
      <ScreenHeader
        title="Eligibility Check"
        subtitle="Jurisdiction-aware legal age verification"
      />

      <MikoCard tone="subtle" elevation="none">
        <View style={styles.policyNotice}>
          <StatusBadge
            status={
              DEFAULT_JURISDICTION_POLICY_REGISTRY.legalReviewStatus === 'approved'
                ? 'verified'
                : 'estimated'
            }
            label={`Policy ${DEFAULT_JURISDICTION_POLICY_REGISTRY.policyVersion}`}
          />
          <MikoCaption tone="primary">
            {DEFAULT_JURISDICTION_POLICY_REGISTRY.reviewNotice}
          </MikoCaption>
        </View>
      </MikoCard>

      <MikoCard>
        <View style={styles.form}>
          <MikoText variant="bodySmall" tone="secondary">
            Alcohol eligibility rules vary across Indian states and countries. We do not collect
            identity documents.
          </MikoText>

          <MikoTextInput
            label="Date of birth"
            required
            value={dob}
            onChangeText={setDob}
            placeholder="YYYY-MM-DD (e.g., 1998-06-15)"
            keyboardType="numbers-and-punctuation"
            helperText="Enter your birth date in YYYY-MM-DD format"
            testID="eligibility-dob-input"
          />

          <SelectField
            label="Country"
            required
            value={countryCode}
            options={countryOptions}
            onSelect={(nextCountry) => {
              setCountryCode(nextCountry);
              setStateCode(null);
            }}
            testID="eligibility-country-select"
          />

          {selectedCountry?.requiresStateSelection ? (
            <SelectField
              label="State or Union Territory"
              required
              placeholder="Select your state or territory"
              value={stateCode}
              options={stateOptions}
              onSelect={setStateCode}
              testID="eligibility-state-select"
            />
          ) : null}

          <PrimaryButton
            label="Verify eligibility"
            onPress={handleVerifyEligibility}
            fullWidth
            size="lg"
            testID="eligibility-submit-button"
          />
        </View>
      </MikoCard>

      {result && !result.isEligible ? (
        <ErrorState
          title={
            result.status === 'underage'
              ? 'Age eligibility not met'
              : result.status === 'prohibited_jurisdiction'
                ? 'Jurisdiction restricted'
                : result.status === 'policy_pending_legal_review'
                  ? 'Legal review required'
                  : 'Unable to verify jurisdiction'
          }
          message={result.message}
        />
      ) : null}

      <View style={styles.footer}>
        <MikoMascot
          expression={result && !result.isEligible ? 'concerned' : 'observant'}
          size="sm"
        />
        <SecondaryButton
          label="Sign out"
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/sign-in' as never);
          }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  policyNotice: {
    gap: 6,
  },
  form: {
    gap: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
