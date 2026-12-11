import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoLabel,
  MikoMascot,
  MikoSection,
  MikoTabBar,
  MikoText,
  MikoTextInput,
  MikoWordmark,
  PrimaryButton,
  QuantityInput,
  ScreenContainer,
  ScreenHeader,
  SearchInput,
  SecondaryButton,
  SelectField,
  StatusBadge,
  TertiaryButton,
  type MikoTabDefinition,
  type SelectOption,
} from '@/components';
import { mikoPalette, useMikoTheme } from '@/theme';
import { MASCOT_EXPRESSIONS } from '@/theme/assets';

const PALETTE_SWATCHES = [
  { name: 'Espresso', hex: mikoPalette.espresso },
  { name: 'Warm Ivory', hex: mikoPalette.warmIvory },
  { name: 'Terracotta', hex: mikoPalette.terracotta },
  { name: 'Sandstone', hex: mikoPalette.sandstone },
  { name: 'Sage', hex: mikoPalette.sage },
  { name: 'White', hex: mikoPalette.white },
] as const;

const UNIT_OPTIONS: readonly SelectOption<'ml' | 'fl_oz'>[] = [
  { label: 'Millilitres (ml)', value: 'ml', description: 'Default metric volume unit' },
  { label: 'Fluid ounces (fl oz)', value: 'fl_oz', description: 'Configurable alternative' },
];

