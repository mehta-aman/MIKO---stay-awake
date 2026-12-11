import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { insightsQueryKeys } from '@/hooks/useInsights';
import type {
  ConsumptionEntryCreateInput,
  ConsumptionEntryUpdateInput,
  StartSessionInput,
} from '@/domain/validation/consumption';
import {
  consumptionService,
  type AddBeverageEntryFromCatalogueParams,
} from '@/services/consumption/consumptionService';

export const consumptionQueryKeys = {
  all: ['consumption'] as const,
  sessions: (userId: string) => [...consumptionQueryKeys.all, 'sessions', userId] as const,
  sessionDetail: (userId: string, sessionId: string) =>
    [...consumptionQueryKeys.all, 'session', userId, sessionId] as const,
  entryDetail: (userId: string, entryId: string) =>
    [...consumptionQueryKeys.all, 'entry', userId, entryId] as const,
};

export function useSessionHistory(userId: string | undefined) {
  return useQuery({
    queryKey: consumptionQueryKeys.sessions(userId ?? 'anonymous'),
    queryFn: () => {
      if (!userId) return [];
      return consumptionService.listSessions(userId);
    },
    enabled: Boolean(userId),
  });
}

export function useSessionDetail(userId: string | undefined, sessionId: string | undefined) {
  return useQuery({
    queryKey: consumptionQueryKeys.sessionDetail(userId ?? 'anonymous', sessionId ?? ''),
    queryFn: () => {
      if (!userId || !sessionId) return null;
      return consumptionService.getSessionDetail(userId, sessionId);
    },
    enabled: Boolean(userId && sessionId),
  });
}

export function useEntryDetail(userId: string | undefined, entryId: string | undefined) {
  return useQuery({
    queryKey: consumptionQueryKeys.entryDetail(userId ?? 'anonymous', entryId ?? ''),
    queryFn: () => {
      if (!userId || !entryId) return null;
      return consumptionService.getEntryDetail(userId, entryId);
    },
    enabled: Boolean(userId && entryId),
  });
}

export function useStartSession(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StartSessionInput = {}) => {
      if (!userId) throw new Error('Authenticated user required.');
      return consumptionService.startSession(userId, input);
    },
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: consumptionQueryKeys.sessions(userId) });
        void queryClient.invalidateQueries({ queryKey: insightsQueryKeys.all });
      }
    },
  });
}

export function useCompleteSession(userId: string | undefined, sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => {
      if (!userId) throw new Error('Authenticated user required.');
      return consumptionService.completeSession(userId, sessionId);
    },
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: consumptionQueryKeys.sessions(userId) });
        void queryClient.invalidateQueries({
          queryKey: consumptionQueryKeys.sessionDetail(userId, sessionId),
        });
        void queryClient.invalidateQueries({ queryKey: insightsQueryKeys.all });
      }
    },
  });
}

export function useAddEntryFromCatalogue(userId: string | undefined, sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: Omit<AddBeverageEntryFromCatalogueParams, 'userId' | 'sessionId'>) => {
      if (!userId) throw new Error('Authenticated user required.');
      return consumptionService.addEntryFromBeverage({ ...params, userId, sessionId });
    },
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: consumptionQueryKeys.sessions(userId) });
        void queryClient.invalidateQueries({
          queryKey: consumptionQueryKeys.sessionDetail(userId, sessionId),
        });
        void queryClient.invalidateQueries({ queryKey: insightsQueryKeys.all });
      }
    },
  });
}

export function useAddCustomEntry(userId: string | undefined, sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<ConsumptionEntryCreateInput, 'sessionId'>) => {
      if (!userId) throw new Error('Authenticated user required.');
      return consumptionService.addEntry(userId, { ...input, sessionId });
    },
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: consumptionQueryKeys.sessions(userId) });
        void queryClient.invalidateQueries({
          queryKey: consumptionQueryKeys.sessionDetail(userId, sessionId),
        });
        void queryClient.invalidateQueries({ queryKey: insightsQueryKeys.all });
      }
    },
  });
}

export function useUpdateConsumptionEntry(userId: string | undefined, sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, update }: { entryId: string; update: ConsumptionEntryUpdateInput }) => {
      if (!userId) throw new Error('Authenticated user required.');
      return consumptionService.updateEntry(userId, entryId, update);
    },
    onSuccess: (_, variables) => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: consumptionQueryKeys.sessions(userId) });
        void queryClient.invalidateQueries({
          queryKey: consumptionQueryKeys.sessionDetail(userId, sessionId),
        });
        void queryClient.invalidateQueries({
          queryKey: consumptionQueryKeys.entryDetail(userId, variables.entryId),
        });
      }
    },
  });
}

export function useDeleteConsumptionEntry(userId: string | undefined, sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entryId: string) => {
      if (!userId) throw new Error('Authenticated user required.');
      return consumptionService.deleteEntry(userId, entryId);
    },
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: consumptionQueryKeys.sessions(userId) });
        void queryClient.invalidateQueries({
          queryKey: consumptionQueryKeys.sessionDetail(userId, sessionId),
        });
        void queryClient.invalidateQueries({ queryKey: insightsQueryKeys.all });
      }
    },
  });
}

export function useSyncConsumptionQueue(userId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => {
      if (!userId) throw new Error('Authenticated user required.');
      return consumptionService.syncPending(userId);
    },
    onSuccess: () => {
      if (userId) {
        void queryClient.invalidateQueries({ queryKey: consumptionQueryKeys.all });
        void queryClient.invalidateQueries({ queryKey: insightsQueryKeys.all });
      }
    },
  });
}
