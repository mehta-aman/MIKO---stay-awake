import { getPublicEnvConfig } from '@/config/env';
import { createDevFixtureCatalogProvider } from './devFixtureCatalogProvider';
import { createSupabaseCatalogProvider } from './supabaseCatalogProvider';
import type { CatalogProvider } from './types';

export interface ResolveCatalogProviderOptions {
  useDevFixturesWhenUnconfigured?: boolean;
}

/**
 * Resolves the active catalogue provider.
 * Uses live Supabase PostgreSQL when configured; never uses development fixtures in production.
 */
export function resolveCatalogProvider(
  options: ResolveCatalogProviderOptions = {},
): CatalogProvider {
  const env = getPublicEnvConfig();
  if (env.isSupabaseConfigured) {
    return createSupabaseCatalogProvider();
  }

  const allowFixtures = options.useDevFixturesWhenUnconfigured ?? env.appEnv !== 'production';

  if (allowFixtures) {
    return createDevFixtureCatalogProvider();
  }

  return createSupabaseCatalogProvider(null);
}

export { createDevFixtureCatalogProvider } from './devFixtureCatalogProvider';
export {
  mapOpenFoodFactsToStagingDraft,
  OPEN_FOOD_FACTS_SOURCE_METADATA,
} from './openFoodFactsAdapter';
export type { OpenFoodFactsProductPayload } from './openFoodFactsAdapter';
export { createSupabaseCatalogProvider } from './supabaseCatalogProvider';
export { CatalogProviderError, isPubliclySearchableBeverage } from './types';
export type { CatalogProvider, CatalogProviderInfo } from './types';
