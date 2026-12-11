import { useQuery } from '@tanstack/react-query';

import type { BeverageSearchParams } from '@/domain/models/catalogue';
import { resolveCatalogProvider } from '@/services/catalogProvider';

export const catalogQueryKeys = {
  all: ['catalogue'] as const,
  categories: () => [...catalogQueryKeys.all, 'categories'] as const,
  brands: (categorySlug?: string | null) =>
    [...catalogQueryKeys.all, 'brands', categorySlug ?? 'all'] as const,
  search: (params: BeverageSearchParams) => [...catalogQueryKeys.all, 'search', params] as const,
  detail: (id: string) => [...catalogQueryKeys.all, 'detail', id] as const,
};

export function useCatalogCategories() {
  const provider = resolveCatalogProvider();
  return useQuery({
    queryKey: catalogQueryKeys.categories(),
    queryFn: () => provider.listCategories(),
  });
}

export function useCatalogBrands(categorySlug?: string | null) {
  const provider = resolveCatalogProvider();
  return useQuery({
    queryKey: catalogQueryKeys.brands(categorySlug),
    queryFn: () => provider.listBrands(categorySlug),
  });
}

export function useBeverageSearch(params: BeverageSearchParams) {
  const provider = resolveCatalogProvider();
  return useQuery({
    queryKey: catalogQueryKeys.search(params),
    queryFn: () => provider.searchBeverages(params),
  });
}

export function useBeverageDetail(beverageId: string | undefined) {
  const provider = resolveCatalogProvider();
  return useQuery({
    queryKey: catalogQueryKeys.detail(beverageId ?? ''),
    queryFn: () => {
      if (!beverageId) {
        return null;
      }
      return provider.getBeverageDetail(beverageId);
    },
    enabled: Boolean(beverageId),
  });
}
