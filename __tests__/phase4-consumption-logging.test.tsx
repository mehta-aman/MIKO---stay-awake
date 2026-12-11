import fs from 'node:fs';
import path from 'node:path';

import type { SupabaseClient } from '@supabase/supabase-js';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import EntryDetailScreen from '../app/(protected)/entries/[entryId]';
import SessionOverviewScreen from '../app/(protected)/sessions/[id]';
import AddBeverageToSessionScreen from '../app/(protected)/sessions/[id]/add';
import SessionHistoryScreen from '../app/(protected)/sessions/index';
import StartSessionScreen from '../app/(protected)/sessions/start';
import { calculateSessionTotals, computeConsumptionEntryMetrics } from '@/domain/calculations';
import { createDefaultOnboardingProgress } from '@/domain/models/onboarding';
import { createConsumptionService } from '@/services/consumption/consumptionService';
import {
  ConsumptionRemoteError,
  type RemoteConsumptionRepository,
} from '@/services/consumption/supabaseConsumptionRepository';
import { resetSupabaseClientCache, submitAuthoritativeEligibility } from '@/services/supabase';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import {
  createConsumptionStorage,
  type ConsumptionStoreDriver,
  type SyncQueueRow,
} from '@/storage/consumptionStorage';
import { syncPendingConsumptionQueue } from '@/storage/sync/consumptionSyncEngine';
import { MikoThemeProvider } from '@/theme';

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();
let mockRouteParams: { id?: string; entryId?: string } = {};

jest.mock('@/storage/consumptionDriver', () => {
  const sessions = new Map<string, { userId: string; startedAt: string; payloadJson: string }>();
  const entries = new Map<
    string,
    { userId: string; sessionId: string; consumedAt: string; payloadJson: string }
  >();
  const queue = new Map<string, SyncQueueRow>();

  return {
    defaultConsumptionDriver: {
      async ensureTables() {},
      async listSessionPayloads(userId: string) {
        return Array.from(sessions.values())
          .filter((s) => s.userId === userId)
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
          .map((s) => s.payloadJson);
      },
      async getSessionPayload(userId: string, sessionId: string) {
        return sessions.get(`${userId}::${sessionId}`)?.payloadJson ?? null;
      },
      async upsertSessionPayload(
        userId: string,
        sessionId: string,
        startedAt: string,
        payloadJson: string,
      ) {
        sessions.set(`${userId}::${sessionId}`, { userId, startedAt, payloadJson });
      },
      async deleteSessionPayload(userId: string, sessionId: string) {
        sessions.delete(`${userId}::${sessionId}`);
        for (const [key, val] of entries.entries()) {
          if (val.userId === userId && val.sessionId === sessionId) {
            entries.delete(key);
          }
        }
      },
      async listEntryPayloadsForSession(userId: string, sessionId: string) {
        return Array.from(entries.values())
          .filter((e) => e.userId === userId && e.sessionId === sessionId)
          .sort((a, b) => b.consumedAt.localeCompare(a.consumedAt))
          .map((e) => e.payloadJson);
      },
      async getEntryPayload(userId: string, entryId: string) {
        return entries.get(`${userId}::${entryId}`)?.payloadJson ?? null;
      },
      async upsertEntryPayload(
        userId: string,
        sessionId: string,
        entryId: string,
        consumedAt: string,
        payloadJson: string,
      ) {
        entries.set(`${userId}::${entryId}`, { userId, sessionId, consumedAt, payloadJson });
      },
      async deleteEntryPayload(userId: string, entryId: string) {
        entries.delete(`${userId}::${entryId}`);
      },
      async listQueueItems(userId: string) {
        return Array.from(queue.values())
          .filter((q) => q.userId === userId)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      },
      async upsertQueueItem(item: SyncQueueRow) {
        queue.set(`${item.userId}::${item.id}`, item);
      },
      async deleteQueueItem(userId: string, queueId: string) {
        queue.delete(`${userId}::${queueId}`);
      },
      async deleteQueueForEntity(userId: string, entityType: string, entityId: string) {
        for (const [key, val] of queue.entries()) {
          if (val.userId === userId && val.entityType === entityType && val.entityId === entityId) {
            queue.delete(key);
          }
        }
      },
      async clearUserScope(userId: string) {
        for (const [key, val] of sessions.entries()) {
          if (val.userId === userId) sessions.delete(key);
        }
        for (const [key, val] of entries.entries()) {
          if (val.userId === userId) entries.delete(key);
        }
        for (const [key, val] of queue.entries()) {
          if (val.userId === userId) queue.delete(key);
        }
      },
    },
  };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockRouteParams,
}));

