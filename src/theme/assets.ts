/**
 * Brand asset slot manifest for Phase 0.
 * Individual transparent files must be supplied by the brand owner before Phase 1 integration.
 * Never substitute a composite reference sheet for individual transparent asset files.
 */
export type BrandAssetKey =
  'wordmarkLight' | 'wordmarkDark' | 'logoLockup' | 'mascotPrimary' | 'mascotAvatar' | 'splashMark';

export interface BrandAssetSlotSpec {
  key: BrandAssetKey;
  expectedPath: string;
  requiredBackground: 'transparent';
  status: 'awaiting_approved_asset';
}

export const BRAND_ASSET_SLOTS: Record<BrandAssetKey, BrandAssetSlotSpec> = {
  wordmarkLight: {
    key: 'wordmarkLight',
    expectedPath: 'assets/brand/miko-wordmark-light.svg',
    requiredBackground: 'transparent',
    status: 'awaiting_approved_asset',
  },
  wordmarkDark: {
    key: 'wordmarkDark',
    expectedPath: 'assets/brand/miko-wordmark-dark.svg',
    requiredBackground: 'transparent',
    status: 'awaiting_approved_asset',
  },
  logoLockup: {
    key: 'logoLockup',
    expectedPath: 'assets/brand/miko-logo-lockup.png',
    requiredBackground: 'transparent',
    status: 'awaiting_approved_asset',
  },
  mascotPrimary: {
    key: 'mascotPrimary',
    expectedPath: 'assets/brand/miko-mascot-primary.png',
    requiredBackground: 'transparent',
    status: 'awaiting_approved_asset',
  },
  mascotAvatar: {
    key: 'mascotAvatar',
    expectedPath: 'assets/brand/miko-mascot-avatar.png',
    requiredBackground: 'transparent',
    status: 'awaiting_approved_asset',
  },
  splashMark: {
    key: 'splashMark',
    expectedPath: 'assets/brand/miko-splash-icon.png',
    requiredBackground: 'transparent',
    status: 'awaiting_approved_asset',
  },
};
