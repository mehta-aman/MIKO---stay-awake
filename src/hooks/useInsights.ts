import { useQuery } from '@tanstack/react-query';

import type { InsightsPeriodPreset } from '@/domain/models/insights';
import { insightsRepository } from '@/services/insights/insightsRepository';

export const insightsQueryKeys = {
  all: ['insights'] as const,
  snapshot: (
    userId: string,
    preset: InsightsPeriodPreset,
    customStartDate?: string,
    customEndDate?: string,
    timeZone?: string,
  ) =>
    [
      ...insightsQueryKeys.all,
      userId,
      preset,
      customStartDate ?? '',
      customEndDate ?? '',
      timeZone ?? '',
    ] as const,
};

export interface UseDashboardInsightsParams {
  userId: string | undefined;
  preset: InsightsPeriodPreset;
  customStartDate?: string;
  customEndDate?: string;
  timeZone?: string;
}

export function useDashboardAndInsights({
  userId,
  preset,
  customStartDate,
  customEndDate,
  timeZone,
}: UseDashboardInsightsParams) {
  return useQuery({
    queryKey: insightsQueryKeys.snapshot(
      userId ?? 'anonymous',
      preset,
      customStartDate,
      customEndDate,
      timeZone,
    ),
    queryFn: () => {
      if (!userId) {
        throw new Error('Authenticated user required.');
      }
      return insightsRepository.loadDashboardAndInsights({
        userId,
        preset,
        customStartDate,
        customEndDate,
        timeZone,
      });
    },
    enabled: Boolean(userId),
  });
}
