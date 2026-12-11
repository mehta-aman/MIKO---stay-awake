import type {
  BeverageBrand,
  BeverageCategory,
  BeverageDetail,
  BeverageSearchParams,
  PaginatedBeverageResult,
} from '@/domain/models/catalogue';

export interface CatalogProviderInfo {
  providerId: string;
  displayName: string;
  isProductionData: boolean;
  isConfigured: boolean;
  notice?: string;
}

export interface CatalogProvider {
  getInfo(): CatalogProviderInfo;
  listCategories(): Promise<readonly BeverageCategory[]>;
  listBrands(categorySlug?: string | null): Promise<readonly BeverageBrand[]>;
  searchBeverages(params: BeverageSearchParams): Promise<PaginatedBeverageResult>;
  getBeverageDetail(beverageId: string): Promise<BeverageDetail | null>;
}

export class CatalogProviderError extends Error {
  readonly code: 'not_configured' | 'query_failed' | 'not_found';

  constructor(code: 'not_configured' | 'query_failed' | 'not_found', message: string) {
    super(message);
    this.name = 'CatalogProviderError';
    this.code = code;
  }
}

/**
 * Enforces publication and verification rules on catalogue queries in addition to server RLS.
 * Draft, rejected, unverified, community_submitted, and archived records never appear publicly.
 */
export function isPubliclySearchableBeverage(item: {
  publicationStatus: string;
  verificationStatus: string;
}): boolean {
  return (
    item.publicationStatus === 'published' &&
    (item.verificationStatus === 'verified' || item.verificationStatus === 'manufacturer_supplied')
  );
}
