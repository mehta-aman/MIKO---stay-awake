import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PhaseZeroFoundationScreen from '../app/index';
import { APP_DEFAULTS, DEFAULT_APP_LOCALE, DEFAULT_MEASUREMENT_UNITS } from '@/config/defaults';
import { getPublicEnvConfig } from '@/config/env';
import { darkTheme, lightTheme, mikoPalette, typography } from '@/theme';
import { BRAND_ASSET_SLOTS } from '@/theme/assets';

const TEST_INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('Phase 0 Foundation', () => {
  it('renders MIKO brand identity, palette swatches, defaults, and non-diagnostic notice', async () => {
    await render(
      <SafeAreaProvider initialMetrics={TEST_INITIAL_METRICS}>
        <PhaseZeroFoundationScreen />
      </SafeAreaProvider>,
    );

    expect(screen.getByLabelText('MIKO')).toBeTruthy();
    expect(screen.getByText('Stay aware. Stay ahead.')).toBeTruthy();
    expect(screen.getByText('Phase 0 Foundation Status')).toBeTruthy();
    expect(screen.getByText('en-IN')).toBeTruthy();
    expect(screen.getByText('Fredoka + Nunito Sans')).toBeTruthy();
    expect(screen.getByLabelText('Warm Ivory #F5F0E6')).toBeTruthy();
    expect(screen.getByLabelText('Terracotta #BD8058')).toBeTruthy();
    expect(
      screen.getByText(
        /not a medical diagnostic tool and never communicates safe drinking limits/i,
      ),
    ).toBeTruthy();
  });

  it('exposes exact approved palette, light/dark themes, and Fredoka + Nunito Sans tokens', () => {
    expect(mikoPalette).toEqual({
      espresso: '#29251F',
      warmIvory: '#F5F0E6',
      terracotta: '#BD8058',
      sandstone: '#B8A68B',
      sage: '#788477',
      white: '#FFFFFF',
    });
    expect(lightTheme.background).toBe('#F5F0E6');
    expect(darkTheme.background).toBe('#29251F');
    expect(typography.fonts.heading).toBe('Fredoka');
    expect(typography.fonts.body).toBe('Nunito Sans');
  });

  it('defines configurable en-IN, ml/grams/ABV defaults, and explicit conflict sync policy', () => {
    expect(DEFAULT_APP_LOCALE).toBe('en-IN');
    expect(DEFAULT_MEASUREMENT_UNITS).toEqual({
      volume: 'ml',
      pureAlcohol: 'grams',
      concentration: 'abv_percentage',
    });
    expect(APP_DEFAULTS.requiresConfigurableJurisdictionAge).toBe(true);
    expect(APP_DEFAULTS.syncConflictStrategy).toBe('explicit_detection');
  });

  it('defines individual transparent asset slots without composite reference-sheet shortcuts', () => {
    const slots = Object.values(BRAND_ASSET_SLOTS);
    expect(slots.length).toBeGreaterThanOrEqual(6);
    for (const slot of slots) {
      expect(slot.requiredBackground).toBe('transparent');
      expect(slot.expectedPath.startsWith('assets/brand/')).toBe(true);
    }
  });

  it('treats placeholder Supabase env values as unconfigured', () => {
    const originalUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const originalKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://your-project-ref.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'your-supabase-anon-key';

    const config = getPublicEnvConfig();
    expect(config.isSupabaseConfigured).toBe(false);
    expect(config.supabaseUrl).toBeNull();
    expect(config.supabaseAnonKey).toBeNull();

    process.env.EXPO_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = originalKey;
  });
});