const PREVIEW_TABS: readonly MikoTabDefinition[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'explore', label: 'Explore', icon: 'compass-outline', activeIcon: 'compass' },
  { key: 'log', label: 'Log', icon: 'add', activeIcon: 'add', isProminent: true },
  { key: 'insights', label: 'Insights', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
  { key: 'profile', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

/**
 * Temporary Phase 1 development showcase verifying all MIKO design tokens,
 * typography, reusable components, mascot placeholders, and light/dark themes.
 */
export function DesignSystemShowcase() {
  const { mode, isDark, theme, toggleMode } = useMikoTheme();

  const [textValue, setTextValue] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const [quantityValue, setQuantityValue] = useState('330');
  const [unitValue, setUnitValue] = useState<'ml' | 'fl_oz' | null>('ml');
  const [dialogVisible, setDialogVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [lastInteraction, setLastInteraction] = useState('No action triggered yet');

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScreenContainer testID="design-system-showcase" edges={['top']}>
        <ScreenHeader
          title="Design System"
          subtitle="Phase 1 verification & component showcase (dev only)"
          rightAction={
            <IconButton
              testID="theme-toggle-button"
              icon={isDark ? 'sunny-outline' : 'moon-outline'}
              variant="subtle"
              onPress={toggleMode}
              accessibilityLabel={
                isDark ? 'Switch to Warm Ivory light theme' : 'Switch to Espresso dark theme'
              }
            />
          }
        />

        <MikoCard tone="elevated" elevation="card">
          <View style={styles.brandHero}>
            <MikoMascot expression="friendly" size="md" animated />
            <MikoWordmark size="lg" />
            <MikoText variant="label" tone="accent">
              Stay aware. Stay ahead.
            </MikoText>
            <MikoCaption align="center" testID="active-theme-indicator">
              Active theme: {mode === 'light' ? 'Warm Ivory Light' : 'Espresso Dark'}
            </MikoCaption>
            <SecondaryButton
              label={isDark ? 'Preview Warm Ivory Light' : 'Preview Espresso Dark'}
              onPress={toggleMode}
              testID="theme-switch-cta"
            />
          </View>
        </MikoCard>

        <MikoSection
          title="Colour Swatches"
          subtitle="Official MIKO palette and semantic status tokens"
        >
          <MikoCard>
            <View style={styles.swatchGrid}>
              {PALETTE_SWATCHES.map((swatch) => (
                <View
                  key={swatch.name}
                  accessible
                  accessibilityLabel={`${swatch.name} ${swatch.hex}`}
                  style={[
                    styles.swatchTile,
                    {
                      backgroundColor: theme.colors.surfaceSubtle,
                      borderRadius: theme.radii.sm,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatchDot,
                      {
                        backgroundColor: swatch.hex,
                        borderColor: theme.colors.borderStrong,
                      },
                    ]}
                  />
                  <MikoCaption tone="primary" align="center">
                    {swatch.name}
                  </MikoCaption>
                  <MikoCaption align="center">{swatch.hex}</MikoCaption>
                </View>
              ))}
            </View>
          </MikoCard>
        </MikoSection>

        <MikoSection
          title="Typography"
          subtitle="Fredoka headings paired with Nunito Sans body copy"
        >
          <MikoCard>
            <View style={styles.stack}>
              <MikoHeading level="display">Display — Fredoka</MikoHeading>
              <MikoHeading level="h1">Heading 1 — Fredoka</MikoHeading>
              <MikoHeading level="h2">Heading 2 — Fredoka</MikoHeading>
              <MikoHeading level="h3">Heading 3 — Fredoka</MikoHeading>
              <MikoText variant="bodyLarge">Body Large — Nunito Sans warm readable text.</MikoText>
              <MikoText variant="body">Body Default — Nunito Sans interface text.</MikoText>
              <MikoText variant="bodySmall" tone="secondary">
                Body Small — Secondary descriptive copy.
              </MikoText>
              <MikoLabel required>Label — Form field title</MikoLabel>
              <MikoCaption>Caption — Attribution and subtle metadata</MikoCaption>
            </View>
          </MikoCard>
        </MikoSection>

        <MikoSection title="Buttons" subtitle={lastInteraction}>
          <MikoCard>
            <View style={styles.stack}>
              <PrimaryButton
                label="Primary Action"
                onPress={() => setLastInteraction('Pressed PrimaryButton')}
                fullWidth
              />
              <SecondaryButton
                label="Secondary Action"
                onPress={() => setLastInteraction('Pressed SecondaryButton')}
                fullWidth
              />
              <View style={styles.rowBetween}>
                <TertiaryButton
                  label="Tertiary Link"
                  onPress={() => setLastInteraction('Pressed TertiaryButton')}
                />
                <View style={styles.rowGap}>
                  <IconButton
                    icon="heart-outline"
                    variant="surface"
                    accessibilityLabel="Sample surface icon action"
                    onPress={() => setLastInteraction('Pressed Surface IconButton')}
                  />
                  <IconButton
                    icon="add"
                    variant="accent"
                    accessibilityLabel="Sample accent icon action"
                    onPress={() => setLastInteraction('Pressed Accent IconButton')}
                  />
                </View>
              </View>
            </View>
          </MikoCard>
        </MikoSection>

        <MikoSection
          title="Cards & Status Badges"
          subtitle="Distinguishing verified, estimated, and missing data"
        >
          <View style={styles.stack}>
            <MikoCard tone="default">
              <View style={styles.badgeWrap}>
                <StatusBadge status="verified" />
                <StatusBadge status="estimated" />
                <StatusBadge status="missing" />
                <StatusBadge status="attention" />
              </View>
            </MikoCard>
            <MikoCard tone="accent" elevation="none">
              <MikoLabel tone="accent">Accent Card</MikoLabel>
              <MikoText variant="bodySmall">
                Soft terracotta tint for gentle highlights without clinical urgency.
              </MikoText>
            </MikoCard>
          </View>
        </MikoSection>

        <MikoSection title="Inputs" subtitle="Keyboard-aware, touch-friendly form controls">
          <MikoCard>
            <View style={styles.stack}>
              <MikoTextInput
                label="Beverage Name"
                required
                placeholder="e.g., Craft Lager"
                value={textValue}
                onChangeText={setTextValue}
                helperText="Uses warm focus and accessible validation states"
              />
              <SearchInput
                label="Catalogue Search"
                value={searchValue}
                onChangeText={setSearchValue}
              />
              <QuantityInput
                label="Serving Volume"
                unit="ml"
                step={30}
                value={quantityValue}
                onChangeText={setQuantityValue}
              />
              <SelectField
                label="Volume Unit"
                value={unitValue}
                options={UNIT_OPTIONS}
                onSelect={setUnitValue}
              />
            </View>
          </MikoCard>
        </MikoSection>

        <MikoSection
          title="Mascot Placeholders"
          subtitle="All 9 expression slots ready for approved individual transparent files"
        >
          <MikoCard>
            <View style={styles.mascotGrid}>
              {MASCOT_EXPRESSIONS.map((expression) => (
                <View key={expression} style={styles.mascotCell}>
                  <MikoMascot expression={expression} size="sm" />
                </View>
              ))}
            </View>
          </MikoCard>
        </MikoSection>

        <MikoSection
          title="Feedback States"
          subtitle="Empty, loading, error, and confirmation dialog"
        >
          <View style={styles.stack}>
            <EmptyState
              title="No entries yet"
              description="Empty states pair MIKO's curious pose with calm guidance."
              actionLabel="Open Confirmation"
              onAction={() => setDialogVisible(true)}
            />
            <MikoCard>
              <LoadingState message="Loading local preview..." />
            </MikoCard>
            <ErrorState
              message="Sample non-judgmental error card with retry action."
              onRetry={() => setLastInteraction('Pressed ErrorState retry')}
            />
          </View>
        </MikoSection>
      </ScreenContainer>

      <MikoTabBar items={PREVIEW_TABS} activeKey={activeTab} onSelect={setActiveTab} />

      <ConfirmationDialog
        visible={dialogVisible}
        title="Sample Confirmation"
        message="This reusable dialog confirms important user actions without silent overwrites."
        confirmLabel="Confirm"
        onConfirm={() => {
          setDialogVisible(false);
          setLastInteraction('Confirmed dialog');
        }}
        onCancel={() => {
          setDialogVisible(false);
          setLastInteraction('Cancelled dialog');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  brandHero: {
    alignItems: 'center',
    gap: 10,
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatchTile: {
    width: '31%',
    minWidth: 92,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  swatchDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
  },
  stack: {
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowGap: {
    flexDirection: 'row',
    gap: 10,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mascotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  mascotCell: {
    width: '30%',
    alignItems: 'center',
  },
});
