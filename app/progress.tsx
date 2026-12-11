import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoLabel,
  MikoMascot,
  MikoSection,
  MikoText,
  MikoWordmark,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  StatusBadge,
  type StatusBadgeVariant,
} from '@/components';
import {
  calculateAlcoholMetrics,
  formatAlcoholCalories,
  formatEthanolGrams,
} from '@/domain/calculations';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { useMikoTheme } from '@/theme';

interface PhaseRow {
  phase: string;
  title: string;
  status: StatusBadgeVariant;
  statusLabel: string;
  summary: string;
}

const ROADMAP_PHASES: readonly PhaseRow[] = [
  {
    phase: 'Phase 0',
    title: 'Repository & Expo Foundation',
    status: 'verified',
    statusLabel: 'Complete (e63a829)',
    summary:
      'Expo SDK 58, strict TypeScript, Expo Router, Jest/RNTL, ESLint, Prettier, EAS config, 10 core docs.',
  },
  {
    phase: 'Phase 1',
    title: 'Brand Design System & Components',
    status: 'verified',
    statusLabel: 'Complete (9c50659)',
    summary:
      'Warm Ivory & Espresso themes, Fredoka + Nunito Sans, 25 reusable components, 9 mascot expression slots.',
  },
  {
    phase: 'Phase 2',
    title: 'Authentication & Onboarding',
    status: 'verified',
    statusLabel: 'Complete (4b9fc24)',
    summary:
      'Supabase Auth + SecureStore, miko:// deep links, India state-level age resolver, SQLite onboarding, access gates.',
  },
  {
    phase: 'Phase 3',
    title: 'Database & Beverage Catalogue',
    status: 'verified',
    statusLabel: 'Complete (16019e3)',
    summary:
      '3 SQL migrations, 13 tables with RLS, BigInt alcohol math, provider layer, Explore & Beverage Detail screens.',
  },
  {
    phase: 'Phase 4',
    title: 'Consumption Logging & Sessions',
    status: 'verified',
    statusLabel: 'Complete (7d90ea2)',
    summary:
      'Authoritative eligibility RPC, sessions/entries migrations + RLS, SQLite offline drafts & sync queue, Start/Add/Overview/History/Entry screens.',
  },
  {
    phase: 'Phase 5',
    title: 'Dashboard & Insights',
    status: 'verified',
    statusLabel: 'Complete (26a0dac)',
    summary:
      'Personalized Home dashboard, 7d/30d/90d/custom Insights, weekday/preference trends, period comparisons, sync status, and bottom navigation.',
  },
  {
    phase: 'Phase 6',
    title: 'Brand Integration, Polish & Device Readiness',
    status: 'verified',
    statusLabel: 'Complete (ready for review)',
    summary:
      'Asset integration guide, WCAG destructive contrast, reduce-motion mascot, safe back navigation, 44dp touch targets, iOS/Android readiness.',
  },
  {
    phase: 'Phase 7–8',
    title: 'Security QA & Production Release',
    status: 'missing',
    statusLabel: 'Planned',
    summary: 'Live Supabase RLS audit, iOS/Android device verification, EAS production builds.',
  },
];

/**
 * Development Progress & Web Preview Hub for inspecting completed MIKO phases on MacBook.
 * Does not bypass protected route gates.
 */
