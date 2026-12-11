import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PureAlcoholUnit, VolumeUnit } from '@/config/defaults';
import {
  MikoCaption,
  MikoCard,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SelectField,
  type SelectOption,
} from '@/components';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { useMikoTheme, type ThemeMode } from '@/theme';

const LANGUAGE_OPTIONS: readonly SelectOption<string>[] = [
  { label: 'English (India)', value: 'en-IN', description: 'Default regional English' },
];

const VOLUME_OPTIONS: readonly SelectOption<VolumeUnit>[] = [
  { label: 'Millilitres (ml)', value: 'ml', description: 'Default metric volume' },
  { label: 'Fluid ounces (fl oz)', value: 'fl_oz', description: 'Optional US/imperial volume' },
];

const ALCOHOL_UNIT_OPTIONS: readonly SelectOption<PureAlcoholUnit>[] = [
  { label: 'Grams (g)', value: 'grams', description: 'Default pure ethanol mass' },
  { label: 'Ounces (oz)', value: 'oz', description: 'Optional imperial mass' },
];

const APPEARANCE_OPTIONS: readonly SelectOption<ThemeMode>[] = [
  { label: 'Warm Ivory (Light)', value: 'light', description: 'Default MIKO warm appearance' },
  { label: 'Espresso (Dark)', value: 'dark', description: 'Warm low-light appearance' },
];

/** Regional, measurement unit, and appearance preferences step. */
export default function OnboardingPreferencesScreen() {
  const router = useRouter();
  const { setMode } = useMikoTheme();
  const savedPreferences = useAppSessionStore((state) => state.onboarding.preferences);
  const savePreferences = useAppSessionStore((state) => state.savePreferences);

  const [locale, setLocale] = useState(savedPreferences.locale);
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>(savedPreferences.volumeUnit);
  const [pureAlcoholUnit, setPureAlcoholUnit] = useState<PureAlcoholUnit>(
    savedPreferences.pureAlcoholUnit,
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(savedPreferences.themeMode);

  const handleSave = async () => {
    await savePreferences({
      locale,
      volumeUnit,
      pureAlcoholUnit,
      concentrationUnit: 'abv_percentage',
      themeMode,
    });
    router.replace('/onboarding/consent' as never);
  };

  return (
    <ScreenContainer testID="onboarding-preferences-screen">
      <ScreenHeader
        title="Preferences"
        subtitle="You can adjust these settings anytime later."
        onBack={() => router.replace('/onboarding/eligibility' as never)}
      />

      <MikoCard>
        <View style={styles.form}>
          <SelectField
            label="Language & Locale"
            value={locale}
            options={LANGUAGE_OPTIONS}
            onSelect={setLocale}
          />

          <SelectField
            label="Beverage Volume Unit"
            value={volumeUnit}
            options={VOLUME_OPTIONS}
            onSelect={setVolumeUnit}
          />

          <SelectField
            label="Pure Alcohol Unit"
            value={pureAlcoholUnit}
            options={ALCOHOL_UNIT_OPTIONS}
            onSelect={setPureAlcoholUnit}
          />

          <View style={styles.fixedRow}>
            <MikoText variant="label">Alcohol Concentration</MikoText>
            <MikoCaption>ABV percentage (%)</MikoCaption>
          </View>

          <SelectField
            label="Appearance"
            value={themeMode}
            options={APPEARANCE_OPTIONS}
            onSelect={(nextMode) => {
              setThemeMode(nextMode);
              setMode(nextMode);
            }}
            testID="preferences-appearance-select"
          />

          <PrimaryButton
            label="Continue to privacy & consent"
            onPress={handleSave}
            fullWidth
            size="lg"
            testID="preferences-continue-button"
          />
        </View>
      </MikoCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 14,
  },
  fixedRow: {
    gap: 4,
    paddingVertical: 4,
  },
});
