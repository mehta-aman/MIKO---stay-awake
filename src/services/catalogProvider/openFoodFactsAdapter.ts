import type { BeverageDetail } from '@/domain/models/catalogue';

/**
 * Raw subset of Open Food Facts product API fields.
 * Subject to Open Database License (ODbL v1.0) attribution and license verification before import.
 */
export interface OpenFoodFactsProductPayload {
  code: string;
  product_name?: string;
  brands?: string;
  quantity?: string;
  serving_quantity?: number | string;
  ingredients_text?: string;
  image_url?: string;
  nutriments?: {
    alcohol?: number | string;
    'energy-kcal_100ml'?: number | string;
    carbohydrates_100ml?: number | string;
    sugars_100ml?: number | string;
    proteins_100ml?: number | string;
    fat_100ml?: number | string;
  };
}

export const OPEN_FOOD_FACTS_SOURCE_METADATA = {
  sourceCode: 'open_food_facts',
  sourceName: 'Open Food Facts',
  sourceType: 'open_food_facts' as const,
  licenseName: 'Open Database License (ODbL) v1.0',
  licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/',
  attributionText: 'Product data sourced from Open Food Facts (ODbL).',
  termsReviewed: false,
  permittedForProduction: false,
};

function parseValidNumber(raw: number | string | undefined): number | null {
  if (raw === undefined) {
    return null;
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

/**
 * Maps an Open Food Facts payload into an unverified draft staging object.
 * Never fabricates missing ABV, ingredients, or nutrition, and never marks imported records
 * as verified or published automatically.
 */
export function mapOpenFoodFactsToStagingDraft(
  payload: OpenFoodFactsProductPayload,
  retrievedAt: string = new Date().toISOString(),
): Omit<BeverageDetail, 'id' | 'brand' | 'category' | 'source' | 'verifications'> & {
  externalSourceId: string;
  rawBrandName: string | null;
} {
  const abv = parseValidNumber(payload.nutriments?.alcohol);
  const validAbv = abv !== null && abv <= 100 ? abv : null;
  const servingMl = parseValidNumber(payload.serving_quantity);
  const ingredients = payload.ingredients_text?.trim() || null;

  const calories100ml = parseValidNumber(payload.nutriments?.['energy-kcal_100ml']);
  const carbs100ml = parseValidNumber(payload.nutriments?.carbohydrates_100ml);
  const sugars100ml = parseValidNumber(payload.nutriments?.sugars_100ml);
  const protein100ml = parseValidNumber(payload.nutriments?.proteins_100ml);
  const fat100ml = parseValidNumber(payload.nutriments?.fat_100ml);

  const hasAnyNutrition =
    calories100ml !== null ||
    carbs100ml !== null ||
    sugars100ml !== null ||
    protein100ml !== null ||
    fat100ml !== null;

  return {
    externalSourceId: payload.code,
    rawBrandName: payload.brands?.trim() || null,
    productName: payload.product_name?.trim() || `Unnamed Product (${payload.code})`,
    variantName: payload.quantity?.trim() || null,
    marketCountryCode: 'IN',
    abvPercentage: validAbv,
    abvFieldStatus: validAbv !== null ? 'awaiting_verification' : 'unknown',
    servingVolumeMl: servingMl,
    servingLabel: payload.quantity?.trim() || null,
    ingredientsText: ingredients,
    ingredientsFieldStatus: ingredients ? 'awaiting_verification' : 'unknown',
    imageUrl: payload.image_url?.trim() || null,
    publicationStatus: 'draft',
    verificationStatus: 'unverified',
    sourceRetrievedAt: retrievedAt,
    lastVerifiedAt: null,
    isDevelopmentFixture: false,
    nutrition: {
      nutritionStatus: hasAnyNutrition ? 'awaiting_verification' : 'unknown',
      basisVolumeMl: hasAnyNutrition ? 100 : null,
      totalCaloriesKcal: calories100ml,
      carbohydratesG: carbs100ml,
      sugarsG: sugars100ml,
      proteinG: protein100ml,
      fatG: fat100ml,
      lastVerifiedAt: null,
    },
  };
}