function createInMemoryConsumptionDriver(): ConsumptionStoreDriver {
  const sessions = new Map<string, { userId: string; startedAt: string; payloadJson: string }>();
  const entries = new Map<
    string,
    { userId: string; sessionId: string; consumedAt: string; payloadJson: string }
  >();
  const queue = new Map<string, SyncQueueRow>();

  return {
    async ensureTables() {},
    async listSessionPayloads(userId) {
      return Array.from(sessions.values())
        .filter((s) => s.userId === userId)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
        .map((s) => s.payloadJson);
    },
    async getSessionPayload(userId, sessionId) {
      return sessions.get(`${userId}::${sessionId}`)?.payloadJson ?? null;
    },
    async upsertSessionPayload(userId, sessionId, startedAt, payloadJson) {
      sessions.set(`${userId}::${sessionId}`, { userId, startedAt, payloadJson });
    },
    async deleteSessionPayload(userId, sessionId) {
      sessions.delete(`${userId}::${sessionId}`);
      for (const [key, val] of entries.entries()) {
        if (val.userId === userId && val.sessionId === sessionId) {
          entries.delete(key);
        }
      }
    },
    async listEntryPayloadsForSession(userId, sessionId) {
      return Array.from(entries.values())
        .filter((e) => e.userId === userId && e.sessionId === sessionId)
        .sort((a, b) => b.consumedAt.localeCompare(a.consumedAt))
        .map((e) => e.payloadJson);
    },
    async getEntryPayload(userId, entryId) {
      return entries.get(`${userId}::${entryId}`)?.payloadJson ?? null;
    },
    async upsertEntryPayload(userId, sessionId, entryId, consumedAt, payloadJson) {
      entries.set(`${userId}::${entryId}`, { userId, sessionId, consumedAt, payloadJson });
    },
    async deleteEntryPayload(userId, entryId) {
      entries.delete(`${userId}::${entryId}`);
    },
    async listQueueItems(userId) {
      return Array.from(queue.values())
        .filter((q) => q.userId === userId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async upsertQueueItem(item) {
      queue.set(`${item.userId}::${item.id}`, item);
    },
    async deleteQueueItem(userId, queueId) {
      queue.delete(`${userId}::${queueId}`);
    },
    async deleteQueueForEntity(userId, entityType, entityId) {
      for (const [key, val] of queue.entries()) {
        if (val.userId === userId && val.entityType === entityType && val.entityId === entityId) {
          queue.delete(key);
        }
      }
    },
    async clearUserScope(userId) {
      for (const [key, val] of sessions.entries()) {
        if (val.userId === userId) sessions.delete(key);
      }
      for (const [key, val] of entries.entries()) {
        if (val.userId === userId) entries.delete(key);
      }
      for (const [key, val] of queue.entries()) {
        if (val.userId === userId) queue.delete(key);
      }
    },
  };
}

const TEST_INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const createdClients: QueryClient[] = [];

function ScreenWrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  createdClients.push(client);
  return (
    <SafeAreaProvider initialMetrics={TEST_INITIAL_METRICS}>
      <QueryClientProvider client={client}>
        <MikoThemeProvider>{children}</MikoThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

describe('Phase 4 Consumption Logging & Personal Tracking', () => {
  afterEach(() => {
    while (createdClients.length > 0) {
      createdClients.pop()?.clear();
    }
  });

  beforeEach(() => {
    mockReplace.mockReset();
    mockPush.mockReset();
    mockBack.mockReset();
    mockRouteParams = {};
    resetSupabaseClientCache();
  });

  describe('SQL Migrations, RLS & Authoritative Eligibility RPC (Static & Unit)', () => {
    const migrationsDir = path.resolve(__dirname, '../supabase/migrations');
    const migration004 = fs.readFileSync(
      path.join(migrationsDir, '202612110004_authoritative_eligibility_rpc.sql'),
      'utf8',
    );
    const migration005 = fs.readFileSync(
      path.join(migrationsDir, '202612110005_consumption_logging.sql'),
      'utf8',
    );

    it('defines consumption_sessions, consumption_entries, composite ownership FK, and RLS', () => {
      expect(migration005).toContain('CREATE TABLE public.consumption_sessions');
      expect(migration005).toContain('CREATE TABLE public.consumption_entries');
      expect(migration005).toContain('FOREIGN KEY (session_id, user_id)');
      expect(migration005).toContain(
        'ALTER TABLE public.consumption_sessions ENABLE ROW LEVEL SECURITY',
      );
      expect(migration005).toContain(
        'ALTER TABLE public.consumption_entries ENABLE ROW LEVEL SECURITY',
      );
      expect(migration005).toContain(
        'auth.uid() = user_id AND public.is_eligible_authenticated_user()',
      );
      expect(migration005).toContain('CREATE VIEW public.consumption_session_totals');
      expect(migration005).toContain('security_invoker = true');
    });

    it('authorizes eligibility strictly via server policy and fails closed when pending legal review', async () => {
      expect(migration004).toContain(
        'CREATE OR REPLACE FUNCTION public.evaluate_and_record_eligibility',
      );
      expect(migration004).toContain("IF v_policy.legal_review_status <> 'approved' THEN");
      expect(migration004).toContain("v_status := 'policy_pending_legal_review'");

      const mockClient = {
        rpc: jest.fn(async () => ({
          data: [
            {
              is_eligible: false,
              eligibility_status: 'policy_pending_legal_review',
              policy_version: '2026.02-in-draft',
              legal_review_status: 'pending_legal_review',
              minimum_legal_age_years: null,
            },
          ],
          error: null,
        })),
      } as unknown as SupabaseClient;

      const serverResult = await submitAuthoritativeEligibility(
        { dateOfBirth: '1995-01-01', countryCode: 'IN', stateCode: 'IN-KA' },
        mockClient,
      );

      expect(serverResult.ok).toBe(true);
      if (serverResult.ok) {
        expect(serverResult.data.isEligible).toBe(false);
        expect(serverResult.data.status).toBe('policy_pending_legal_review');
        expect(serverResult.data.policyVersion).toBe('2026.02-in-draft');
      }

      // Unconfigured client returns explicit failure
      const missingRes = await submitAuthoritativeEligibility(
        { dateOfBirth: '1995-01-01', countryCode: 'IN', stateCode: 'IN-KA' },
        null,
      );
      expect(missingRes.ok).toBe(false);
    });
  });

  describe('Consumption Service, Snapshots, Totals & Cross-User Isolation', () => {
    it('creates sessions, records beverage snapshots, preserves historical ABV, and computes decimal totals', async () => {
      const storage = createConsumptionStorage(createInMemoryConsumptionDriver());
      const service = createConsumptionService({ storage });

      const { session, sync } = await service.startSession('user-a', { title: 'Dinner' });
      expect(session.userId).toBe('user-a');
      expect(session.syncStatus).toBe('pending_create');
      expect(sync.ok).toBe(false);
      expect(sync.reason).toBe('supabase_not_configured');

      const catalogueDrink = {
        id: 'bev-lager',
        productName: 'Crisp Lager',
        variantName: '330 ml',
        brand: {
          id: 'b1',
          slug: 'b1',
          name: 'Sample Brewery',
          countryOfOrigin: 'IN',
          websiteUrl: null,
        },
        category: {
          id: 'c1',
          slug: 'beer',
          name: 'Beer',
          parentCategorySlug: null,
          displayOrder: 10,
        },
        abvPercentage: 5.0,
        verificationStatus: 'verified' as const,
        source: { sourceName: 'Official Label' },
      };

      const { entry: entry1 } = await service.addEntryFromBeverage({
        userId: 'user-a',
        sessionId: session.id,
        beverage: catalogueDrink,
        volumeMl: 330,
      });

      // Mutating the source catalogue object afterward does not mutate the persisted snapshot
      catalogueDrink.abvPercentage = 8.0;
      catalogueDrink.productName = 'Changed Product Name';

      const { entry: entry2 } = await service.addEntry('user-a', {
        sessionId: session.id,
        beverageId: null,
        beverageNameSnapshot: 'Reserve Wine',
        abvPercentageSnapshot: 13.5,
        verificationStatusSnapshot: 'unverified',
        volumeMl: 150,
        consumedAt: '2026-12-11T12:00:00Z',
      });

      const fetched = await service.getSessionDetail('user-a', session.id);
      expect(fetched).not.toBeNull();
      expect(fetched?.entries).toHaveLength(2);
      expect(fetched?.totals.totalVolumeMl).toBe(480);
      // Exact decimal sum: 13.0185 + 15.97725 = 28.99575
      expect(fetched?.totals.totalEthanolGramsExact).toBe('28.99575');
      // Exact decimal sum: 91.1295 + 111.84075 = 202.97025
      expect(fetched?.totals.totalAlcoholCaloriesExact).toBe('202.97025');

      const reloadedEntry1 = await service.getEntryDetail('user-a', entry1.id);
      expect(reloadedEntry1?.beverageNameSnapshot).toBe('Crisp Lager (330 ml)');
      expect(reloadedEntry1?.abvPercentageSnapshot).toBe(5);
      expect(entry2.clientIdempotencyKey).toBeTruthy();

      // Cross-user isolation: user-b cannot read, edit, delete, or add under user-a's session
      expect(await service.getSessionDetail('user-b', session.id)).toBeNull();
      expect(await service.listSessions('user-b')).toHaveLength(0);
      await expect(
        service.addEntry('user-b', {
          sessionId: session.id,
          beverageId: null,
          beverageNameSnapshot: 'Hijack',
          abvPercentageSnapshot: 5,
          verificationStatusSnapshot: 'unverified',
          volumeMl: 100,
          consumedAt: '2026-12-11T12:00:00Z',
        }),
      ).rejects.toThrow(/not found/i);
      await expect(
        service.updateEntry('user-b', entry1.id, {
          volumeMl: 500,
          abvPercentageSnapshot: 5,
          consumedAt: '2026-12-11T12:00:00Z',
        }),
      ).rejects.toThrow(/not found/i);
    });

    it('rejects invalid volumes, missing ABV, and edits/deletes entries cleanly', async () => {
      const storage = createConsumptionStorage(createInMemoryConsumptionDriver());
      const service = createConsumptionService({ storage });
      const { session } = await service.startSession('user-a');

      expect(computeConsumptionEntryMetrics(-50, 5).ok).toBe(false);
      expect(computeConsumptionEntryMetrics(330, null).ok).toBe(false);

      await expect(
        service.addEntryFromBeverage({
          userId: 'user-a',
          sessionId: session.id,
          beverage: {
            id: 'no-abv',
            productName: 'Unknown ABV Beer',
            variantName: null,
            brand: { id: 'b', slug: 'b', name: 'B', countryOfOrigin: 'IN', websiteUrl: null },
            category: {
              id: 'c',
              slug: 'beer',
              name: 'Beer',
              parentCategorySlug: null,
              displayOrder: 1,
            },
            abvPercentage: null,
            verificationStatus: 'unverified',
          },
          volumeMl: 330,
        }),
      ).rejects.toThrow(/valid ABV percentage is required/i);

      const { entry } = await service.addEntry('user-a', {
        sessionId: session.id,
        beverageId: null,
        beverageNameSnapshot: 'Draft Pale Ale',
        abvPercentageSnapshot: 5,
        verificationStatusSnapshot: 'unverified',
        volumeMl: 330,
        consumedAt: '2026-12-11T12:00:00Z',
      });

      const { entry: updated } = await service.updateEntry('user-a', entry.id, {
        volumeMl: 500,
        abvPercentageSnapshot: 5,
        consumedAt: '2026-12-11T12:15:00Z',
        notes: 'Pint size',
      });
      expect(updated.volumeMl).toBe(500);
      expect(updated.ethanolGramsExact).toBe('19.725');
      expect(updated.clientRevision).toBe(2);

      await service.deleteEntry('user-a', entry.id);
      const afterDelete = await service.getSessionDetail('user-a', session.id);
      expect(afterDelete?.entries).toHaveLength(0);
      expect(afterDelete?.totals.totalEthanolGrams).toBe(0);
    });
  });

  describe('Offline Drafts, Retry Sync & Idempotency', () => {
    it('preserves local drafts on network failure, retries safely, and avoids duplicates via idempotency', async () => {
      const storage = createConsumptionStorage(createInMemoryConsumptionDriver());
      const offlineService = createConsumptionService({ storage });

      const { session } = await offlineService.startSession('user-sync', {
        title: 'Offline Draft',
      });
      const { entry } = await offlineService.addEntry('user-sync', {
        sessionId: session.id,
        beverageId: null,
        beverageNameSnapshot: 'Craft Cider',
        abvPercentageSnapshot: 4.5,
        verificationStatusSnapshot: 'unverified',
        volumeMl: 330,
        consumedAt: '2026-12-11T13:00:00Z',
      });

      // Simulate transient network failure on first sync attempt
      const failingRemote: RemoteConsumptionRepository = {
        isConfigured: () => true,
        upsertSession: jest.fn(async () => undefined),
        deleteSession: jest.fn(async () => undefined),
        upsertEntry: jest.fn(async () => {
          throw new ConsumptionRemoteError('remote_error', 'Network request failed');
        }),
        deleteEntry: jest.fn(async () => undefined),
      };

      const failRes = await syncPendingConsumptionQueue('user-sync', {
        storage,
        remote: failingRemote,
      });
      expect(failRes.ok).toBe(false);
      expect(failRes.reason).toBe('partial_failure');
      expect(failRes.pendingCount).toBe(1);

      const failedEntry = await storage.getEntry('user-sync', entry.id);
      expect(failedEntry?.syncStatus).toBe('sync_failed');
      expect(failedEntry?.lastSyncError).toContain('Network request failed');

      // Retry succeeds with stable clientIdempotencyKey (no duplicate inserts)
      const upsertedKeys: string[] = [];
      const succeedingRemote: RemoteConsumptionRepository = {
        isConfigured: () => true,
        upsertSession: jest.fn(async () => undefined),
        deleteSession: jest.fn(async () => undefined),
        upsertEntry: jest.fn(async (e) => {
          upsertedKeys.push(e.clientIdempotencyKey);
        }),
        deleteEntry: jest.fn(async () => undefined),
      };

      const retryRes = await syncPendingConsumptionQueue('user-sync', {
        storage,
        remote: succeedingRemote,
      });
      expect(retryRes.ok).toBe(true);
      expect(retryRes.syncedCount).toBe(1);
      expect(retryRes.pendingCount).toBe(0);
      expect(upsertedKeys).toEqual([entry.clientIdempotencyKey]);

      const syncedEntry = await storage.getEntry('user-sync', entry.id);
      expect(syncedEntry?.syncStatus).toBe('synced');

      // Ensure calculateSessionTotals remains accurate
      const sessionDetail = await storage.getSessionWithTotals('user-sync', session.id);
      expect(calculateSessionTotals(sessionDetail?.entries ?? []).hasUnsyncedEntries).toBe(false);
    });
  });

  describe('Phase 4 Screen Integration', () => {
    it('renders StartSession, AddBeverage, SessionOverview, SessionHistory, and EntryDetail flows', async () => {
      useAppSessionStore.setState({
        initialized: true,
        authStatus: 'authenticated',
        emailVerified: true,
        user: { id: 'ui-user-1', email: 'ui@miko.app' } as never,
        onboardingLoaded: true,
        onboarding: createDefaultOnboardingProgress('ui-user-1'),
      });

      await render(
        <ScreenWrapper>
          <StartSessionScreen />
        </ScreenWrapper>,
      );

      await fireEvent.changeText(screen.getByTestId('start-session-title-input'), 'Test Evening');
      await fireEvent.press(screen.getByTestId('start-session-submit-button'));

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalled();
      });

      const createdRoute = mockReplace.mock.calls[0]?.[0] as string;
      const createdSessionId = createdRoute.split('/').pop()!;
      expect(createdSessionId).toBeTruthy();

      // Open AddBeverage screen for that session and select a catalogue fixture
      mockRouteParams = { id: createdSessionId };
      const addScreen = await render(
        <ScreenWrapper>
          <AddBeverageToSessionScreen />
        </ScreenWrapper>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('select-beverage-fix-beer-lager')).toBeTruthy();
      });

      await fireEvent.press(screen.getByTestId('select-beverage-fix-beer-lager'));
      expect(screen.getByText('13.0 g')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('save-entry-button'));
      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith(`/(protected)/sessions/${createdSessionId}`);
      });
      await addScreen.unmount();

      // SessionOverview shows totals & unsynced indicator
      mockRouteParams = { id: createdSessionId };
      const overviewScreen = await render(
        <ScreenWrapper>
          <SessionOverviewScreen />
        </ScreenWrapper>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('session-total-ethanol')).toBeTruthy();
      });
      expect(screen.getAllByText('13.0 g').length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText('Unsynced local draft')).toBeTruthy();
      await overviewScreen.unmount();

      // SessionHistory displays the session
      const historyScreen = await render(
        <ScreenWrapper>
          <SessionHistoryScreen />
        </ScreenWrapper>,
      );
      await waitFor(() => {
        expect(screen.getByTestId(`history-session-card-${createdSessionId}`)).toBeTruthy();
      });
      await historyScreen.unmount();

      // EntryDetail renders snapshot breakdown
      const historyList = await createConsumptionStorage().listSessionsWithTotals('ui-user-1');
      const entryId = historyList[0]?.entries[0]?.id;
      expect(entryId).toBeTruthy();

      mockRouteParams = { entryId };
      const entryScreen = await render(
        <ScreenWrapper>
          <EntryDetailScreen />
        </ScreenWrapper>,
      );
      await waitFor(() => {
        expect(screen.getByTestId('entry-detail-screen')).toBeTruthy();
      });
      expect(screen.getByText(/13.0185 g ethanol/)).toBeTruthy();
      await entryScreen.unmount();
    });
  });
});
