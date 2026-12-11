import type {
  BeverageBrand,
  BeverageCategory,
  BeverageDetail,
  BeverageSearchParams,
  PaginatedBeverageResult,
} from '@/domain/models/catalogue';
import {
  isPubliclySearchableBeverage,
  type CatalogProvider,
  type CatalogProviderInfo,
} from './types';

/**
 * STRICTLY DEVELOPMENT / TEST FIXTURE DATA.
 * Never represents verified production product data. Kept isolated from production queries.
 */
const DEV_FIXTURE_CATEGORIES: readonly BeverageCategory[] = [
  { id: 'cat-beer', slug: 'beer', name: 'Beer', parentCategorySlug: null, displayOrder: 10 },
  { id: 'cat-wine', slug: 'wine', name: 'Wine', parentCategorySlug: null, displayOrder: 20 },
  {
    id: 'cat-spirits',
    slug: 'spirits',
    name: 'Spirits',
    parentCategorySlug: null,
    displayOrder: 30,
  },
  { id: 'cat-cider', slug: 'cider', name: 'Cider', parentCategorySlug: null, displayOrder: 40 },
  {
    id: 'cat-rtd',
    slug: 'ready-to-drink',
    name: 'Ready-to-drink',
    parentCategorySlug: null,
    displayOrder: 50,
  },
  { id: 'cat-other', slug: 'other', name: 'Other', parentCategorySlug: null, displayOrder: 90 },
];

const DEV_FIXTURE_BRANDS: readonly BeverageBrand[] = [
  {
    id: 'brand-dev-1',
    slug: 'dev-sample-brewery',
    name: 'Sample Fixture Brewery',
    countryOfOrigin: 'IN',
    websiteUrl: null,
  },
  {
    id: 'brand-dev-2',
    slug: 'dev-sample-vineyard',
    name: 'Sample Fixture Vineyard',
    countryOfOrigin: 'IN',
    websiteUrl: null,
  },
  {
    id: 'brand-dev-3',
    slug: 'dev-sample-distillery',
    name: 'Sample Fixture Distillery',
    countryOfOrigin: 'IN',
    websiteUrl: null,
  },
];

const DEV_FIXTURE_SOURCE = {
  id: 'src-dev-fixture',
  sourceCode: 'dev_fixture_only',
  sourceName: 'Development Fixture Registry',
  sourceType: 'manual_verified' as const,
  licenseName: 'Internal Development Fixture (Not Production)',
  licenseUrl: null,
  attributionText: 'Development fixture record used only while remote Supabase is unconfigured.',
  termsReviewed: false,
  permittedForProduction: false,
};

