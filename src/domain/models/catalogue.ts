export type FieldAvailabilityStatus =
  'unknown' | 'not_supplied_by_manufacturer' | 'awaiting_verification' | 'verified';

export type BeveragePublicationStatus = 'draft' | 'published' | 'rejected' | 'archived';

export type BeverageVerificationStatus =
  'verified' | 'manufacturer_supplied' | 'community_submitted' | 'unverified' | 'archived';

export type DataSourceType =
  'official_manufacturer' | 'open_food_facts' | 'manual_verified' | 'user_submission_moderated';

export interface BeverageCategory {
  id: string;
  slug: string;
  name: string;
  parentCategorySlug: string | null;
  displayOrder: number;
}

export interface BeverageBrand {
  id: string;
  slug: string;
  name: string;
  countryOfOrigin: string | null;
  websiteUrl: string | null;
}

export interface BeverageDataSource {
  id: string;
  sourceCode: string;
  sourceName: string;
  sourceType: DataSourceType;
  licenseName: string;
  licenseUrl: string | null;
  attributionText: string;
  termsReviewed: boolean;
  permittedForProduction: boolean;
}

export interface BeverageNutrition {
  nutritionStatus: FieldAvailabilityStatus;
  basisVolumeMl: number | null;
  totalCaloriesKcal: number | null;
  carbohydratesG: number | null;
  sugarsG: number | null;
  proteinG: number | null;
  fatG: number | null;
  lastVerifiedAt: string | null;
}

export interface BeverageVerificationRecord {
  id: string;
  status: BeverageVerificationStatus | 'rejected';
  evidenceReference: string | null;
  notes: string | null;
  verifiedAt: string;
}

export interface BeverageSummary {
  id: string;
  productName: string;
  variantName: string | null;
  brand: BeverageBrand;
  category: BeverageCategory;
  marketCountryCode: string;
  abvPercentage: number | null;
  abvFieldStatus: FieldAvailabilityStatus;
  servingVolumeMl: number | null;
  servingLabel: string | null;
  imageUrl: string | null;
  publicationStatus: BeveragePublicationStatus;
  verificationStatus: BeverageVerificationStatus;
  lastVerifiedAt: string | null;
  isDevelopmentFixture: boolean;
}

export interface BeverageDetail extends BeverageSummary {
  ingredientsText: string | null;
  ingredientsFieldStatus: FieldAvailabilityStatus;
  source: BeverageDataSource;
  sourceRetrievedAt: string;
  nutrition: BeverageNutrition;
  verifications: readonly BeverageVerificationRecord[];
}

export interface BeverageSearchParams {
  query?: string;
  categorySlug?: string | null;
  brandId?: string | null;
  page?: number;
  pageSize?: number;
}

export interface PaginatedBeverageResult {
  items: readonly BeverageSummary[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasMore: boolean;
  isDevelopmentFixtureSet: boolean;
}
