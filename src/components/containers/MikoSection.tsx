import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { MikoCaption } from '../typography/MikoCaption';
import { MikoHeading } from '../typography/MikoHeading';
import { useMikoTheme } from '@/theme';

export interface MikoSectionProps {
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
  children: ReactNode;
  style?: ViewStyle;
}

/**
 * Titled vertical section wrapper with optional subtitle and right-aligned action slot.
 */
export function MikoSection({ title, subtitle, rightSlot, children, style }: MikoSectionProps) {
  const { theme } = useMikoTheme();

  return (
    <View style={[styles.container, { gap: theme.spacing.sm }, style]}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <MikoHeading level="h3">{title}</MikoHeading>
          {subtitle ? <MikoCaption>{subtitle}</MikoCaption> : null}
        </View>
        {rightSlot ? <View>{rightSlot}</View> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
});
