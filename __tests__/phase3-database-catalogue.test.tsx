import fs from 'node:fs';
import path from 'node:path';

import type { SupabaseClient } from '@supabase/supabase-js';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BeverageDetailScreen from '../app/(protected)/beverage/[id]';
import ExploreCatalogueScreen from '../app/(protected)/explore';
import ProjectProgressHubScreen from '../app/progress';
import {
  ALCOHOL_CALCULATION_VERSION,
  calculateAlcoholMetrics,
  formatAlcoholCalories,
  formatEthanolGrams,
  roundDecimalForPresentation,
} from '@/domain/calculations';
import {
  CatalogProviderError,
  createDevFixtureCatalogProvider,
  createSupabaseCatalogProvider,
  isPubliclySearchableBeverage,
  mapOpenFoodFactsToStagingDraft,
  resolveCatalogProvider,
} from '@/services/catalogProvider';
import { resetSupabaseClientCache } from '@/services/supabase';
import { MikoThemeProvider } from '@/theme';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockRouteId = 'fix-beer-lager';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
  }),
  useLocalSearchParams: () => ({ id: mockRouteId }),
}));

const TEST_INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });
}

function CatalogueTestWrapper({ children }: { children: ReactNode }) {
  const client = createTestQueryClient();
  return (
    <SafeAreaProvider initialMetrics={TEST_INITIAL_METRICS}>
      <QueryClientProvider client={client}>
        <MikoThemeProvider>{children}</MikoThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

describe('Phase 3 Database Schema, Calculations & Beverage Catalogue', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockBack.mockReset();
    mockRouteId = 'fix-beer-lager';
    resetSupabaseClientCache();
  });

  describe('SQL Migrations & RLS Static Structure Validation', () => {
    const migrationsDir = path.resolve(__dirname, '../supabase/migrations');
    const migration001 = fs.readFileSync(
      path.join(migrationsDir, '202612110001_user_account_and_eligibility.sql'),
      'utf8',
    );
    const migration002 = fs.readFileSync(
      path.join(migrationsDir, '202612110002_beverage_catalogue.sql'),
      'utf8',
    );
    const migration003 = fs.readFileSync(
      path.join(migrationsDir, '202612110003_rls_policies.sql'),
      'utf8',
    );

    it('defines all required user, eligibility, consent, and catalogue tables with UUIDs', () => {
      const combined = `${migration001}\n${migration002}`;
      const requiredTables = [
        'profiles',
        'user_preferences',
        'jurisdiction_policy_versions',
        'jurisdiction_eligibility',
        'consent_records',
        'data_change_logs',
        'beverage_categories',
        'beverage_brands',
        'beverage_data_sources',
        'beverages',
        'beverage_verifications',
        'beverage_nutrition',
        'beverage_submissions',
      ];

      for (const table of requiredTables) {
        expect(combined).toContain(`CREATE TABLE public.${table}`);
        expect(migration003).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
      }
    });

    it('protects immutable consent history, eligibility integrity, and public catalogue filters in RLS', () => {
      expect(migration001).toContain('trg_consent_records_immutable');
      expect(migration001).toContain('prevent_row_mutation()');

      // Users cannot directly insert/update jurisdiction_eligibility or official catalogue tables
      expect(migration003).toContain(
        'REVOKE ALL ON public.jurisdiction_eligibility FROM anon, authenticated',
      );
      expect(migration003).toContain('REVOKE ALL ON public.beverages FROM anon, authenticated');
      expect(migration003).toContain('GRANT SELECT ON public.beverages TO authenticated');

      // Published + verified filter & eligible-user check enforced in RLS
      expect(migration003).toContain("publication_status = 'published'");
      expect(migration003).toContain(
        "verification_status IN ('verified', 'manufacturer_supplied')",
      );
      expect(migration003).toContain('public.is_eligible_authenticated_user()');
    });
  });

  describe('Alcohol Calculation Foundation', () => {
    it('computes exact unrounded ethanol grams and alcohol-derived calories with decimal-safe arithmetic', () => {
      // 330 ml * (5 / 100) * 0.789 = 13.0185 g; * 7 = 91.1295 kcal
      const beer = calculateAlcoholMetrics({ volumeMl: 330, abvPercentage: 5 });
      expect(beer.ok).toBe(true);
      if (beer.ok) {
        expect(beer.calculationVersion).toBe(ALCOHOL_CALCULATION_VERSION);
        expect(beer.ethanolGramsExact).toBe('13.0185');
        expect(beer.ethanolGrams).toBe(13.0185);
        expect(beer.alcoholCaloriesExact).toBe('91.1295');
        expect(beer.alcoholCalories).toBe(91.1295);
        expect(beer.calorieBasis).toBe('estimated_alcohol_derived');
      }

      // 150 ml * (13.5 / 100) * 0.789 = 15.97725 g; * 7 = 111.84075 kcal
      const wine = calculateAlcoholMetrics({ volumeMl: 150, abvPercentage: 13.5 });
      expect(wine.ok).toBe(true);
      if (wine.ok) {
        expect(wine.ethanolGramsExact).toBe('15.97725');
        expect(wine.alcoholCaloriesExact).toBe('111.84075');
      }

      // 30 ml * (42.8 / 100) * 0.789 = 10.13076 g; * 7 = 70.91532 kcal
      const spirit = calculateAlcoholMetrics({ volumeMl: 30, abvPercentage: 42.8 });
      expect(spirit.ok).toBe(true);
      if (spirit.ok) {
        expect(spirit.ethanolGramsExact).toBe('10.13076');
        expect(spirit.alcoholCaloriesExact).toBe('70.91532');
      }
    });

    it('handles zero values, missing ABV, invalid ABV, and invalid volume cleanly', () => {
      const zeroAbv = calculateAlcoholMetrics({ volumeMl: 330, abvPercentage: 0 });
      expect(zeroAbv.ok).toBe(true);
      if (zeroAbv.ok) {
        expect(zeroAbv.ethanolGrams).toBe(0);
        expect(zeroAbv.alcoholCalories).toBe(0);
      }

      const zeroVol = calculateAlcoholMetrics({ volumeMl: 0, abvPercentage: 5 });
      expect(zeroVol.ok).toBe(true);
      if (zeroVol.ok) {
        expect(zeroVol.ethanolGrams).toBe(0);
        expect(zeroVol.alcoholCalories).toBe(0);
      }

      expect(calculateAlcoholMetrics({ volumeMl: 330, abvPercentage: null })).toMatchObject({
        ok: false,
        code: 'missing_abv',
      });
      expect(calculateAlcoholMetrics({ volumeMl: 330, abvPercentage: -1 })).toMatchObject({
        ok: false,
        code: 'invalid_abv',
      });
      expect(calculateAlcoholMetrics({ volumeMl: 330, abvPercentage: 100.1 })).toMatchObject({
        ok: false,
        code: 'invalid_abv',
      });
      expect(calculateAlcoholMetrics({ volumeMl: -10, abvPercentage: 5 })).toMatchObject({
        ok: false,
        code: 'invalid_volume',
      });
      expect(calculateAlcoholMetrics({ volumeMl: Number.NaN, abvPercentage: 5 })).toMatchObject({
        ok: false,
        code: 'invalid_volume',
      });
    });

    it('rounds only at presentation time using decimal-safe half-up rounding', () => {
      expect(roundDecimalForPresentation('13.0185', 1)).toBe('13.0');
      expect(roundDecimalForPresentation('15.97725', 1)).toBe('16.0');
      expect(roundDecimalForPresentation('10.15', 1)).toBe('10.2');
      expect(formatEthanolGrams('13.0185', 1)).toBe('13.0 g');
      expect(formatAlcoholCalories('91.6', 0)).toBe('~92 kcal (alcohol-derived est.)');
    });
  });

  describe('Catalogue Service, Provenance & Provider Behavior', () => {
    it('throws an explicit not_configured error when Supabase env is missing and fixtures are disabled', async () => {
      const origUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const origKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      delete process.env.EXPO_PUBLIC_SUPABASE_URL;
      delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      resetSupabaseClientCache();

      const provider = resolveCatalogProvider({ useDevFixturesWhenUnconfigured: false });
      expect(provider.getInfo().isConfigured).toBe(false);

      await expect(provider.listCategories()).rejects.toThrow(CatalogProviderError);
      await expect(provider.searchBeverages({ query: 'lager' })).rejects.toThrow(
        /Supabase is not configured/i,
      );

      if (origUrl === undefined) {
        delete process.env.EXPO_PUBLIC_SUPABASE_URL;
      } else {
        process.env.EXPO_PUBLIC_SUPABASE_URL = origUrl;
      }
      if (origKey === undefined) {
        delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      } else {
        process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = origKey;
      }
    });

    it('filters draft/unverified records and supports search, category, brand, and pagination', async () => {
      const provider = createDevFixtureCatalogProvider();
      expect(provider.getInfo().isProductionData).toBe(false);

      const page1 = await provider.searchBeverages({ page: 1, pageSize: 2 });
      expect(page1.items).toHaveLength(2);
      expect(page1.totalCount).toBe(3);
      expect(page1.hasMore).toBe(true);
      expect(page1.isDevelopmentFixtureSet).toBe(true);

      const page2 = await provider.searchBeverages({ page: 2, pageSize: 2 });
      expect(page2.items).toHaveLength(1);
      expect(page2.hasMore).toBe(false);

      // Draft unverified beverage must never be searchable or retrievable
      const draftSearch = await provider.searchBeverages({ query: 'Draft Unverified' });
      expect(draftSearch.items).toHaveLength(0);
      expect(await provider.getBeverageDetail('fix-draft-hidden')).toBeNull();
      expect(
        isPubliclySearchableBeverage({
          publicationStatus: 'draft',
          verificationStatus: 'unverified',
        }),
      ).toBe(false);

      // Category filter
      const wines = await provider.searchBeverages({ categorySlug: 'wine' });
      expect(wines.items).toHaveLength(1);
      expect(wines.items[0]?.id).toBe('fix-wine-red');
    });

    it('queries Supabase catalogue provider cleanly when a client is supplied', async () => {
      const rangeMock = jest.fn(async () => ({
        data: [
          {
            id: 'bev-1',
            product_name: 'Verified Pilsner',
            variant_name: '330 ml',
            market_country_code: 'IN',
            abv_percentage: '4.8',
            abv_field_status: 'verified',
            serving_volume_ml: '330',
            serving_label: '330 ml can',
            ingredients_text: null,
            ingredients_field_status: 'unknown',
            image_url: null,
            publication_status: 'published',
            verification_status: 'verified',
            source_retrieved_at: '2026-12-10T00:00:00Z',
            last_verified_at: '2026-12-10T00:00:00Z',
            brand: {
              id: 'b-1',
              slug: 'brand-one',
              name: 'Brand One',
              country_of_origin: 'IN',
              website_url: null,
            },
            category: {
              id: 'c-1',
              slug: 'beer',
              name: 'Beer',
              parent_category_slug: null,
              display_order: 10,
            },
          },
        ],
        error: null,
        count: 1,
      }));

      const chain = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        in: jest.fn().mockReturnThis(),
        or: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        range: rangeMock,
      };

      const mockClient = {
        from: jest.fn(() => chain),
      } as unknown as SupabaseClient;

      const supaProvider = createSupabaseCatalogProvider(mockClient);
      const res = await supaProvider.searchBeverages({
        query: 'Pilsner',
        categorySlug: 'beer',
        page: 1,
        pageSize: 10,
      });

      expect(res.isDevelopmentFixtureSet).toBe(false);
      expect(res.items).toHaveLength(1);
      expect(res.items[0]?.abvPercentage).toBe(4.8);
      expect(rangeMock).toHaveBeenCalledWith(0, 9);
    });

    it('maps Open Food Facts payloads strictly as unverified drafts without inventing missing fields', () => {
      const draft = mapOpenFoodFactsToStagingDraft({
        code: '8901234567890',
        product_name: 'Imported Malt',
        nutriments: {
          alcohol: 5.2,
        },
      });

      expect(draft.publicationStatus).toBe('draft');
      expect(draft.verificationStatus).toBe('unverified');
      expect(draft.abvPercentage).toBe(5.2);
      expect(draft.abvFieldStatus).toBe('awaiting_verification');
      expect(draft.ingredientsText).toBeNull();
      expect(draft.ingredientsFieldStatus).toBe('unknown');
      expect(draft.nutrition.nutritionStatus).toBe('unknown');
      expect(draft.nutrition.totalCaloriesKcal).toBeNull();
    });
  });

  describe('Explore & Beverage Detail UI Integration', () => {
    it('renders Explore search, dev fixture banner, and Beverage Detail missing-nutrition clarity', async () => {
      await render(
        <CatalogueTestWrapper>
          <ExploreCatalogueScreen />
        </CatalogueTestWrapper>,
      );

      await waitFor(() => {
        expect(screen.getByText('Sample Fixture Crisp Lager')).toBeTruthy();
      });

      expect(screen.getByTestId('dev-fixture-notice')).toBeTruthy();

      await fireEvent.changeText(screen.getByTestId('explore-search-input'), 'Botanical');
      await waitFor(() => {
        expect(screen.getByText('Sample Fixture Botanical Gin')).toBeTruthy();
      });

      await fireEvent.press(screen.getByTestId('beverage-card-fix-spirit-gin'));
      expect(mockPush).toHaveBeenCalledWith('/(protected)/beverage/fix-spirit-gin');

      // Detail screen for lager with missing manufacturer nutrition
      mockRouteId = 'fix-beer-lager';
      await render(
        <CatalogueTestWrapper>
          <BeverageDetailScreen />
        </CatalogueTestWrapper>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('beverage-detail-screen')).toBeTruthy();
      });

      expect(screen.getByText('13.0 g')).toBeTruthy();
      expect(screen.getByText(/~91 kcal \(alcohol-derived est\.\)/i)).toBeTruthy();
      expect(
        screen.getByText(/Total product nutrition is not supplied by manufacturer/i),
      ).toBeTruthy();
    });

    it('renders the MacBook Progress & Screen Preview Hub cleanly', async () => {
      await render(
        <CatalogueTestWrapper>
          <ProjectProgressHubScreen />
        </CatalogueTestWrapper>,
      );

      expect(screen.getByTestId('project-progress-hub')).toBeTruthy();
      expect(screen.getByText('Phases 0–6 Done')).toBeTruthy();
      expect(screen.getByText('Design System Showcase (All 25 Components)')).toBeTruthy();
    });
  });
});
