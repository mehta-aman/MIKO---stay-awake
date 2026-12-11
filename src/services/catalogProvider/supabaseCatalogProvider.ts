import type { SupabaseClient } from '@supabase/supabase-js';

import type {
  BeverageBrand,
  BeverageCategory,
  BeverageDataSource,
  BeverageDetail,
  BeverageNutrition,
  BeverageSearchParams,
  BeverageSummary,
  BeverageVerificationRecord,
  PaginatedBeverageResult,
} from '@/domain/models/catalogue';
import { getSupabaseClient } from '@/services/supabase';
import {
  CatalogProviderError,
  isPubliclySearchableBeverage,
  type CatalogProvider,
  type CatalogProviderInfo,
} from './types';

interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  parent_category_slug: string | null;
  display_order: number;
}

interface BrandRow {
  id: string;
  slug: string;
  name: string;
  country_of_origin: string | null;
  website_url: string | null;
}

interface DataSourceRow {
  id: string;
  source_code: string;
  source_name: string;
  source_type: BeverageDataSource['sourceType'];
  license_name: string;
  license_url: string | null;
  attribution_text: string;
  terms_reviewed: boolean;
  permitted_for_production: boolean;
}

interface BeverageRow {
  id: string;
  product_name: string;
  variant_name: string | null;
  market_country_code: string;
  abv_percentage: number | string | null;
  abv_field_status: BeverageSummary['abvFieldStatus'];
  serving_volume_ml: number | string | null;
  serving_label: string | null;
  ingredients_text: string | null;
  ingredients_field_status: BeverageDetail['ingredientsFieldStatus'];
  image_url: string | null;
  publication_status: BeverageSummary['publicationStatus'];
  verification_status: BeverageSummary['verificationStatus'];
  source_retrieved_at: string;
  last_verified_at: string | null;
  brand: BrandRow | BrandRow[] | null;
  category: CategoryRow | CategoryRow[] | null;
  source?: DataSourceRow | DataSourceRow[] | null;
}

interface NutritionRow {
  nutrition_status: BeverageNutrition['nutritionStatus'];
  basis_volume_ml: number | string | null;
  total_calories_kcal: number | string | null;
  carbohydrates_g: number | string | null;
  sugars_g: number | string | null;
  protein_g: number | string | null;
  fat_g: number | string | null;
  last_verified_at: string | null;
}

interface VerificationRow {
  id: string;
  status: BeverageVerificationRecord['status'];
  evidence_reference: string | null;
  notes: string | null;
  verified_at: string;
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function toNullableNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

function mapCategory(row: CategoryRow): BeverageCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    parentCategorySlug: row.parent_category_slug,
    displayOrder: row.display_order,
  };
}

function mapBrand(row: BrandRow): BeverageBrand {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    countryOfOrigin: row.country_of_origin,
    websiteUrl: row.website_url,
  };
}

function mapSummary(row: BeverageRow): BeverageSummary | null {
  const brand = unwrapSingle(row.brand);
  const category = unwrapSingle(row.category);
  if (!brand || !category) {
    return null;
  }

  return {
    id: row.id,
    productName: row.product_name,
    variantName: row.variant_name,
    brand: mapBrand(brand),
    category: mapCategory(category),
    marketCountryCode: row.market_country_code,
    abvPercentage: toNullableNumber(row.abv_percentage),
    abvFieldStatus: row.abv_field_status,
    servingVolumeMl: toNullableNumber(row.serving_volume_ml),
    servingLabel: row.serving_label,
    imageUrl: row.image_url,
    publicationStatus: row.publication_status,
    verificationStatus: row.verification_status,
    lastVerifiedAt: row.last_verified_at,
    isDevelopmentFixture: false,
  };
}

/**
 * Production Supabase PostgreSQL beverage catalogue provider.
 * Requires configured EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.
 */