const DEV_FIXTURE_BEVERAGES: readonly BeverageDetail[] = [
  {
    id: 'fix-beer-lager',
    productName: 'Sample Fixture Crisp Lager',
    variantName: '330 ml bottle',
    brand: DEV_FIXTURE_BRANDS[0]!,
    category: DEV_FIXTURE_CATEGORIES[0]!,
    marketCountryCode: 'IN',
    abvPercentage: 5.0,
    abvFieldStatus: 'verified',
    servingVolumeMl: 330,
    servingLabel: '1 bottle (330 ml)',
    imageUrl: null,
    publicationStatus: 'published',
    verificationStatus: 'verified',
    lastVerifiedAt: '2026-12-01T00:00:00Z',
    isDevelopmentFixture: true,
    ingredientsText: 'Water, malted barley, hops, yeast',
    ingredientsFieldStatus: 'verified',
    source: DEV_FIXTURE_SOURCE,
    sourceRetrievedAt: '2026-12-01T00:00:00Z',
    nutrition: {
      nutritionStatus: 'not_supplied_by_manufacturer',
      basisVolumeMl: null,
      totalCaloriesKcal: null,
      carbohydratesG: null,
      sugarsG: null,
      proteinG: null,
      fatG: null,
      lastVerifiedAt: null,
    },
    verifications: [
      {
        id: 'ver-fix-1',
        status: 'verified',
        evidenceReference: 'dev-fixture-record-1',
        notes: 'Development fixture illustrating missing manufacturer nutrition.',
        verifiedAt: '2026-12-01T00:00:00Z',
      },
    ],
  },
  {
    id: 'fix-wine-red',
    productName: 'Sample Fixture Reserve Red Wine',
    variantName: '150 ml glass',
    brand: DEV_FIXTURE_BRANDS[1]!,
    category: DEV_FIXTURE_CATEGORIES[1]!,
    marketCountryCode: 'IN',
    abvPercentage: 13.5,
    abvFieldStatus: 'verified',
    servingVolumeMl: 150,
    servingLabel: '1 standard pour (150 ml)',
    imageUrl: null,
    publicationStatus: 'published',
    verificationStatus: 'manufacturer_supplied',
    lastVerifiedAt: '2026-12-01T00:00:00Z',
    isDevelopmentFixture: true,
    ingredientsText: null,
    ingredientsFieldStatus: 'unknown',
    source: DEV_FIXTURE_SOURCE,
    sourceRetrievedAt: '2026-12-01T00:00:00Z',
    nutrition: {
      nutritionStatus: 'unknown',
      basisVolumeMl: null,
      totalCaloriesKcal: null,
      carbohydratesG: null,
      sugarsG: null,
      proteinG: null,
      fatG: null,
      lastVerifiedAt: null,
    },
    verifications: [],
  },
  {
    id: 'fix-spirit-gin',
    productName: 'Sample Fixture Botanical Gin',
    variantName: '30 ml measure',
    brand: DEV_FIXTURE_BRANDS[2]!,
    category: DEV_FIXTURE_CATEGORIES[2]!,
    marketCountryCode: 'IN',
    abvPercentage: 42.8,
    abvFieldStatus: 'verified',
    servingVolumeMl: 30,
    servingLabel: '1 measure (30 ml)',
    imageUrl: null,
    publicationStatus: 'published',
    verificationStatus: 'verified',
    lastVerifiedAt: '2026-12-01T00:00:00Z',
    isDevelopmentFixture: true,
    ingredientsText: null,
    ingredientsFieldStatus: 'not_supplied_by_manufacturer',
    source: DEV_FIXTURE_SOURCE,
    sourceRetrievedAt: '2026-12-01T00:00:00Z',
    nutrition: {
      nutritionStatus: 'verified',
      basisVolumeMl: 30,
      totalCaloriesKcal: 63,
      carbohydratesG: 0,
      sugarsG: 0,
      proteinG: 0,
      fatG: 0,
      lastVerifiedAt: '2026-12-01T00:00:00Z',
    },
    verifications: [],
  },
  // Non-published / unverified records below must NEVER be returned by public catalogue queries.
  {
    id: 'fix-draft-hidden',
    productName: 'Draft Unverified Beverage',
    variantName: null,
    brand: DEV_FIXTURE_BRANDS[0]!,
    category: DEV_FIXTURE_CATEGORIES[0]!,
    marketCountryCode: 'IN',
    abvPercentage: null,
    abvFieldStatus: 'awaiting_verification',
    servingVolumeMl: null,
    servingLabel: null,
    imageUrl: null,
    publicationStatus: 'draft',
    verificationStatus: 'unverified',
    lastVerifiedAt: null,
    isDevelopmentFixture: true,
    ingredientsText: null,
    ingredientsFieldStatus: 'unknown',
    source: DEV_FIXTURE_SOURCE,
    sourceRetrievedAt: '2026-12-01T00:00:00Z',
    nutrition: {
      nutritionStatus: 'unknown',
      basisVolumeMl: null,
      totalCaloriesKcal: null,
      carbohydratesG: null,
      sugarsG: null,
      proteinG: null,
      fatG: null,
      lastVerifiedAt: null,
    },
    verifications: [],
  },
];

/**
 * Isolated development-only fixture provider. Never runs in production mode.
 */
export function createDevFixtureCatalogProvider(): CatalogProvider {
  return {
    getInfo(): CatalogProviderInfo {
      return {
        providerId: 'dev-fixtures',
        displayName: 'Development Fixture Catalogue',
        isProductionData: false,
        isConfigured: true,
        notice:
          'Showing clearly marked development fixtures because Supabase is not configured. Not production product data.',
      };
    },

    async listCategories() {
      return DEV_FIXTURE_CATEGORIES;
    },

    async listBrands(categorySlug?: string | null) {
      if (!categorySlug) {
        return DEV_FIXTURE_BRANDS;
      }
      const matchingBrandIds = new Set(
        DEV_FIXTURE_BEVERAGES.filter(isPubliclySearchableBeverage)
          .filter((item) => item.category.slug === categorySlug)
          .map((item) => item.brand.id),
      );
      return DEV_FIXTURE_BRANDS.filter((b) => matchingBrandIds.has(b.id));
    },

    async searchBeverages(params: BeverageSearchParams): Promise<PaginatedBeverageResult> {
      const page = Math.max(1, params.page ?? 1);
      const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 20));
      const normalizedQuery = params.query?.trim().toLowerCase() ?? '';

      const filtered = DEV_FIXTURE_BEVERAGES.filter(isPubliclySearchableBeverage).filter((item) => {
        if (params.categorySlug && item.category.slug !== params.categorySlug) {
          return false;
        }
        if (params.brandId && item.brand.id !== params.brandId) {
          return false;
        }
        if (normalizedQuery) {
          const hay =
            `${item.productName} ${item.variantName ?? ''} ${item.brand.name}`.toLowerCase();
          if (!hay.includes(normalizedQuery)) {
            return false;
          }
        }
        return true;
      });

      const start = (page - 1) * pageSize;
      const items = filtered.slice(start, start + pageSize);

      return {
        items,
        page,
        pageSize,
        totalCount: filtered.length,
        hasMore: start + items.length < filtered.length,
        isDevelopmentFixtureSet: true,
      };
    },

    async getBeverageDetail(beverageId: string): Promise<BeverageDetail | null> {
      const found = DEV_FIXTURE_BEVERAGES.find(
        (item) => item.id === beverageId && isPubliclySearchableBeverage(item),
      );
      return found ?? null;
    },
  };
}
