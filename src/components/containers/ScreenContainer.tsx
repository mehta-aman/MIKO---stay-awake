import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useMikoTheme } from '@/theme';

export interface ScreenContainerProps {
  children: ReactNode;
  scroll?: boolean;
  keyboardAware?: boolean;
  edges?: readonly Edge[];
  padded?: boolean;
  contentStyle?: ViewStyle;
  testID?: string;
}

/**
 * Safe-area and keyboard-aware mobile screen wrapper styled with the active MIKO canvas.
 */
export function ScreenContainer({
  children,
  scroll = true,
  keyboardAware = true,
  edges = ['top', 'bottom'],
  padded = true,
  contentStyle,
  testID,
}: ScreenContainerProps) {
  const { theme } = useMikoTheme();

  const innerContent = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        {
          padding: padded ? theme.spacing.lg : 0,
          gap: theme.spacing.lg,
          flexGrow: 1,
        },
        contentStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.flex,
        {
          padding: padded ? theme.spacing.lg : 0,
          gap: theme.spacing.lg,
        },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView
      testID={testID}
      edges={edges}
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
    >
      {keyboardAware ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {innerContent}
        </KeyboardAvoidingView>
      ) : (
        innerContent
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
