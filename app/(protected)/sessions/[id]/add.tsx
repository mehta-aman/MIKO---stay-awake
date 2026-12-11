import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
  MikoTextInput,
  PrimaryButton,
  QuantityInput,
  ScreenContainer,
  ScreenHeader,
  SearchInput,
  SecondaryButton,
  StatusBadge,
  TertiaryButton,
} from '@/components';
import {
  computeConsumptionEntryMetrics,
  formatAlcoholCalories,
  formatEthanolGrams,
} from '@/domain/calculations';
import type { BeverageSummary } from '@/domain/models/catalogue';
import { useBeverageSearch } from '@/hooks/useBeverageCatalogue';
import { useAddCustomEntry, useAddEntryFromCatalogue } from '@/hooks/useConsumption';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { navigateBackSafely } from '@/navigation/safeBack';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

const QUICK_VOLUMES_ML = [30, 60, 150, 330, 500] as const;

/**
 * Add Beverage screen supporting verified catalogue selection, manual volume entry,
 * unavailable-ABV disclosure, live calculation preview, and offline-first saving.
 */
export default function AddBeverageToSessionScreen() {
  const router = useRouter();
  const { theme } = useMikoTheme();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
  const user = useAppSessionStore((state) => state.user);

  const [mode, setMode] = useState<'catalogue' | 'manual'>('catalogue');
  const [searchText, setSearchText] = useState('');
  const [selectedBeverage, setSelectedBeverage] = useState<BeverageSummary | null>(null);
  const [manualName, setManualName] = useState('');
  const [manualAbv, setManualAbv] = useState('');
  const [volumeText, setVolumeText] = useState('330');
  const [consumedAtText, setConsumedAtText] = useState(() => new Date().toISOString());
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const searchQuery = useBeverageSearch({ query: searchText, page: 1, pageSize: 8 });
  const addFromCatalogue = useAddEntryFromCatalogue(user?.id, sessionId ?? '');
  const addCustomEntry = useAddCustomEntry(user?.id, sessionId ?? '');

  const effectiveAbv = useMemo(() => {
    if (mode === 'catalogue') {
      if (!selectedBeverage) return null;
      return selectedBeverage.abvPercentage !== null
        ? selectedBeverage.abvPercentage
        : manualAbv.trim().length > 0
          ? Number(manualAbv)
          : null;
    }
    return manualAbv.trim().length > 0 ? Number(manualAbv) : null;
  }, [manualAbv, mode, selectedBeverage]);

  const parsedVolume = volumeText.trim().length > 0 ? Number(volumeText) : null;

  const calculationPreview = useMemo(() => {
    if (parsedVolume === null || effectiveAbv === null) {
      return null;
    }
    return computeConsumptionEntryMetrics(parsedVolume, effectiveAbv);
  }, [effectiveAbv, parsedVolume]);

  const handleSelectBeverage = (item: BeverageSummary) => {
    setSelectedBeverage(item);
    setFormError(null);
    if (item.servingVolumeMl !== null) {
      setVolumeText(String(item.servingVolumeMl));
    }
    if (item.abvPercentage === null) {
      setManualAbv('');
    }
  };

  const handleSave = async () => {
    setFormError(null);
    if (!sessionId || !user?.id) {
      setFormError('An active authenticated session is required.');
      return;
    }

    const vol = Number(volumeText);
    if (!Number.isFinite(vol) || vol < 0 || volumeText.trim().length === 0) {
      setFormError('Enter a valid non-negative volume in ml.');
      return;
    }

    try {
      if (mode === 'catalogue') {
        if (!selectedBeverage) {
          setFormError('Select a beverage from the catalogue or switch to manual entry.');
          return;
        }
        const abvOverride = selectedBeverage.abvPercentage === null ? Number(manualAbv) : undefined;
        if (
          selectedBeverage.abvPercentage === null &&
          (manualAbv.trim().length === 0 || !Number.isFinite(abvOverride))
        ) {
          setFormError(
            'ABV is unavailable for this product. Enter the ABV % from the label before calculating.',
          );
          return;
        }

        await addFromCatalogue.mutateAsync({
          beverage: selectedBeverage,
          volumeMl: vol,
          overrideAbvPercentage: abvOverride,
          consumedAt: consumedAtText.trim(),
          notes: notes.trim() || null,
        });
      } else {
        const abv = Number(manualAbv);
        if (!manualName.trim()) {
          setFormError('Enter a beverage name.');
          return;
        }
        if (manualAbv.trim().length === 0 || !Number.isFinite(abv) || abv < 0 || abv > 100) {
          setFormError('Enter a valid ABV percentage between 0 and 100.');
          return;
        }

        await addCustomEntry.mutateAsync({
          beverageId: null,
          beverageNameSnapshot: manualName.trim(),
          brandNameSnapshot: null,
          categoryNameSnapshot: 'Custom',
          abvPercentageSnapshot: abv,
          sourceNameSnapshot: 'User entered',
          verificationStatusSnapshot: 'unverified',
          volumeMl: vol,
          consumedAt: consumedAtText.trim(),
          notes: notes.trim() || null,
        });
      }

      router.replace(`/(protected)/sessions/${sessionId}` as never);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save entry.');
    }
  };

  const saving = addFromCatalogue.isPending || addCustomEntry.isPending;

  return (
    <ScreenContainer testID="add-beverage-screen">
      <ScreenHeader
        title="Add Beverage"
        subtitle="Record volume, ABV snapshot, and time"
        onBack={() =>
          navigateBackSafely(
            router,
            sessionId ? `/(protected)/sessions/${sessionId}` : '/(protected)/sessions',
          )
        }
      />

      <View style={styles.modeRow}>
        <PrimaryButton
          label="Catalogue"
          onPress={() => {
            setMode('catalogue');
            setFormError(null);
          }}
          style={{
            flex: 1,
            opacity: mode === 'catalogue' ? 1 : 0.6,
          }}
          testID="add-mode-catalogue"
        />
        <SecondaryButton
          label="Custom Entry"
          onPress={() => {
            setMode('manual');
            setFormError(null);
          }}
          style={{
            flex: 1,
            borderColor: mode === 'manual' ? theme.colors.accentPrimary : theme.colors.borderStrong,
          }}
          testID="add-mode-manual"
        />
      </View>

      {formError ? (
        <ErrorState title="Check entry details" message={formError} showMascot={false} />
      ) : null}

      {mode === 'catalogue' ? (
        <MikoSection title="1. Select Beverage">
          <SearchInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search verified beverages"
            testID="add-beverage-search-input"
          />

          {searchQuery.isLoading ? (
            <LoadingState message="Searching catalogue..." />
          ) : (searchQuery.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="No matching beverages"
              description="Try another search or switch to Custom Entry."
              showMascot={false}
            />
          ) : (
            <View style={styles.resultsList}>
              {searchQuery.data!.items.map((item) => {
                const isSelected = selectedBeverage?.id === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleSelectBeverage(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    testID={`select-beverage-${item.id}`}
                  >
                    <MikoCard
                      tone={isSelected ? 'accent' : 'default'}
                      elevation={isSelected ? 'card' : 'soft'}
                    >
                      <View style={styles.itemRow}>
                        <View style={styles.itemInfo}>
                          <MikoLabel>{item.productName}</MikoLabel>
                          <MikoCaption>
                            {item.brand.name} · {item.category.name}
                          </MikoCaption>
                          <MikoCaption tone="primary">
                            {item.abvPercentage !== null
                              ? `${item.abvPercentage}% ABV`
                              : 'ABV unavailable — manual ABV required'}
                          </MikoCaption>
                        </View>
                        <StatusBadge
                          status={
                            item.verificationStatus === 'verified' ||
                            item.verificationStatus === 'manufacturer_supplied'
                              ? 'verified'
                              : 'missing'
                          }
                          label={item.verificationStatus}
                        />
                      </View>
                    </MikoCard>
                  </Pressable>
                );
              })}
            </View>
          )}
        </MikoSection>
      ) : (
        <MikoSection title="1. Beverage Details">
          <MikoCard>
            <View style={styles.stack}>
              <MikoTextInput
                label="Beverage name"
                required
                value={manualName}
                onChangeText={setManualName}
                placeholder="e.g., House Lager"
                testID="manual-beverage-name-input"
              />
              <QuantityInput
                label="ABV percentage"
                value={manualAbv}
                onChangeText={setManualAbv}
                unit="%"
                step={0.5}
                min={0}
                max={100}
                testID="manual-abv-input"
              />
            </View>
          </MikoCard>
        </MikoSection>
      )}

      {mode === 'catalogue' && selectedBeverage && selectedBeverage.abvPercentage === null ? (
        <MikoCard tone="accent" elevation="none">
          <View style={styles.stack}>
            <StatusBadge status="missing" label="ABV unavailable" />
            <MikoCaption tone="primary">
              This beverage does not have a verified ABV yet. Enter the ABV % printed on the product
              before calculating.
            </MikoCaption>
            <QuantityInput
              label="Observed ABV percentage"
              value={manualAbv}
              onChangeText={setManualAbv}
              unit="%"
              step={0.5}
              min={0}
              max={100}
              testID="missing-abv-override-input"
            />
          </View>
        </MikoCard>
      ) : null}

      <MikoSection title="2. Volume & Time">
        <MikoCard>
          <View style={styles.stack}>
            <QuantityInput
              label="Volume consumed"
              value={volumeText}
              onChangeText={setVolumeText}
              unit="ml"
              step={30}
              min={0}
              testID="entry-volume-input"
            />

            <View style={styles.presetsRow}>
              {QUICK_VOLUMES_ML.map((preset) => {
                const isSelected = volumeText.trim() === String(preset);
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setVolumeText(String(preset))}
                    accessibilityRole="button"
                    accessibilityLabel={`Set ${preset} ml`}
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.presetChip,
                      {
                        borderRadius: theme.radii.pill,
                        backgroundColor: isSelected
                          ? theme.colors.accentMuted
                          : theme.colors.surfaceSubtle,
                        borderColor: isSelected
                          ? theme.colors.accentPrimary
                          : theme.colors.borderSubtle,
                      },
                    ]}
                  >
                    <MikoCaption tone="primary">{preset} ml</MikoCaption>
                  </Pressable>
                );
              })}
            </View>

            <MikoTextInput
              label="Consumption time (ISO)"
              value={consumedAtText}
              onChangeText={setConsumedAtText}
              helperText="Defaults to current timestamp"
              testID="entry-time-input"
            />

            <MikoTextInput
              label="Notes (optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional personal note"
              maxLength={500}
              testID="entry-notes-input"
            />
          </View>
        </MikoCard>
      </MikoSection>

      <MikoSection
        title="3. Calculation Preview"
        subtitle="Exact formula · rounded for display only"
      >
        <MikoCard tone="elevated" elevation="soft" testID="calculation-preview-card">
          {calculationPreview && calculationPreview.ok ? (
            <View style={styles.stack}>
              <View style={styles.itemRow}>
                <MikoLabel>Pure alcohol</MikoLabel>
                <StatusBadge status="estimated" label="Calculated" />
              </View>
              <MikoHeading level="h2">
                {formatEthanolGrams(calculationPreview.ethanolGrams)}
              </MikoHeading>
              <MikoCaption>
                Estimated alcohol-derived calories:{' '}
                {formatAlcoholCalories(calculationPreview.alcoholCalories)}
              </MikoCaption>
              <MikoCaption>
                Unrounded ethanol: {calculationPreview.ethanolGramsExact} g · Alcohol-derived
                calories are not total beverage calories.
              </MikoCaption>
            </View>
          ) : (
            <MikoText variant="bodySmall" tone="secondary">
              {calculationPreview && !calculationPreview.ok
                ? calculationPreview.message
                : 'Select a beverage (or enter ABV %) and volume in ml to calculate ethanol grams.'}
            </MikoText>
          )}
        </MikoCard>
      </MikoSection>

      <View style={styles.actions}>
        <PrimaryButton
          label="Save drink entry"
          onPress={handleSave}
          loading={saving}
          fullWidth
          size="lg"
          testID="save-entry-button"
        />
        <TertiaryButton
          label="Cancel"
          onPress={() =>
            navigateBackSafely(
              router,
              sessionId ? `/(protected)/sessions/${sessionId}` : '/(protected)/sessions',
            )
          }
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  modeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  resultsList: {
    gap: 10,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  stack: {
    gap: 12,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    minHeight: TOUCH_TARGET_MIN_SIZE,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    justifyContent: 'center',
  },
  actions: {
    gap: 8,
    alignItems: 'center',
  },
});
