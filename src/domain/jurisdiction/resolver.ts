import {
  DEFAULT_JURISDICTION_POLICY_REGISTRY,
  type CountryJurisdictionPolicy,
  type JurisdictionPolicyRegistry,
  type LegalReviewStatus,
  type StateJurisdictionPolicy,
} from './policies';

export type EligibilityStatus =
  | 'eligible'
  | 'underage'
  | 'unsupported_jurisdiction'
  | 'prohibited_jurisdiction'
  | 'policy_pending_legal_review'
  | 'invalid_input';

export interface EligibilityCheckInput {
  /** ISO calendar date YYYY-MM-DD */
  dateOfBirth: string;
  countryCode: string;
  stateCode?: string | null;
}

export interface EligibilityResolutionOptions {
  registry?: JurisdictionPolicyRegistry;
  appEnv?: 'development' | 'staging' | 'production';
  referenceDate?: Date;
}

export interface EligibilityResolutionResult {
  isEligible: boolean;
  status: EligibilityStatus;
  policyVersion: string;
  legalReviewStatus: LegalReviewStatus;
  minimumLegalAgeYears: number | null;
  calculatedAgeYears: number | null;
  countryCode: string;
  stateCode: string | null;
  message: string;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a strict YYYY-MM-DD date and computes completed calendar years relative to referenceDate.
 * Returns null for invalid dates, non-existent calendar days (e.g. Feb 30), or future birth dates.
 */
export function calculateAgeYears(
  dateOfBirth: string,
  referenceDate: Date = new Date(),
): number | null {
  const match = ISO_DATE_PATTERN.exec(dateOfBirth.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) {
    return null;
  }

  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();

  if (
    year > refYear ||
    (year === refYear && month > refMonth) ||
    (year === refYear && month === refMonth && day > refDay)
  ) {
    return null;
  }

  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }
  return age;
}

function findJurisdictionRule(
  country: CountryJurisdictionPolicy,
  stateCode: string | null,
): {
  ruleType: StateJurisdictionPolicy['ruleType'];
  minimumLegalAgeYears: number | null;
  notes?: string;
} | null {
  if (country.requiresStateSelection) {
    if (!stateCode) {
      return null;
    }
    const state = country.states.find((item) => item.code === stateCode);
    if (!state) {
      return null;
    }
    return {
      ruleType: state.ruleType,
      minimumLegalAgeYears: state.minimumLegalAgeYears,
      notes: state.notes,
    };
  }

  if (stateCode) {
    const state = country.states.find((item) => item.code === stateCode);
    if (state) {
      return {
        ruleType: state.ruleType,
        minimumLegalAgeYears: state.minimumLegalAgeYears,
        notes: state.notes,
      };
    }
  }

  if (country.defaultRuleType) {
    return {
      ruleType: country.defaultRuleType,
      minimumLegalAgeYears: country.defaultMinimumLegalAgeYears ?? null,
    };
  }

  return null;
}

/**
 * Evaluates user age eligibility strictly from a configurable, versioned policy registry.
 * Never assumes eligibility when a jurisdiction is unsupported or unreviewed in production.
 */
export function resolveJurisdictionEligibility(
  input: EligibilityCheckInput,
  options: EligibilityResolutionOptions = {},
): EligibilityResolutionResult {
  const registry = options.registry ?? DEFAULT_JURISDICTION_POLICY_REGISTRY;
  const appEnv = options.appEnv ?? 'development';
  const normalizedCountry = input.countryCode.trim().toUpperCase();
  const normalizedState = input.stateCode?.trim().toUpperCase() || null;

  const baseResult = {
    policyVersion: registry.policyVersion,
    legalReviewStatus: registry.legalReviewStatus,
    countryCode: normalizedCountry,
    stateCode: normalizedState,
  };

  if (appEnv === 'production' && registry.legalReviewStatus !== 'approved') {
    return {
      ...baseResult,
      isEligible: false,
      status: 'policy_pending_legal_review',
      minimumLegalAgeYears: null,
      calculatedAgeYears: null,
      message:
        'Jurisdiction eligibility policies require legal review before production access can be enabled.',
    };
  }

  const age = calculateAgeYears(input.dateOfBirth, options.referenceDate);
  if (age === null) {
    return {
      ...baseResult,
      isEligible: false,
      status: 'invalid_input',
      minimumLegalAgeYears: null,
      calculatedAgeYears: null,
      message: 'Enter a valid date of birth in YYYY-MM-DD format.',
    };
  }

  const country = registry.countries.find((item) => item.countryCode === normalizedCountry);
  if (!country) {
    return {
      ...baseResult,
      isEligible: false,
      status: 'unsupported_jurisdiction',
      minimumLegalAgeYears: null,
      calculatedAgeYears: age,
      message: 'MIKO is not yet available in the selected country.',
    };
  }

  const rule = findJurisdictionRule(country, normalizedState);
  if (!rule || rule.ruleType === 'unsupported') {
    return {
      ...baseResult,
      isEligible: false,
      status: 'unsupported_jurisdiction',
      minimumLegalAgeYears: null,
      calculatedAgeYears: age,
      message: 'Jurisdiction rules for the selected region could not be verified.',
    };
  }

  if (rule.ruleType === 'prohibited' || rule.minimumLegalAgeYears === null) {
    return {
      ...baseResult,
      isEligible: false,
      status: 'prohibited_jurisdiction',
      minimumLegalAgeYears: null,
      calculatedAgeYears: age,
      message:
        rule.notes ?? 'Alcohol tracking eligibility is restricted for the selected jurisdiction.',
    };
  }

  if (age < rule.minimumLegalAgeYears) {
    return {
      ...baseResult,
      isEligible: false,
      status: 'underage',
      minimumLegalAgeYears: rule.minimumLegalAgeYears,
      calculatedAgeYears: age,
      message: `You must be at least ${rule.minimumLegalAgeYears} years old in your selected jurisdiction to use MIKO.`,
    };
  }

  return {
    ...baseResult,
    isEligible: true,
    status: 'eligible',
    minimumLegalAgeYears: rule.minimumLegalAgeYears,
    calculatedAgeYears: age,
    message:
      registry.legalReviewStatus === 'approved'
        ? 'Jurisdiction age eligibility confirmed.'
        : 'Eligible under draft jurisdiction policy (pending legal review before production).',
  };
}