export function createSupabaseCatalogProvider(
  clientOverride?: SupabaseClient | null,
): CatalogProvider {
  function requireClient(): SupabaseClient {
    const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
    if (!client) {
      throw new CatalogProviderError(
        'not_configured',
        'Supabase is not configured. Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env to query the live catalogue.',
      );
    }
    return client;
  }

  return {
    getInfo(): CatalogProviderInfo {
      const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
      return {
        providerId: 'supabase-postgres',
        displayName: 'MIKO PostgreSQL Catalogue',
        isProductionData: true,
        isConfigured: Boolean(client),
        notice: client ? undefined : 'Supabase environment variables are not configured in .env.',
      };
    },

    async listCategories(): Promise<readonly BeverageCategory[]> {
      const client = requireClient();
      const { data, error } = await client
        .from('beverage_categories')
        .select('id, slug, name, parent_category_slug, display_order')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) {
        throw new CatalogProviderError('query_failed', error.message);
      }

      return ((data ?? []) as CategoryRow[]).map(mapCategory);
    },

    async listBrands(): Promise<readonly BeverageBrand[]> {
      const client = requireClient();
      const { data, error } = await client
        .from('beverage_brands')
        .select('id, slug, name, country_of_origin, website_url')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) {
        throw new CatalogProviderError('query_failed', error.message);
      }

      return ((data ?? []) as BrandRow[]).map(mapBrand);
    },

    async searchBeverages(params: BeverageSearchParams): Promise<PaginatedBeverageResult> {
      const client = requireClient();
      const page = Math.max(1, params.page ?? 1);
      const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 20));
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let queryBuilder = client
        .from('beverages')
        .select(
          `id, product_name, variant_name, market_country_code, abv_percentage, abv_field_status,
           serving_volume_ml, serving_label, image_url, publication_status, verification_status,
           last_verified_at,
           brand:beverage_brands!inner(id, slug, name, country_of_origin, website_url),
           category:beverage_categories!inner(id, slug, name, parent_category_slug, display_order)`,
          { count: 'exact' },
        )
        .eq('publication_status', 'published')
        .in('verification_status', ['verified', 'manufacturer_supplied']);

      if (params.categorySlug) {
        queryBuilder = queryBuilder.eq('category.slug', params.categorySlug);
      }

      if (params.brandId) {
        queryBuilder = queryBuilder.eq('brand_id', params.brandId);
      }

      const trimmedQuery = params.query?.trim();
      if (trimmedQuery) {
        const escaped = trimmedQuery.replace(/[,%()]/g, ' ');
        queryBuilder = queryBuilder.or(
          `product_name.ilike.%${escaped}%,variant_name.ilike.%${escaped}%`,
        );
      }

      const { data, error, count } = await queryBuilder
        .order('product_name', { ascending: true })
        .range(from, to);

      if (error) {
        throw new CatalogProviderError('query_failed', error.message);
      }

      const items = ((data ?? []) as BeverageRow[])
        .map(mapSummary)
        .filter((item): item is BeverageSummary => item !== null)
        .filter(isPubliclySearchableBeverage);

      const totalCount = count ?? items.length;
      return {
        items,
        page,
        pageSize,
        totalCount,
        hasMore: from + items.length < totalCount,
        isDevelopmentFixtureSet: false,
      };
    },

    async getBeverageDetail(beverageId: string): Promise<BeverageDetail | null> {
      const client = requireClient();

      const { data, error } = await client
        .from('beverages')
        .select(
          `id, product_name, variant_name, market_country_code, abv_percentage, abv_field_status,
           serving_volume_ml, serving_label, ingredients_text, ingredients_field_status,
           image_url, publication_status, verification_status, source_retrieved_at, last_verified_at,
           brand:beverage_brands!inner(id, slug, name, country_of_origin, website_url),
           category:beverage_categories!inner(id, slug, name, parent_category_slug, display_order),
           source:beverage_data_sources!inner(
             id, source_code, source_name, source_type, license_name, license_url,
             attribution_text, terms_reviewed, permitted_for_production
           )`,
        )
        .eq('id', beverageId)
        .eq('publication_status', 'published')
        .in('verification_status', ['verified', 'manufacturer_supplied'])
        .maybeSingle();

      if (error) {
        throw new CatalogProviderError('query_failed', error.message);
      }

      if (!data) {
        return null;
      }

      const row = data as BeverageRow;
      const summary = mapSummary(row);
      const sourceRow = unwrapSingle(row.source);
      if (!summary || !sourceRow || !isPubliclySearchableBeverage(summary)) {
        return null;
      }

      const [{ data: nutritionData }, { data: verificationData }] = await Promise.all([
        client
          .from('beverage_nutrition')
          .select(
            'nutrition_status, basis_volume_ml, total_calories_kcal, carbohydrates_g, sugars_g, protein_g, fat_g, last_verified_at',
          )
          .eq('beverage_id', beverageId)
          .maybeSingle(),
        client
          .from('beverage_verifications')
          .select('id, status, evidence_reference, notes, verified_at')
          .eq('beverage_id', beverageId)
          .in('status', ['verified', 'manufacturer_supplied'])
          .order('verified_at', { ascending: false }),
      ]);

      const nutRow = (nutritionData as NutritionRow | null) ?? null;
      const nutrition: BeverageNutrition = nutRow
        ? {
            nutritionStatus: nutRow.nutrition_status,
            basisVolumeMl: toNullableNumber(nutRow.basis_volume_ml),
            totalCaloriesKcal: toNullableNumber(nutRow.total_calories_kcal),
            carbohydratesG: toNullableNumber(nutRow.carbohydrates_g),
            sugarsG: toNullableNumber(nutRow.sugars_g),
            proteinG: toNullableNumber(nutRow.protein_g),
            fatG: toNullableNumber(nutRow.fat_g),
            lastVerifiedAt: nutRow.last_verified_at,
          }
        : {
            nutritionStatus: 'unknown',
            basisVolumeMl: null,
            totalCaloriesKcal: null,
            carbohydratesG: null,
            sugarsG: null,
            proteinG: null,
            fatG: null,
            lastVerifiedAt: null,
          };

      const verifications: BeverageVerificationRecord[] = (
        (verificationData ?? []) as VerificationRow[]
      ).map((item) => ({
        id: item.id,
        status: item.status,
        evidenceReference: item.evidence_reference,
        notes: item.notes,
        verifiedAt: item.verified_at,
      }));

      return {
        ...summary,
        ingredientsText: row.ingredients_text,
        ingredientsFieldStatus: row.ingredients_field_status,
        source: {
          id: sourceRow.id,
          sourceCode: sourceRow.source_code,
          sourceName: sourceRow.source_name,
          sourceType: sourceRow.source_type,
          licenseName: sourceRow.license_name,
          licenseUrl: sourceRow.license_url,
          attributionText: sourceRow.attribution_text,
          termsReviewed: sourceRow.terms_reviewed,
          permittedForProduction: sourceRow.permitted_for_production,
        },
        sourceRetrievedAt: row.source_retrieved_at,
        nutrition,
        verifications,
      };
    },
  };
}
