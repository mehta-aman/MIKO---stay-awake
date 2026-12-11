import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoLabel,
  MikoText,
  ScreenContainer,
  ScreenHeader,
  SearchInput,
  SecondaryButton,
  SelectField,
  StatusBadge,
  type SelectOption,
} from '@/components';
import { ProtectedBottomNav } from '@/components/insights/ProtectedBottomNav';
import type {
  BeverageVerificationStatus,
  FieldAvailabilityStatus,
} from '@/domain/models/catalogue';
import {
  useBeverageSearch,
  useCatalogBrands,
  useCatalogCategories,
} from '@/hooks/useBeverageCatalogue';
import { resolveCatalogProvider } from '@/services/catalogProvider';
import { navigateBackSafely } from '@/navigation/safeBack';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

function mapVerificationBadge(status: BeverageVerificationStatus) {
  if (status === 'verified' || status === 'manufacturer_supplied') {
    return {
      variant: 'verified' as const,
      label: status === 'verified' ? 'Verified' : 'Manufacturer',
    };
  }
  return { variant: 'missing' as const, label: status };
}

function formatAbvSummary(abv: number | null, status: FieldAvailabilityStatus): string {
  if (abv !== null) {
    return `${abv}% ABV`;
  }
  if (status === 'not_supplied_by_manufacturer') {
    return 'ABV not supplied';
  }
  if (status === 'awaiting_verification') {
    return 'ABV awaiting verification';
  }
  return 'ABV unknown';
}

/**
 * Searchable, paginated beverage catalogue browser (Phase 3).
 * Distinguishes development fixtures from live verified PostgreSQL catalogue data.
 */
export default function ExploreCatalogueScreen() {
  const router = useRouter();
  const { theme } = useMikoTheme();
  const providerInfo = resolveCatalogProvider().getInfo();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const categoriesQuery = useCatalogCategories();
  const brandsQuery = useCatalogBrands(selectedCategory);
  const searchQuery = useBeverageSearch({
    query,
    categorySlug: selectedCategory,
    brandId: selectedBrandId,
    page,
    pageSize: 10,
  });

  const brandOptions = useMemo<readonly SelectOption[]>(() => {
    const items = (brandsQuery.data ?? []).map((brand) => ({
      label: brand.name,
      value: brand.id,
      description: brand.countryOfOrigin ?? undefined,
    }));
    return [{ label: 'All brands', value: '__ALL__' }, ...items];
  }, [brandsQuery.data]);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScreenContainer testID="explore-catalogue-screen" edges={['top']}>
        <ScreenHeader
          title="Explore Beverages"
          subtitle="Verified product details & source provenance"
          onBack={() => navigateBackSafely(router, '/(protected)/home')}
        />

        {!providerInfo.isProductionData ? (
          <MikoCard tone="accent" elevation="none" testID="dev-fixture-notice">
            <View style={styles.noticeStack}>
              <StatusBadge status="estimated" label="Development fixtures active" />
              <MikoCaption tone="primary">
                {providerInfo.notice ??
                  'Showing labeled development fixtures because Supabase is not configured.'}
              </MikoCaption>
            </View>
          </MikoCard>
        ) : null}

        <View style={styles.filterStack}>
          <SearchInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setPage(1);
            }}
            placeholder="Search product, variant, or brand"
            testID="explore-search-input"
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <CategoryChip
              label="All"
              active={selectedCategory === null}
              onPress={() => {
                setSelectedCategory(null);
                setSelectedBrandId(null);
                setPage(1);
              }}
            />
            {(categoriesQuery.data ?? []).map((cat) => (
              <CategoryChip
                key={cat.id}
                label={cat.name}
                active={selectedCategory === cat.slug}
                onPress={() => {
                  setSelectedCategory(cat.slug);
                  setSelectedBrandId(null);
                  setPage(1);
                }}
              />
            ))}
          </ScrollView>

          <SelectField
            label="Brand"
            value={selectedBrandId ?? '__ALL__'}
            options={brandOptions}
            onSelect={(value) => {
              setSelectedBrandId(value === '__ALL__' ? null : value);
              setPage(1);
            }}
            testID="explore-brand-select"
          />
        </View>

        {searchQuery.isLoading ? (
          <LoadingState message="Loading beverage catalogue..." />
        ) : searchQuery.isError ? (
          <ErrorState
            title="Could not load catalogue"
            message={searchQuery.error.message}
            onRetry={() => void searchQuery.refetch()}
          />
        ) : (searchQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyState
            title="No matching beverages"
            description="Try clearing your search or choosing another category."
            actionLabel="Reset filters"
            onAction={() => {
              setQuery('');
              setSelectedCategory(null);
              setSelectedBrandId(null);
              setPage(1);
            }}
          />
        ) : (
          <View style={styles.listStack}>
            {searchQuery.data!.items.map((item) => {
              const badge = mapVerificationBadge(item.verificationStatus);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => router.push(`/(protected)/beverage/${item.id}` as never)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.productName} by ${item.brand.name}`}
                  style={({ pressed }) => ({
                    opacity: pressed ? theme.motion.pressedOpacity : 1,
                  })}
                  testID={`beverage-card-${item.id}`}
                >
                  <MikoCard>
                    <View style={styles.cardHeader}>
                      <View style={styles.cardTitleBlock}>
                        <MikoHeading level="h3">{item.productName}</MikoHeading>
                        <MikoCaption>
                          {item.brand.name} · {item.category.name}
                          {item.variantName ? ` · ${item.variantName}` : ''}
                        </MikoCaption>
                      </View>
                      <StatusBadge status={badge.variant} label={badge.label} />
                    </View>

                    <View style={styles.metaRow}>
                      <MikoLabel>
                        {formatAbvSummary(item.abvPercentage, item.abvFieldStatus)}
                      </MikoLabel>
                      {item.servingVolumeMl !== null ? (
                        <MikoCaption>{item.servingVolumeMl} ml</MikoCaption>
                      ) : null}
                      {item.isDevelopmentFixture ? (
                        <StatusBadge status="estimated" label="Dev fixture" />
                      ) : null}
                    </View>
                  </MikoCard>
                </Pressable>
              );
            })}

            <View style={styles.paginationRow}>
              <SecondaryButton
                label="Previous"
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
              />
              <MikoText variant="caption">
                Page {searchQuery.data!.page} ({searchQuery.data!.totalCount} total)
              </MikoText>
              <SecondaryButton
                label="Next"
                disabled={!searchQuery.data!.hasMore}
                onPress={() => setPage((p) => p + 1)}
              />
            </View>
          </View>
        )}
      </ScreenContainer>
      <ProtectedBottomNav activeKey="explore" />
    </View>
  );
}

function CategoryChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { theme } = useMikoTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} category filter`}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        {
          minHeight: TOUCH_TARGET_MIN_SIZE,
          borderRadius: theme.radii.pill,
          borderColor: active ? theme.colors.accentPrimary : theme.colors.borderSubtle,
          backgroundColor: active ? theme.colors.accentPrimary : theme.colors.surface,
          paddingHorizontal: theme.spacing.md,
          opacity: pressed ? theme.motion.pressedOpacity : 1,
        },
      ]}
    >
      <MikoCaption
        style={{
          color: active ? theme.colors.accentOnPrimary : theme.colors.textPrimary,
          fontFamily: theme.typography.fonts.bodySemiBold,
        }}
      >
        {label}
      </MikoCaption>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  noticeStack: {
    gap: 6,
  },
  filterStack: {
    gap: 12,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  listStack: {
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardTitleBlock: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
