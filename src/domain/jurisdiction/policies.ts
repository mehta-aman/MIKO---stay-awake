/**
 * Configurable, versioned jurisdiction age-eligibility policies.
 * Stored separately from onboarding UI and intended for legal review before production release.
 * Never assumes a single universal minimum age across India or globally.
 */

export type LegalReviewStatus = 'pending_legal_review' | 'approved';

export type JurisdictionRuleType = 'minimum_age' | 'prohibited' | 'unsupported';

export interface StateJurisdictionPolicy {
  code: string;
  name: string;
  ruleType: JurisdictionRuleType;
  minimumLegalAgeYears: number | null;
  notes?: string;
}

export interface CountryJurisdictionPolicy {
  countryCode: string;
  countryName: string;
  requiresStateSelection: boolean;
  defaultRuleType?: JurisdictionRuleType;
  defaultMinimumLegalAgeYears?: number | null;
  states: readonly StateJurisdictionPolicy[];
}

export interface JurisdictionPolicyRegistry {
  policyVersion: string;
  legalReviewStatus: LegalReviewStatus;
  reviewNotice: string;
  countries: readonly CountryJurisdictionPolicy[];
}

/**
 * Provisional Phase 2 jurisdiction policy dataset anchored on India (initial launch market),
 * structured for international expansion and explicit legal sign-off prior to production.
 */
export const DEFAULT_JURISDICTION_POLICY_REGISTRY: JurisdictionPolicyRegistry = {
  policyVersion: '2026.02-in-draft',
  legalReviewStatus: 'pending_legal_review',
  reviewNotice:
    'Provisional jurisdiction age rules require formal legal review before production enforcement.',
  countries: [
    {
      countryCode: 'IN',
      countryName: 'India',
      requiresStateSelection: true,
      states: [
        {
          code: 'IN-AN',
          name: 'Andaman and Nicobar Islands',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 18,
        },
        {
          code: 'IN-AP',
          name: 'Andhra Pradesh',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 21,
        },
        {
          code: 'IN-AR',
          name: 'Arunachal Pradesh',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 21,
        },
        { code: 'IN-AS', name: 'Assam', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        {
          code: 'IN-BR',
          name: 'Bihar',
          ruleType: 'prohibited',
          minimumLegalAgeYears: null,
          notes: 'Alcohol sale and consumption are restricted under state prohibition law.',
        },
        { code: 'IN-CH', name: 'Chandigarh', ruleType: 'minimum_age', minimumLegalAgeYears: 25 },
        { code: 'IN-CG', name: 'Chhattisgarh', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        {
          code: 'IN-DN',
          name: 'Dadra and Nagar Haveli and Daman and Diu',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 21,
        },
        { code: 'IN-DL', name: 'Delhi (NCT)', ruleType: 'minimum_age', minimumLegalAgeYears: 25 },
        { code: 'IN-GA', name: 'Goa', ruleType: 'minimum_age', minimumLegalAgeYears: 18 },
        {
          code: 'IN-GJ',
          name: 'Gujarat',
          ruleType: 'prohibited',
          minimumLegalAgeYears: null,
          notes: 'Alcohol consumption is restricted under state prohibition law.',
        },
        { code: 'IN-HR', name: 'Haryana', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        {
          code: 'IN-HP',
          name: 'Himachal Pradesh',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 18,
        },
        {
          code: 'IN-JK',
          name: 'Jammu and Kashmir',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 21,
        },
        { code: 'IN-JH', name: 'Jharkhand', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-KA', name: 'Karnataka', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-KL', name: 'Kerala', ruleType: 'minimum_age', minimumLegalAgeYears: 23 },
        {
          code: 'IN-LD',
          name: 'Lakshadweep',
          ruleType: 'prohibited',
          minimumLegalAgeYears: null,
          notes: 'Alcohol sale and consumption are restricted locally.',
        },
        {
          code: 'IN-MP',
          name: 'Madhya Pradesh',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 21,
        },
        {
          code: 'IN-MH',
          name: 'Maharashtra',
          ruleType: 'minimum_age',
          minimumLegalAgeYears: 25,
          notes: 'Conservative spirit-applicable threshold pending state-level legal review.',
        },
        { code: 'IN-MN', name: 'Manipur', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-ML', name: 'Meghalaya', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        {
          code: 'IN-MZ',
          name: 'Mizoram',
          ruleType: 'prohibited',
          minimumLegalAgeYears: null,
          notes: 'Alcohol restrictions apply under local law.',
        },
        {
          code: 'IN-NL',
          name: 'Nagaland',
          ruleType: 'prohibited',
          minimumLegalAgeYears: null,
          notes: 'Alcohol restrictions apply under local law.',
        },
        { code: 'IN-OD', name: 'Odisha', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-PY', name: 'Puducherry', ruleType: 'minimum_age', minimumLegalAgeYears: 18 },
        { code: 'IN-PB', name: 'Punjab', ruleType: 'minimum_age', minimumLegalAgeYears: 25 },
        { code: 'IN-RJ', name: 'Rajasthan', ruleType: 'minimum_age', minimumLegalAgeYears: 18 },
        { code: 'IN-SK', name: 'Sikkim', ruleType: 'minimum_age', minimumLegalAgeYears: 18 },
        { code: 'IN-TN', name: 'Tamil Nadu', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-TG', name: 'Telangana', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-TR', name: 'Tripura', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-UP', name: 'Uttar Pradesh', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-UK', name: 'Uttarakhand', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
        { code: 'IN-WB', name: 'West Bengal', ruleType: 'minimum_age', minimumLegalAgeYears: 21 },
      ],
    },
  ],
};
