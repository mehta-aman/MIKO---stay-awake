import { fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import * as ExpoFont from 'expo-font';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  MikoCaption,
  MikoHeading,
  MikoLabel,
  MikoMascot,
  MikoTabBar,
  MikoText,
  MikoTextInput,
  MikoWordmark,
  PrimaryButton,
  QuantityInput,
  SearchInput,
  SecondaryButton,
  SelectField,
  StatusBadge,
  TertiaryButton,
} from '@/components';
import { DesignSystemShowcase } from '@/showcase/DesignSystemShowcase';
import { MikoThemeProvider, useMikoFonts, type ThemeMode } from '@/theme';
import { MASCOT_EXPRESSIONS } from '@/theme/assets';

const TEST_INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function TestWrapper({
  children,
  initialMode = 'light',
}: {
  children: ReactNode;
  initialMode?: ThemeMode;
}) {
  return (
    <SafeAreaProvider initialMetrics={TEST_INITIAL_METRICS}>
      <MikoThemeProvider initialMode={initialMode}>{children}</MikoThemeProvider>
    </SafeAreaProvider>
  );
}

describe('Phase 1 Design System & Reusable Components', () => {
  describe('Typography & Font Loading', () => {
    it('renders Fredoka headings and Nunito Sans body/caption/label primitives', async () => {
      await render(
        <TestWrapper>
          <MikoHeading level="h1">Track with clarity</MikoHeading>
          <MikoText variant="body">Stay aware every day</MikoText>
          <MikoCaption>Source: Verified</MikoCaption>
          <MikoLabel required>ABV %</MikoLabel>
        </TestWrapper>,
      );

      const heading = screen.getByRole('header', { name: 'Track with clarity' });
      expect(heading.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ fontFamily: 'Fredoka_600SemiBold' })]),
      );

      const body = screen.getByText('Stay aware every day');
      expect(body.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ fontFamily: 'NunitoSans_400Regular' })]),
      );

      expect(screen.getByText('Source: Verified')).toBeTruthy();
      expect(screen.getByText('ABV % *')).toBeTruthy();
    });

    it('gates readiness until Fredoka and Nunito Sans fonts load or error', async () => {
      const useFontsSpy = jest.spyOn(ExpoFont, 'useFonts');
      useFontsSpy.mockReturnValueOnce([false, null]);

      const pendingHook = await renderHook(() => useMikoFonts());
      expect(pendingHook.result.current.isReady).toBe(false);
      expect(pendingHook.result.current.fontsLoaded).toBe(false);

      useFontsSpy.mockReturnValueOnce([true, null]);
      const loadedHook = await renderHook(() => useMikoFonts());
      expect(loadedHook.result.current.isReady).toBe(true);
      expect(loadedHook.result.current.fontsLoaded).toBe(true);

      useFontsSpy.mockRestore();
    });
  });

  describe('Buttons', () => {
    it('handles presses and respects disabled/loading accessibility states', async () => {
      const onPrimary = jest.fn();
      const onSecondary = jest.fn();
      const onTertiary = jest.fn();
      const onIcon = jest.fn();
      const onDisabled = jest.fn();

      await render(
        <TestWrapper>
          <PrimaryButton label="Save Entry" onPress={onPrimary} />
          <SecondaryButton label="Cancel" onPress={onSecondary} />
          <TertiaryButton label="Learn more" onPress={onTertiary} />
          <IconButton icon="add" accessibilityLabel="Quick add drink" onPress={onIcon} />
          <PrimaryButton label="Disabled Action" onPress={onDisabled} disabled />
          <PrimaryButton label="Busy Action" onPress={onDisabled} loading />
        </TestWrapper>,
      );

      await fireEvent.press(screen.getByRole('button', { name: 'Save Entry' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Learn more' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Quick add drink' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Disabled Action' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Busy Action' }));

      expect(onPrimary).toHaveBeenCalledTimes(1);
      expect(onSecondary).toHaveBeenCalledTimes(1);
      expect(onTertiary).toHaveBeenCalledTimes(1);
      expect(onIcon).toHaveBeenCalledTimes(1);
      expect(onDisabled).not.toHaveBeenCalled();
    });
  });

  describe('Inputs', () => {
    it('supports text input, search clearing, quantity stepping, and select modal picking', async () => {
      const onText = jest.fn();
      const onSearch = jest.fn();
      const onQty = jest.fn();
      const onSelect = jest.fn();

      await render(
        <TestWrapper>
          <MikoTextInput
            label="Drink Name"
            value="Pilsner"
            onChangeText={onText}
            errorText="Name is required"
          />
          <SearchInput value="Lager" onChangeText={onSearch} />
          <QuantityInput label="Volume" value="330" unit="ml" step={10} onChangeText={onQty} />
          <SelectField
            label="Unit"
            value="ml"
            options={[
              { label: 'Millilitres (ml)', value: 'ml' },
              { label: 'Fluid ounces (fl oz)', value: 'fl_oz' },
            ]}
            onSelect={onSelect}
          />
        </TestWrapper>,
      );

      expect(screen.getByText('Name is required')).toBeTruthy();

      await fireEvent.changeText(screen.getByLabelText('Drink Name'), 'Amber Ale');
      expect(onText).toHaveBeenCalledWith('Amber Ale');

      await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
      expect(onSearch).toHaveBeenCalledWith('');

      await fireEvent.press(screen.getByRole('button', { name: 'Increase Volume' }));
      expect(onQty).toHaveBeenCalledWith('340');

      await fireEvent.press(screen.getByRole('button', { name: 'Decrease Volume' }));
      expect(onQty).toHaveBeenCalledWith('320');

      await fireEvent.press(screen.getByRole('button', { name: 'Unit' }));
      await fireEvent.press(screen.getByText('Fluid ounces (fl oz)'));
      expect(onSelect).toHaveBeenCalledWith('fl_oz');
    });
  });

  describe('Status Badges & Feedback', () => {
    it('renders distinct verified, estimated, missing, and attention badges', async () => {
      await render(
        <TestWrapper>
          <StatusBadge status="verified" />
          <StatusBadge status="estimated" />
          <StatusBadge status="missing" />
          <StatusBadge status="attention" />
        </TestWrapper>,
      );

      expect(screen.getByLabelText('Status: Verified')).toBeTruthy();
      expect(screen.getByLabelText('Status: Estimated')).toBeTruthy();
      expect(screen.getByLabelText('Status: Missing data')).toBeTruthy();
      expect(screen.getByLabelText('Status: Attention')).toBeTruthy();
    });

    it('renders EmptyState, LoadingState, ErrorState, and ConfirmationDialog', async () => {
      const onAction = jest.fn();
      const onRetry = jest.fn();
      const onConfirm = jest.fn();
      const onCancel = jest.fn();

      await render(
        <TestWrapper>
          <EmptyState
            title="Nothing logged"
            description="Start by adding a beverage"
            actionLabel="Add drink"
            onAction={onAction}
          />
          <LoadingState message="Syncing offline drafts" />
          <ErrorState message="Could not reach server" onRetry={onRetry} />
          <ConfirmationDialog
            visible
            title="Delete record?"
            message="This action removes the entry."
            onConfirm={onConfirm}
            onCancel={onCancel}
          />
        </TestWrapper>,
      );

      expect(screen.getByRole('progressbar', { name: 'Syncing offline drafts' })).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Add drink' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));

      expect(onAction).toHaveBeenCalledTimes(1);
      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('Mascot, Wordmark & Navigation', () => {
    it('supports all 9 mascot expressions with documented fallback placeholders and accessibility labels', async () => {
      await render(
        <TestWrapper>
          <MikoWordmark size="md" />
          {MASCOT_EXPRESSIONS.map((expression) => (
            <MikoMascot key={expression} expression={expression} size="sm" />
          ))}
          <MikoMascot
            expression="celebrating"
            size="lg"
            accessibilityLabel="Custom celebrating MIKO mascot"
          />
        </TestWrapper>,
      );

      expect(screen.getByLabelText('MIKO')).toBeTruthy();
      for (const expression of MASCOT_EXPRESSIONS) {
        expect(
          screen.getByLabelText(`MIKO meerkat mascot (${expression} expression)`),
        ).toBeTruthy();
      }
      expect(screen.getByLabelText('Custom celebrating MIKO mascot')).toBeTruthy();
    });

    it('renders MikoTabBar with accessible tabs and selection handling', async () => {
      const onSelect = jest.fn();
      await render(
        <TestWrapper>
          <MikoTabBar
            activeKey="home"
            onSelect={onSelect}
            items={[
              { key: 'home', label: 'Home', icon: 'home-outline' },
              { key: 'log', label: 'Log', icon: 'add', isProminent: true },
              { key: 'profile', label: 'Profile', icon: 'person-outline' },
            ]}
          />
        </TestWrapper>,
      );

      const homeTab = screen.getByRole('tab', { name: 'Home' });
      const logTab = screen.getByRole('tab', { name: 'Log' });
      expect(homeTab.props.accessibilityState).toEqual({ selected: true });
      expect(logTab.props.accessibilityState).toEqual({ selected: false });

      await fireEvent.press(logTab);
      expect(onSelect).toHaveBeenCalledWith('log');
    });
  });

  describe('Theme Switching & Showcase', () => {
    it('defaults to Warm Ivory light mode and switches cleanly to Espresso dark mode', async () => {
      await render(
        <TestWrapper>
          <DesignSystemShowcase />
        </TestWrapper>,
      );

      expect(screen.getByText('Active theme: Warm Ivory Light')).toBeTruthy();
      const showcase = screen.getByTestId('design-system-showcase');
      expect(showcase.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ backgroundColor: '#F5F0E6' })]),
      );

      await fireEvent.press(screen.getByTestId('theme-toggle-button'));

      expect(screen.getByText('Active theme: Espresso Dark')).toBeTruthy();
      expect(showcase.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ backgroundColor: '#29251F' })]),
      );
    });
  });
});
