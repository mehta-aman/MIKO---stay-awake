import type { ImageSourcePropType } from 'react-native';

/**
 * Approved meerkat mascot expression identifiers.
 * Missing approved artwork uses a documented placeholder until individual files are supplied.
 */
export type MascotExpression =
  | 'friendly'
  | 'curious'
  | 'thinking'
  | 'observant'
  | 'happy'
  | 'surprised'
  | 'sleepy'
  | 'concerned'
  | 'celebrating';

export const MASCOT_EXPRESSIONS: readonly MascotExpression[] = [
  'friendly',
  'curious',
  'thinking',
  'observant',
  'happy',
  'surprised',
  'sleepy',
  'concerned',
  'celebrating',
] as const;

export type BrandAssetKey =
  'wordmarkLight' | 'wordmarkDark' | 'logoLockup' | 'mascotPrimary' | 'mascotAvatar' | 'splashMark';

export interface BrandAssetSlotSpec {
  key: BrandAssetKey;
  expectedPath: string;
  requiredBackground: 'transparent';
  status: 'awaiting_approved_asset' | 'loaded';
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

export interface MascotExpressionSlotSpec {
  expression: MascotExpression;
  expectedPath: string;
  requiredBackground: 'transparent';
  description: string;
  source: ImageSourcePropType | null;
}

/**
 * Registry of individual transparent mascot expression assets.
 * Replace `source: null` with static `require('../../assets/brand/...')` once individual
 * transparent files from the latest approved MIKO mascot reference are added.
 * Never assign a composite multi-pose reference sheet here.
 */
export const MASCOT_EXPRESSION_ASSETS: Record<MascotExpression, MascotExpressionSlotSpec> = {
  friendly: {
    expression: 'friendly',
    expectedPath: 'assets/brand/miko-mascot-friendly.png',
    requiredBackground: 'transparent',
    description: 'Warm welcoming meerkat pose with relaxed posture',
    source: null,
  },
  curious: {
    expression: 'curious',
    expectedPath: 'assets/brand/miko-mascot-curious.png',
    requiredBackground: 'transparent',
    description: 'Gentle head tilt with attentive expressive eyes',
    source: null,
  },
  thinking: {
    expression: 'thinking',
    expectedPath: 'assets/brand/miko-mascot-thinking.png',
    requiredBackground: 'transparent',
    description: 'Reflective meerkat pose for insights and prompts',
    source: null,
  },
  observant: {
    expression: 'observant',
    expectedPath: 'assets/brand/miko-mascot-observant.png',
    requiredBackground: 'transparent',
    description: 'Alert upright posture ("Stay aware")',
    source: null,
  },
  happy: {
    expression: 'happy',
    expectedPath: 'assets/brand/miko-mascot-happy.png',
    requiredBackground: 'transparent',
    description: 'Soft upbeat smile for everyday check-ins',
    source: null,
  },
  surprised: {
    expression: 'surprised',
    expectedPath: 'assets/brand/miko-mascot-surprised.png',
    requiredBackground: 'transparent',
    description: 'Wide-eyed gentle reaction pose',
    source: null,
  },
  sleepy: {
    expression: 'sleepy',
    expectedPath: 'assets/brand/miko-mascot-sleepy.png',
    requiredBackground: 'transparent',
    description: 'Calm evening wind-down expression',
    source: null,
  },
  concerned: {
    expression: 'concerned',
    expectedPath: 'assets/brand/miko-mascot-concerned.png',
    requiredBackground: 'transparent',
    description: 'Non-judgmental caring expression for error or caution states',
    source: null,
  },
  celebrating: {
    expression: 'celebrating',
    expectedPath: 'assets/brand/miko-mascot-celebrating.png',
    requiredBackground: 'transparent',
    description: 'Cheerful milestone expression',
    source: null,
  },
};

export interface WordmarkAssetSlot {
  lightSource: ImageSourcePropType | null;
  darkSource: ImageSourcePropType | null;
}

export const WORDMARK_ASSETS: WordmarkAssetSlot = {
  lightSource: null,
  darkSource: null,
};
