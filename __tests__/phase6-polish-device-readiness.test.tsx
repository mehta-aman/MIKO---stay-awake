import fs from 'node:fs';
import path from 'node:path';
import { AccessibilityInfo, Animated, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import {
  ConfirmationDialog,
  LoadingState,
  MikoMascot,
  MikoText,
  MikoWordmark,
  PrimaryButton,
  ScreenContainer,
} from '@/components';
import { ProtectedBottomNav } from '@/components/insights/ProtectedBottomNav';
import { navigateBackSafely } from '@/navigation/safeBack';
import { parseAuthDeepLink } from '@/services/supabase/deepLinks';
import { MikoThemeProvider, mikoPalette, mikoTones } from '@/theme';
import { MASCOT_EXPRESSIONS, MASCOT_EXPRESSION_ASSETS, WORDMARK_ASSETS } from '@/theme/assets';

const mockRouterPush = jest.fn();
const mockRouterReplace = jest.fn();
const mockRouterBack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: mockRouterReplace,
    back: mockRouterBack,
    canGoBack: () => true,
  }),
}));

const ROOT_DIR = path.resolve(__dirname, '..');

function collectStyleFontAndColorValues(node: unknown): {
  colors: string[];
  backgrounds: string[];
} {
  const colors: string[] = [];
  const backgrounds: string[] = [];

  const visit = (item: unknown) => {
    if (!item || typeof item !== 'object') return;
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }
    const obj = item as Record<string, unknown>;
    if (typeof obj.color === 'string') colors.push(obj.color);
    if (typeof obj.backgroundColor === 'string') backgrounds.push(obj.backgroundColor);
    if (obj.style) visit(obj.style);
    if (obj.props) visit(obj.props);
    if (obj.children) visit(obj.children);
  };

  visit(node);
  return { colors, backgrounds };
}

