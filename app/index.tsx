import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_DEFAULTS } from '@/config/defaults';
import { getPublicEnvConfig } from '@/config/env';
import { lightTheme, mikoPalette, radii, shadows, spacing, typography } from '@/theme';
import { BRAND_ASSET_SLOTS } from '@/theme/assets';

/** Approved MIKO palette tokens referenced by the Phase 0 foundation preview screen. */
const BRAND_SWATCHES = [
  { name: 'Espresso', hex: mikoPalette.espresso },
  { name: 'Warm Ivory', hex: mikoPalette.warmIvory },
  { name: 'Terracotta', hex: mikoPalette.terracotta },
  { name: 'Sandstone', hex: mikoPalette.sandstone },
  { name: 'Sage', hex: mikoPalette.sage },
  { name: 'White', hex: mikoPalette.white },
] as const;

/** Minimal Phase 0 foundation screen verifying Expo Router, design tokens, and defaults. */
export default function PhaseZeroFoundationScreen() {
  const env = getPublicEnvConfig();
  const pendingAssetCount = Object.keys(BRAND_ASSET_SLOTS).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.heroCard, shadows.soft]} accessible accessibilityRole="header">
          <View style={styles.mascotSlot} accessibilityLabel="Approved mascot asset slot">
            <Text style={styles.mascotSlotLabel}>MASCOT &amp; LOGO ASSET PLACEHOLDERS</Text>
            <Text style={styles.mascotSlotHint}>
              {pendingAssetCount} individual transparent asset slots ready in assets/brand/ for
              Phase 1
            </Text>
          </View>

          <Text style={styles.wordmark} accessibilityLabel="MIKO">
            MI<Text style={styles.wordmarkAccent}>K</Text>O
          </Text>
          <Text style={styles.tagline}>Stay aware. Stay ahead.</Text>
          <Text style={styles.subtitle}>
            Personal alcohol awareness &amp; consumption tracking foundation
          </Text>
        </View>

        <View style={[styles.card, shadows.soft]}>
          <Text style={styles.sectionTitle}>Phase 0 Foundation Status</Text>
          <StatusRow label="Environment" value={env.appEnv} />
          <StatusRow
            label="Supabase Config"
            value={env.isSupabaseConfigured ? 'Configured' : 'Pending (.env)'}
          />
          <StatusRow label="Default Locale" value={APP_DEFAULTS.locale} />
          <StatusRow
            label="Default Units"
            value={`${APP_DEFAULTS.units.volume} / ${APP_DEFAULTS.units.pureAlcohol} / ABV %`}
          />
          <StatusRow
            label="Typography Targets"
            value={`${typography.fonts.heading} + ${typography.fonts.body}`}
          />
          <StatusRow label="Navigation" value="Expo Router Ready" />
        </View>

        <View style={[styles.card, shadows.soft]}>
          <Text style={styles.sectionTitle}>Approved Brand Palette</Text>
          <View style={styles.swatchGrid}>
            {BRAND_SWATCHES.map((swatch) => (
              <View
                key={swatch.name}
                style={styles.swatchItem}
                accessible
                accessibilityLabel={`${swatch.name} ${swatch.hex}`}
              >
                <View style={[styles.swatchDot, { backgroundColor: swatch.hex }]} />
                <Text style={styles.swatchName}>{swatch.name}</Text>
                <Text style={styles.swatchHex}>{swatch.hex}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Awareness &amp; Safety Principle</Text>
          <Text style={styles.noticeBody}>
            MIKO helps record and review personal alcohol consumption. It is not a medical
            diagnostic tool and never communicates safe drinking limits.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statusRow}>
      <Text style={styles.statusLabel}>{label}</Text>
      <Text style={styles.statusValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: lightTheme.background,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroCard: {
    backgroundColor: lightTheme.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: lightTheme.borderSubtle,
  },
  mascotSlot: {
    width: '100%',
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: lightTheme.borderStrong,
    backgroundColor: lightTheme.surfaceSubtle,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  mascotSlotLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    letterSpacing: 1,
    color: lightTheme.textSecondary,
    marginBottom: spacing.xxs,
  },
  mascotSlotHint: {
    fontSize: typography.sizes.sm,
    color: lightTheme.textPrimary,
    textAlign: 'center',
  },
  wordmark: {
    fontSize: typography.sizes.display,
    fontWeight: typography.weights.extrabold,
    letterSpacing: 2,
    color: lightTheme.textPrimary,
  },
  wordmarkAccent: {
    color: lightTheme.accentPrimary,
  },
  tagline: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: lightTheme.accentPrimary,
    marginTop: spacing.xxs,
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: lightTheme.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: typography.lineHeights.sm,
  },
  card: {
    backgroundColor: lightTheme.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: lightTheme.borderSubtle,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: lightTheme.textPrimary,
    marginBottom: spacing.xxs,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: lightTheme.borderSubtle,
    gap: spacing.sm,
  },
  statusLabel: {
    fontSize: typography.sizes.sm,
    color: lightTheme.textSecondary,
    fontWeight: typography.weights.medium,
  },
  statusValue: {
    fontSize: typography.sizes.sm,
    color: lightTheme.textPrimary,
    fontWeight: typography.weights.semibold,
    flexShrink: 1,
    textAlign: 'right',
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatchItem: {
    width: '30%',
    minWidth: 90,
    backgroundColor: lightTheme.surfaceSubtle,
    borderRadius: radii.sm,
    padding: spacing.sm,
    alignItems: 'center',
    gap: spacing.xxs,
  },
  swatchDot: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: lightTheme.borderStrong,
  },
  swatchName: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: lightTheme.textPrimary,
    textAlign: 'center',
  },
  swatchHex: {
    fontSize: typography.sizes.xs,
    color: lightTheme.textSecondary,
  },
  noticeCard: {
    backgroundColor: mikoPalette.espresso,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  noticeTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: mikoPalette.warmIvory,
  },
  noticeBody: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
    color: mikoPalette.sandstone,
  },
});
