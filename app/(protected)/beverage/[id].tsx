import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoLabel,
  MikoSection,
  MikoText,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
  type StatusBadgeVariant,
} from '@/components';
import {
  calculateAlcoholMetrics,
  formatAlcoholCalories,
  formatEthanolGrams,
} from '@/domain/calculations';
import type { FieldAvailabilityStatus } from '@/domain/models/catalogue';
import { useBeverageDetail } from '@/hooks/useBeverageCatalogue';
import { navigateBackSafely } from '@/navigation/safeBack';

function fieldStatusToBadge(status: FieldAvailabilityStatus): {
  variant: StatusBadgeVariant;
  label: string;
} {
  switch (status) {
    case 'verified':
      return { variant: 'verified', label: 'Verified' };
    case 'awaiting_verification':
      return { variant: 'estimated', label: 'Awaiting verification' };
    case 'not_supplied_by_manufacturer':
      return { variant: 'missing', label: 'Not supplied by manufacturer' };
    case 'unknown':
      return { variant: 'missing', label: 'Unknown' };
  }
}

/**
 * Beverage product detail screen clearly separating verified facts, estimated alcohol-derived
 * calories, and missing/unverified manufacturer fields.
 */
export default function BeverageDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const beverageId = Array.isArray(params.id) ? params.id[0] : params.id;

  const detailQuery = useBeverageDetail(beverageId);

  if (detailQuery.isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Beverage Details"
          onBack={() => navigateBackSafely(router, '/(protected)/explore')}
        />
        <LoadingState message="Loading product details..." />
      </ScreenContainer>
    );
  }

  if (detailQuery.isError) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Beverage Details"
          onBack={() => navigateBackSafely(router, '/(protected)/explore')}
        />
        <ErrorState
          title="Could not load product"
          message={detailQuery.error.message}
          onRetry={() => void detailQuery.refetch()}
        />
      </ScreenContainer>
    );
  }

  const item = detailQuery.data;
  if (!item) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Beverage Details"
          onBack={() => navigateBackSafely(router, '/(protected)/explore')}
        />
        <EmptyState
          title="Beverage unavailable"
          description="This product could not be found or is not published for catalogue viewing."
          actionLabel="Back to Explore"
          onAction={() => navigateBackSafely(router, '/(protected)/explore')}
        />
      </ScreenContainer>
    );
  }

  const abvBadge = fieldStatusToBadge(item.abvFieldStatus);
  const ingredientsBadge = fieldStatusToBadge(item.ingredientsFieldStatus);
  const nutritionBadge = fieldStatusToBadge(item.nutrition.nutritionStatus);

  const alcoholMetrics =
    item.abvPercentage !== null && item.servingVolumeMl !== null
      ? calculateAlcoholMetrics({
          volumeMl: item.servingVolumeMl,
          abvPercentage: item.abvPercentage,
        })
      : null;

  return (
    <ScreenContainer testID="beverage-detail-screen">
      <ScreenHeader
        title={item.productName}
        subtitle={`${item.brand.name} · ${item.category.name}`}
        onBack={() => navigateBackSafely(router, '/(protected)/explore')}
      />

      {item.isDevelopmentFixture ? (
        <MikoCard tone="accent" elevation="none">
          <StatusBadge status="estimated" label="Development fixture record" />
          <MikoCaption tone="primary">
            Shown for development verification only. Not a live production product entry.
          </MikoCaption>
        </MikoCard>
      ) : null}

      <MikoSection title="Product Overview">
        <MikoCard>
          <View style={styles.rows}>
            <View style={styles.rowBetween}>
              <MikoLabel>ABV Percentage</MikoLabel>
              <StatusBadge status={abvBadge.variant} label={abvBadge.label} />
            </View>
            <MikoText>
              {item.abvPercentage !== null ? `${item.abvPercentage}% ABV` : abvBadge.label}
            </MikoText>

            <View style={styles.rowBetween}>
              <MikoLabel>Serving / Package</MikoLabel>
              <MikoCaption>{item.marketCountryCode}</MikoCaption>
            </View>
            <MikoText>
              {item.servingVolumeMl !== null
                ? `${item.servingVolumeMl} ml${item.servingLabel ? ` (${item.servingLabel})` : ''}`
                : 'Serving volume not recorded'}
            </MikoText>
          </View>
        </MikoCard>
      </MikoSection>

      <MikoSection
        title="Calculated Alcohol & Energy"
        subtitle="Distinguished from total product nutrition"
      >
        <MikoCard>
          {alcoholMetrics && alcoholMetrics.ok ? (
            <View style={styles.rows}>
              <View style={styles.rowBetween}>
                <MikoLabel>Pure ethanol per serving</MikoLabel>
                <StatusBadge status="estimated" label="Calculated" />
              </View>
              <MikoHeading level="h3">
                {formatEthanolGrams(alcoholMetrics.ethanolGrams)}
              </MikoHeading>
              <MikoCaption>
                Estimated alcohol-derived energy:{' '}
                {formatAlcoholCalories(alcoholMetrics.alcoholCalories)}
              </MikoCaption>
            </View>
          ) : (
            <MikoCaption>
              Pure ethanol and alcohol-derived calories cannot be calculated until valid ABV and
              serving volume are available.
            </MikoCaption>
          )}
        </MikoCard>
      </MikoSection>

      <MikoSection title="Ingredients">
        <MikoCard>
          <View style={styles.rows}>
            <StatusBadge status={ingredientsBadge.variant} label={ingredientsBadge.label} />
            <MikoText variant="bodySmall" tone={item.ingredientsText ? 'primary' : 'secondary'}>
              {item.ingredientsText ?? `Ingredients: ${ingredientsBadge.label}.`}
            </MikoText>
          </View>
        </MikoCard>
      </MikoSection>

      <MikoSection title="Product Nutrition">
        <MikoCard>
          <View style={styles.rows}>
            <StatusBadge status={nutritionBadge.variant} label={nutritionBadge.label} />
            {item.nutrition.nutritionStatus === 'verified' ? (
              <View style={styles.rows}>
                <MikoCaption>Basis volume: {item.nutrition.basisVolumeMl ?? '-'} ml</MikoCaption>
                <MikoText variant="bodySmall">
                  Total energy: {item.nutrition.totalCaloriesKcal ?? 'Unknown'} kcal · Carbs:{' '}
                  {item.nutrition.carbohydratesG ?? 'Unknown'} g · Sugars:{' '}
                  {item.nutrition.sugarsG ?? 'Unknown'} g
                </MikoText>
              </View>
            ) : (
              <MikoText variant="bodySmall" tone="secondary">
                Total product nutrition is {nutritionBadge.label.toLowerCase()}. MIKO never
                fabricates missing nutrition facts.
              </MikoText>
            )}
          </View>
        </MikoCard>
      </MikoSection>

      <MikoSection title="Source & Verification Provenance">
        <MikoCard>
          <View style={styles.rows}>
            <MikoLabel>{item.source.sourceName}</MikoLabel>
            <MikoCaption>License: {item.source.licenseName}</MikoCaption>
            <MikoCaption>{item.source.attributionText}</MikoCaption>
            <MikoCaption>Last verified: {item.lastVerifiedAt ?? 'Not yet verified'}</MikoCaption>
          </View>
        </MikoCard>
      </MikoSection>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rows: {
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
