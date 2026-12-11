import { StyleSheet, View } from 'react-native';

import { MikoCaption, MikoCard, MikoLabel, StatusBadge } from '@/components';
import { useAppSessionStore } from '@/state/useAppSessionStore';

/**
 * Displays an explicit, non-crashing notice when Supabase client environment variables
 * have not yet been supplied in .env.
 */
export function SupabaseConfigBanner() {
  const supabaseConfigured = useAppSessionStore((state) => state.supabaseConfigured);

  if (supabaseConfigured) {
    return null;
  }

  return (
    <MikoCard tone="accent" elevation="none" testID="supabase-config-banner">
      <View style={styles.content}>
        <StatusBadge status="missing" label="Backend setup pending" />
        <MikoLabel tone="accent">Supabase Configuration Required</MikoLabel>
        <MikoCaption tone="primary">
          Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env to enable live
          authentication. MIKO never simulates or fakes user sessions.
        </MikoCaption>
      </View>
    </MikoCard>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 6,
  },
});
