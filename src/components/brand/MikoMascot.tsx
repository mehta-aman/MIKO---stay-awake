import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Image, StyleSheet, View, type ViewStyle } from 'react-native';

import { MikoCaption } from '../typography/MikoCaption';
import { MikoLabel } from '../typography/MikoLabel';
import { useMikoTheme } from '@/theme';
import { MASCOT_EXPRESSION_ASSETS, type MascotExpression } from '@/theme/assets';

export type MikoMascotSize = 'sm' | 'md' | 'lg' | 'xl' | number;

export interface MikoMascotProps {
  /** Expression identifier mapped to individual approved meerkat artwork. */
  expression?: MascotExpression;
  /** Preset token or explicit square dimension in dp. */
  size?: MikoMascotSize;
  /** Accessible description announced to screen readers. */
  accessibilityLabel?: string;
  /** Enables a gentle idle float animation when true. */
  animated?: boolean;
  /** Test identifier for RNTL queries. */
  testID?: string;
  style?: ViewStyle;
}

const PRESET_SIZES: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
  sm: 64,
  md: 104,
  lg: 148,
  xl: 196,
};

/**
 * Approved MIKO meerkat mascot wrapper.
 * Loads individual transparent expression artwork when supplied, or renders a documented
 * non-synthetic placeholder without redrawing or fabricating a substitute character.
 */
export function MikoMascot({
  expression = 'friendly',
  size = 'md',
  accessibilityLabel,
  animated = false,
  testID,
  style,
}: MikoMascotProps) {
  const { theme } = useMikoTheme();
  const [translateY] = useState(() => new Animated.Value(0));
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState<boolean | null>(() =>
    typeof AccessibilityInfo.isReduceMotionEnabled === 'function' ? null : false,
  );

  const dimension = typeof size === 'number' ? size : PRESET_SIZES[size];
  const slot = MASCOT_EXPRESSION_ASSETS[expression];
  const resolvedLabel = accessibilityLabel ?? `MIKO meerkat mascot (${expression} expression)`;

  useEffect(() => {
    let active = true;
    if (typeof AccessibilityInfo.isReduceMotionEnabled === 'function') {
      void AccessibilityInfo.isReduceMotionEnabled()
        .then((enabled) => {
          if (active) {
            setReduceMotionEnabled(enabled);
          }
        })
        .catch(() => {
          if (active) {
            setReduceMotionEnabled(false);
          }
        });
    }

    const subscription =
      typeof AccessibilityInfo.addEventListener === 'function'
        ? AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
            setReduceMotionEnabled(enabled);
          })
        : null;

    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (!animated || reduceMotionEnabled !== false) {
      translateY.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(translateY, {
          toValue: -4,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 1400,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();
    return () => loop.stop();
  }, [animated, reduceMotionEnabled, translateY]);

  return (
    <Animated.View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={resolvedLabel}
      style={[
        {
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      {slot.source ? (
        <Image
          source={slot.source}
          style={{ width: dimension, height: dimension }}
          resizeMode="contain"
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            {
              width: dimension,
              height: dimension,
              borderRadius: theme.radii.xl,
              borderColor: theme.colors.borderStrong,
              backgroundColor: theme.colors.surfaceSubtle,
              padding: dimension < 84 ? theme.spacing.xxs : theme.spacing.sm,
            },
          ]}
        >
          <MikoLabel
            tone="accent"
            align="center"
            style={{ fontSize: dimension < 84 ? 10 : 12 }}
            numberOfLines={1}
          >
            MIKO
          </MikoLabel>
          <MikoCaption
            tone="primary"
            align="center"
            style={{ fontSize: dimension < 84 ? 10 : 12 }}
            numberOfLines={1}
          >
            {expression}
          </MikoCaption>
          {dimension >= 100 ? (
            <MikoCaption
              tone="secondary"
              align="center"
              style={{ fontSize: 10, lineHeight: 13 }}
              numberOfLines={2}
            >
              asset pending
            </MikoCaption>
          ) : null}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
});
