export { DEFAULT_JURISDICTION_POLICY_REGISTRY } from './policies';
export type {
  CountryJurisdictionPolicy,
  JurisdictionPolicyRegistry,
  JurisdictionRuleType,
  LegalReviewStatus,
  StateJurisdictionPolicy,
} from './policies';
export { calculateAgeYears, resolveJurisdictionEligibility } from './resolver';
export type {
  EligibilityCheckInput,
  EligibilityResolutionOptions,
  EligibilityResolutionResult,
  EligibilityStatus,
} from './resolver';
