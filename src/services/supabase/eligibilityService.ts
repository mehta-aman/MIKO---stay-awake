import type { SupabaseClient } from '@supabase/supabase-js';

import type { EligibilityCheckInput, EligibilityResolutionResult } from '@/domain/jurisdiction';
import { getSupabaseClient } from './client';

interface RpcEligibilityRow {
  is_eligible: boolean;
  eligibility_status: EligibilityResolutionResult['status'];
  policy_version: string;
  legal_review_status: EligibilityResolutionResult['legalReviewStatus'];
  minimum_legal_age_years: number | null;
}

export type ServerEligibilityResult =
  | { ok: true; data: EligibilityResolutionResult }
  | { ok: false; code: 'supabase_not_configured' | 'rpc_error'; message: string };

/**
 * Calls the authoritative PostgreSQL RPC evaluate_and_record_eligibility.
 * Never sends or trusts client-computed approval flags; server reads versioned policies
 * and fails closed whenever legal_review_status !== 'approved'.
 */
export async function submitAuthoritativeEligibility(
  input: EligibilityCheckInput,
  clientOverride?: SupabaseClient | null,
): Promise<ServerEligibilityResult> {
  const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      code: 'supabase_not_configured',
      message:
        'Supabase is not configured. Server-side eligibility verification requires a live Supabase connection.',
    };
  }

  const { data, error } = await client.rpc('evaluate_and_record_eligibility', {
    p_date_of_birth: input.dateOfBirth.trim(),
    p_country_code: input.countryCode.trim().toUpperCase(),
    p_state_code: input.stateCode?.trim().toUpperCase() || null,
  });

  if (error) {
    return {
      ok: false,
      code: 'rpc_error',
      message: error.message,
    };
  }

  const row = (Array.isArray(data) ? data[0] : data) as RpcEligibilityRow | null | undefined;
  if (!row) {
    return {
      ok: false,
      code: 'rpc_error',
      message: 'Eligibility verification returned an empty server response.',
    };
  }

  const messageMap: Record<EligibilityResolutionResult['status'], string> = {
    eligible: 'Server jurisdiction age eligibility confirmed.',
    underage: `You must be at least ${row.minimum_legal_age_years ?? ''} years old in your selected jurisdiction to use MIKO.`,
    unsupported_jurisdiction: 'Jurisdiction rules for the selected region could not be verified.',
    prohibited_jurisdiction:
      'Alcohol tracking eligibility is restricted for the selected jurisdiction.',
    policy_pending_legal_review:
      'Jurisdiction eligibility policies are pending legal review and fail closed on the server.',
    invalid_input: 'Enter a valid date of birth in YYYY-MM-DD format.',
  };

  return {
    ok: true,
    data: {
      isEligible: Boolean(row.is_eligible),
      status: row.eligibility_status,
      policyVersion: row.policy_version,
      legalReviewStatus: row.legal_review_status,
      minimumLegalAgeYears: row.minimum_legal_age_years,
      calculatedAgeYears: null,
      countryCode: input.countryCode.trim().toUpperCase(),
      stateCode: input.stateCode?.trim().toUpperCase() || null,
      message: messageMap[row.eligibility_status] ?? 'Eligibility evaluated by server.',
    },
  };
}