export default function ProjectProgressHubScreen() {
  const router = useRouter();
  const { isDark, toggleMode } = useMikoTheme();
  const supabaseConfigured = useAppSessionStore((state) => state.supabaseConfigured);
  const sampleCalc = calculateAlcoholMetrics({ volumeMl: 330, abvPercentage: 5 });

  return (
    <View style={styles.webOuter}>
      <View style={styles.webColumn}>
        <ScreenContainer testID="project-progress-hub">
          <ScreenHeader
            title="MIKO Progress"
            subtitle="Development overview & interactive screen preview"
            onBack={() => router.replace('/(auth)/sign-in' as never)}
          />

          <MikoCard tone="elevated" elevation="card">
            <View style={styles.hero}>
              <MikoMascot expression="observant" size="sm" />
              <MikoWordmark size="md" />
              <MikoText variant="label" tone="accent">
                Stay aware. Stay ahead.
              </MikoText>
              <View style={styles.metricsRow}>
                <StatusBadge status="verified" label="Phases 0–6 Done" />
                <StatusBadge status="verified" label="7 Test Suites (60/60)" />
                <StatusBadge
                  status={supabaseConfigured ? 'verified' : 'missing'}
                  label={supabaseConfigured ? 'Supabase Linked' : 'Supabase .env Pending'}
                />
              </View>
              <SecondaryButton
                label={isDark ? 'Switch to Warm Ivory Light' : 'Switch to Espresso Dark'}
                onPress={toggleMode}
              />
            </View>
          </MikoCard>

          <MikoSection
            title="Interactive Screen Previews"
            subtitle="Explore implemented MIKO UI directly in your browser"
          >
            <MikoCard>
              <View style={styles.buttonStack}>
                <PrimaryButton
                  label="Design System Showcase (All 25 Components)"
                  onPress={() => router.push('/design-system' as never)}
                  fullWidth
                />
                <SecondaryButton
                  label="Onboarding Welcome & Intro Slides"
                  onPress={() => router.push('/onboarding' as never)}
                  fullWidth
                />
                <SecondaryButton
                  label="India State-Level Eligibility Checker"
                  onPress={() => router.push('/onboarding/eligibility' as never)}
                  fullWidth
                />
                <SecondaryButton
                  label="Preferences & Theme Picker"
                  onPress={() => router.push('/onboarding/preferences' as never)}
                  fullWidth
                />
                <SecondaryButton
                  label="Privacy & Separate Consents"
                  onPress={() => router.push('/onboarding/consent' as never)}
                  fullWidth
                />
                <SecondaryButton
                  label="Auth: Sign In / Sign Up / Recovery"
                  onPress={() => router.push('/(auth)/sign-in' as never)}
                  fullWidth
                />
              </View>
            </MikoCard>
          </MikoSection>

          <MikoSection
            title="Phase 3 Alcohol Engine & Access Gate"
            subtitle="Pure decimal-safe BigInt calculation engine"
          >
            <MikoCard>
              <View style={styles.stack}>
                <MikoLabel>Sample Verified Math (330 ml @ 5.0% ABV)</MikoLabel>
                {sampleCalc.ok ? (
                  <MikoText variant="bodySmall">
                    Exact ethanol: {sampleCalc.ethanolGramsExact} g (display:{' '}
                    {formatEthanolGrams(sampleCalc.ethanolGrams)}) ·{' '}
                    {formatAlcoholCalories(sampleCalc.alcoholCalories)}
                  </MikoText>
                ) : null}
                <MikoCaption>
                  Note: Protected routes (/(protected)/home, /(protected)/explore) remain strictly
                  locked until Supabase Auth, email verification, jurisdiction eligibility, and
                  privacy consent pass.
                </MikoCaption>
              </View>
            </MikoCard>
          </MikoSection>

          <MikoSection title="Milestone Roadmap" subtitle="Sequential verified phases">
            <View style={styles.stack}>
              {ROADMAP_PHASES.map((item) => (
                <MikoCard key={item.phase}>
                  <View style={styles.phaseHeader}>
                    <View style={styles.phaseTitleBlock}>
                      <MikoCaption tone="accent">{item.phase}</MikoCaption>
                      <MikoHeading level="h3">{item.title}</MikoHeading>
                    </View>
                    <StatusBadge status={item.status} label={item.statusLabel} />
                  </View>
                  <MikoText variant="bodySmall" tone="secondary" style={styles.phaseSummary}>
                    {item.summary}
                  </MikoText>
                </MikoCard>
              ))}
            </View>
          </MikoSection>
        </ScreenContainer>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webOuter: {
    flex: 1,
    alignItems: 'center',
  },
  webColumn: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
  },
  hero: {
    alignItems: 'center',
    gap: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  buttonStack: {
    gap: 10,
  },
  stack: {
    gap: 10,
  },
  phaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  phaseTitleBlock: {
    flex: 1,
    gap: 2,
  },
  phaseSummary: {
    marginTop: 6,
  },
});
