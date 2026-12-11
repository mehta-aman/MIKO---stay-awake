import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MikoCaption, MikoCard, MikoLabel, TertiaryButton } from '@/components';
import { mikoPalette, useMikoTheme } from '@/theme';

export interface MikoBarDatum {
  key: string;
  label: string;
  value: number;
  formattedValue: string;
  isIncomplete?: boolean;
}

export interface MikoBarChartProps {
  title: string;
  subtitle?: string;
  bars: readonly MikoBarDatum[];
  emptyMessage?: string;
  testID?: string;
}

/**
 * Accessible, neutral bar chart styled with Terracotta & Sandstone (never green health/safety cues).
 * Includes an expandable textual breakdown for screen readers and numeric inspection.
 */
export function MikoBarChart({
  title,
  subtitle,
  bars,
  emptyMessage = 'No recorded entries for this period yet.',
  testID,
}: MikoBarChartProps) {
  const { theme } = useMikoTheme();
  const [showTable, setShowTable] = useState(false);

  const maxValue = bars.reduce((max, b) => Math.max(max, b.value), 0);
  const hasAnyData = bars.some((b) => b.value > 0);

  return (
    <MikoCard testID={testID}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            <MikoLabel>{title}</MikoLabel>
            {subtitle ? <MikoCaption>{subtitle}</MikoCaption> : null}
          </View>
          {bars.length > 0 ? (
            <TertiaryButton
              label={showTable ? 'Hide table' : 'Text view'}
              onPress={() => setShowTable((prev) => !prev)}
            />
          ) : null}
        </View>

        {!hasAnyData ? (
          <MikoCaption>{emptyMessage}</MikoCaption>
        ) : (
          <View style={styles.barsList} accessibilityRole="summary" accessibilityLabel={title}>
            {bars.map((bar) => {
              const ratio = maxValue > 0 ? bar.value / maxValue : 0;
              const widthPercent =
                bar.value > 0 ? `${Math.max(4, Math.round(ratio * 100))}%` : '0%';
              const barColor = bar.isIncomplete ? mikoPalette.sandstone : mikoPalette.terracotta;

              return (
                <View
                  key={bar.key}
                  accessible
                  accessibilityLabel={`${bar.label}: ${bar.formattedValue}${bar.isIncomplete ? ' (in progress)' : ''}`}
                  style={styles.barRow}
                >
                  <View style={styles.labelCol}>
                    <MikoCaption tone="primary" numberOfLines={1}>
                      {bar.label}
                    </MikoCaption>
                  </View>
                  <View
                    style={[
                      styles.track,
                      {
                        backgroundColor: theme.colors.surfaceSubtle,
                        borderRadius: theme.radii.pill,
                      },
                    ]}
                  >
                    {bar.value > 0 ? (
                      <View
                        style={[
                          styles.fill,
                          {
                            width: widthPercent as `${number}%`,
                            backgroundColor: barColor,
                            borderRadius: theme.radii.pill,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                  <View style={styles.valueCol}>
                    <MikoCaption tone="primary" align="right" numberOfLines={1}>
                      {bar.formattedValue}
                    </MikoCaption>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {showTable && bars.length > 0 ? (
          <View
            style={[
              styles.textTable,
              {
                borderTopColor: theme.colors.borderSubtle,
              },
            ]}
          >
            {bars.map((bar) => (
              <View key={`txt-${bar.key}`} style={styles.textRow}>
                <MikoCaption>
                  {bar.label}
                  {bar.isIncomplete ? ' (in progress)' : ''}
                </MikoCaption>
                <MikoCaption tone="primary">{bar.formattedValue}</MikoCaption>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </MikoCard>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  barsList: {
    gap: 8,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  labelCol: {
    width: 78,
  },
  track: {
    flex: 1,
    height: 12,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  valueCol: {
    width: 68,
  },
  textTable: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    gap: 4,
  },
  textRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
