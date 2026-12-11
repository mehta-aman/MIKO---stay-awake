import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { TertiaryButton } from '@/components';
import { DesignSystemShowcase } from '@/showcase/DesignSystemShowcase';
import { useMikoTheme } from '@/theme';

/** Development showcase route accessible without disrupting production Phase 2 gating. */
export default function DesignSystemDevRoute() {
  const router = useRouter();
  const { theme } = useMikoTheme();

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <DesignSystemShowcase />
      <View style={{ paddingBottom: 8, alignItems: 'center' }}>
        <TertiaryButton label="Back to MIKO Flow" onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}