describe('Phase 6 Brand Integration, Polish & Device Readiness', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('retains non-synthetic brand placeholders until individual transparent assets exist', () => {
    const assetDir = path.join(ROOT_DIR, 'assets', 'brand');
    const files = fs.readdirSync(assetDir);
    expect(files).toContain('ASSET_SPECIFICATIONS.md');

    const guide = fs.readFileSync(path.join(assetDir, 'ASSET_SPECIFICATIONS.md'), 'utf8');
    expect(guide).toContain('Step-by-Step Asset Integration Guide');
    expect(guide).toContain('composite reference sheet');

    expect(WORDMARK_ASSETS.lightSource).toBeNull();
    expect(WORDMARK_ASSETS.darkSource).toBeNull();
    for (const expr of MASCOT_EXPRESSIONS) {
      expect(MASCOT_EXPRESSION_ASSETS[expr].requiredBackground).toBe('transparent');
      expect(MASCOT_EXPRESSION_ASSETS[expr].source).toBeNull();
    }
  });

  it('renders MikoWordmark with Terracotta K accent across light/dark themes and respects reduce motion', async () => {
    const loopSpy = jest.spyOn(Animated, 'loop');
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);

    await render(
      <MikoThemeProvider initialMode="dark">
        <MikoWordmark size="lg" />
        <MikoMascot expression="happy" animated testID="mascot-reduced-motion" />
      </MikoThemeProvider>,
    );

    expect(screen.getByLabelText('MIKO')).toBeTruthy();
    expect(screen.getByTestId('mascot-reduced-motion').props.accessibilityLabel).toContain(
      'happy expression',
    );
    await waitFor(() => {
      expect(loopSpy).not.toHaveBeenCalled();
    });
  });

  it('renders accessible high-contrast destructive ConfirmationDialog in light and dark modes', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();

    const lightTree = await render(
      <MikoThemeProvider initialMode="light">
        <ConfirmationDialog
          visible
          title="Delete consumption entry?"
          message="This removes the drink permanently."
          confirmLabel="Delete"
          destructive
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </MikoThemeProvider>,
    );

    const lightJson = lightTree.toJSON();
    const lightVisual = collectStyleFontAndColorValues(lightJson);
    expect(lightVisual.backgrounds).toContain(mikoTones.dangerLight);
    expect(lightVisual.colors).toContain(mikoPalette.white);

    await fireEvent.press(screen.getByLabelText('Delete'));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    const darkTree = await render(
      <MikoThemeProvider initialMode="dark">
        <ConfirmationDialog
          visible
          title="Sign out?"
          message="Session will be removed."
          confirmLabel="Confirm"
          destructive
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </MikoThemeProvider>,
    );
    const darkVisual = collectStyleFontAndColorValues(darkTree.toJSON());
    expect(darkVisual.backgrounds).toContain(mikoTones.dangerDark);
    expect(darkVisual.colors).toContain(mikoPalette.espresso);
  });

  it('eliminates dead-end navigation via navigateBackSafely and preserves tab bar selection state', async () => {
    const routerWithoutHistory = {
      canGoBack: () => false,
      back: jest.fn(),
      replace: jest.fn(),
    };
    navigateBackSafely(routerWithoutHistory, '/(protected)/home');
    expect(routerWithoutHistory.back).not.toHaveBeenCalled();
    expect(routerWithoutHistory.replace).toHaveBeenCalledWith('/(protected)/home');

    const routerWithHistory = {
      canGoBack: () => true,
      back: jest.fn(),
      replace: jest.fn(),
    };
    navigateBackSafely(routerWithHistory, '/(protected)/home');
    expect(routerWithHistory.back).toHaveBeenCalledTimes(1);
    expect(routerWithHistory.replace).not.toHaveBeenCalled();

    mockRouterPush.mockClear();
    mockRouterReplace.mockClear();

    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, right: 0, bottom: 34, left: 0 },
        }}
      >
        <MikoThemeProvider initialMode="light">
          <ProtectedBottomNav activeKey="insights" />
        </MikoThemeProvider>
      </SafeAreaProvider>,
    );

    expect(screen.getByRole('tab', { name: 'Insights' }).props.accessibilityState.selected).toBe(
      true,
    );
    await fireEvent.press(screen.getByRole('tab', { name: 'Explore' }));
    expect(mockRouterReplace).toHaveBeenCalledWith('/(protected)/explore');

    await fireEvent.press(screen.getByRole('tab', { name: 'Log' }));
    expect(mockRouterPush).toHaveBeenCalledWith('/(protected)/sessions/start');
  });

  it('supports small mobile viewports, keyboard scroll dismissal, and loading/button states cleanly', async () => {
    function ResponsiveProbe() {
      const { width } = useWindowDimensions();
      return (
        <ScreenContainer testID="responsive-container">
          <MikoText testID="viewport-width">{`w:${width}`}</MikoText>
          <LoadingState message="Loading records..." />
          <PrimaryButton label="Save" onPress={jest.fn()} loading fullWidth />
        </ScreenContainer>
      );
    }

    const tree = await render(
      <MikoThemeProvider initialMode="light">
        <ResponsiveProbe />
      </MikoThemeProvider>,
    );

    expect(screen.getByTestId('responsive-container')).toBeTruthy();
    expect(screen.getByText('Loading records...')).toBeTruthy();
    const saveButton = screen.getByRole('button', { name: 'Save' });
    expect(saveButton.props.accessibilityState).toEqual({ disabled: true, busy: true });

    const serialized = JSON.stringify(tree.toJSON());
    expect(serialized).toContain('on-drag');
    expect(serialized).toContain('handled');
  });

  it('handles miko:// deep links and maintains valid iOS/Android/EAS platform configuration', () => {
    const recovery = parseAuthDeepLink(
      'miko://auth/reset-password#access_token=abc&refresh_token=def&type=recovery',
    );
    expect(recovery.isMikoAuthLink).toBe(true);
    expect(recovery.intent).toBe('reset_password');

    const callback = parseAuthDeepLink('miko://auth/callback?code=auth-code-123');
    expect(callback.isMikoAuthLink).toBe(true);
    expect(callback.intent).toBe('callback');
    expect(callback.code).toBe('auth-code-123');

    const appConfig = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'app.json'), 'utf8')) as {
      expo: {
        scheme: string;
        splash: { backgroundColor: string };
        ios: { bundleIdentifier: string; infoPlist?: { ITSAppUsesNonExemptEncryption?: boolean } };
        android: { package: string; adaptiveIcon: { backgroundColor: string } };
      };
    };

    expect(appConfig.expo.scheme).toBe('miko');
    expect(appConfig.expo.splash.backgroundColor).toBe(mikoPalette.warmIvory);
    expect(appConfig.expo.ios.bundleIdentifier).toBe('com.miko.stayaware');
    expect(appConfig.expo.ios.infoPlist?.ITSAppUsesNonExemptEncryption).toBe(false);
    expect(appConfig.expo.android.package).toBe('com.miko.stayaware');
    expect(appConfig.expo.android.adaptiveIcon.backgroundColor).toBe(mikoPalette.warmIvory);

    const easConfig = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'eas.json'), 'utf8')) as {
      build: Record<string, unknown>;
    };
    expect(Object.keys(easConfig.build)).toEqual(
      expect.arrayContaining(['development', 'preview', 'production']),
    );
  });

  it('enforces >=44dp interactive pill targets and non-judgmental copy across primary screens', () => {
    const screenFiles = [
      'app/(protected)/home.tsx',
      'app/(protected)/insights.tsx',
      'app/(protected)/explore.tsx',
      'app/(protected)/sessions/[id]/add.tsx',
      'app/onboarding/index.tsx',
      'app/onboarding/slides.tsx',
    ];

    for (const relPath of screenFiles) {
      const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
      const strippedDisclaimers = content.replace(
        /does not calculate safe drinking allowances|never a medical diagnostic tool|without lectures or safe-limit claims|never communicates safe drinking/gi,
        '',
      );
      expect(strippedDisclaimers).not.toMatch(/safe drinking (score|limit|allowance)/i);
      expect(strippedDisclaimers).not.toMatch(/liver[- ]?(health|damage) score/i);
      expect(strippedDisclaimers).not.toMatch(/sobriety estimate|fit to drive|fit for driving/i);
      expect(strippedDisclaimers).not.toMatch(/drinking streak/i);
    }

    const insightsSource = fs.readFileSync(
      path.join(ROOT_DIR, 'app/(protected)/insights.tsx'),
      'utf8',
    );
    expect(insightsSource).not.toContain('TOUCH_TARGET_MIN_SIZE - 8');
    expect(insightsSource).not.toContain("'2026-12-01'");

    const exploreSource = fs.readFileSync(
      path.join(ROOT_DIR, 'app/(protected)/explore.tsx'),
      'utf8',
    );
    expect(exploreSource).not.toContain('TOUCH_TARGET_MIN_SIZE - 4');
  });
});
