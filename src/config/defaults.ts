/**
 * Configurable application defaults for locale, measurement units, and jurisdiction rules.
 * User-configurable settings override these defaults via user_preferences (Phase 2+).
 */

export type VolumeUnit = 'ml' | 'fl_oz';
export type PureAlcoholUnit = 'grams' | 'oz';
export type ConcentrationUnit = 'abv_percentage';

export interface MeasurementUnitPreferences {
  volume: VolumeUnit;
  pureAlcohol: PureAlcoholUnit;
  concentration: ConcentrationUnit;
}

export interface JurisdictionEligibilityRule {
  /** ISO 3166-1 alpha-2 country/region code (e.g., IN, US, GB, AU). */
  regionCode: string;
  /** Optional sub-national region/state code when minimum age varies locally (e.g., IN-MH, IN-DL). */
  subRegionCode?: string;
  /** Configurable minimum legal drinking age in years for the jurisdiction. */
  minimumLegalAgeYears: number;
}

export interface AppDefaultsConfig {
  locale: string;
  units: MeasurementUnitPreferences;
  /** Default jurisdiction rules are configurable and never assume one global legal age. */
  requiresConfigurableJurisdictionAge: true;
  syncConflictStrategy: 'explicit_detection';
}

export const DEFAULT_APP_LOCALE = 'en-IN';

export const DEFAULT_MEASUREMENT_UNITS: MeasurementUnitPreferences = {
  volume: 'ml',
  pureAlcohol: 'grams',
  concentration: 'abv_percentage',
};

export const APP_DEFAULTS: AppDefaultsConfig = {
  locale: DEFAULT_APP_LOCALE,
  units: DEFAULT_MEASUREMENT_UNITS,
  requiresConfigurableJurisdictionAge: true,
  syncConflictStrategy: 'explicit_detection',
};
