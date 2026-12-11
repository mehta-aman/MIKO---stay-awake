import type { SupabaseClient } from '@supabase/supabase-js';

import type { ConsumptionEntry, ConsumptionSession } from '@/domain/models/consumption';
import { getSupabaseClient } from '@/services/supabase';

export class ConsumptionRemoteError extends Error {
  readonly code: 'not_configured' | 'conflict' | 'remote_error';

  constructor(code: 'not_configured' | 'conflict' | 'remote_error', message: string) {
    super(message);
    this.name = 'ConsumptionRemoteError';
    this.code = code;
  }
}

export interface RemoteConsumptionRepository {
  isConfigured(): boolean;
  upsertSession(session: ConsumptionSession): Promise<void>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  upsertEntry(entry: ConsumptionEntry): Promise<void>;
  deleteEntry(userId: string, entryId: string): Promise<void>;
}

/**
 * Remote Supabase PostgreSQL repository for consumption_sessions and consumption_entries.
 * Never fabricates successful cloud writes when Supabase credentials are unavailable.
 */
export function createSupabaseConsumptionRepository(
  clientOverride?: SupabaseClient | null,
): RemoteConsumptionRepository {
  function getClient(): SupabaseClient {
    const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
    if (!client) {
      throw new ConsumptionRemoteError(
        'not_configured',
        'Supabase is not configured. Changes are saved locally as unsynced drafts.',
      );
    }
    return client;
  }

  return {
    isConfigured(): boolean {
      const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
      return Boolean(client);
    },

    async upsertSession(session: ConsumptionSession): Promise<void> {
      const client = getClient();
      const { error } = await client.from('consumption_sessions').upsert(
        {
          id: session.id,
          user_id: session.userId,
          title: session.title,
          started_at: session.startedAt,
          ended_at: session.endedAt,
          status: session.status,
          client_revision: session.clientRevision,
        },
        { onConflict: 'id' },
      );

      if (error) {
        throw new ConsumptionRemoteError(
          error.code === '409' ? 'conflict' : 'remote_error',
          error.message,
        );
      }
    },

    async deleteSession(userId: string, sessionId: string): Promise<void> {
      const client = getClient();
      const { error } = await client
        .from('consumption_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', userId);

      if (error) {
        throw new ConsumptionRemoteError('remote_error', error.message);
      }
    },

    async upsertEntry(entry: ConsumptionEntry): Promise<void> {
      const client = getClient();
      const { error } = await client.from('consumption_entries').upsert(
        {
          id: entry.id,
          session_id: entry.sessionId,
          user_id: entry.userId,
          beverage_id: entry.beverageId,
          beverage_name_snapshot: entry.beverageNameSnapshot,
          brand_name_snapshot: entry.brandNameSnapshot,
          category_name_snapshot: entry.categoryNameSnapshot,
          abv_percentage_snapshot: entry.abvPercentageSnapshot,
          source_name_snapshot: entry.sourceNameSnapshot,
          verification_status_snapshot: entry.verificationStatusSnapshot,
          volume_ml: entry.volumeMl,
          ethanol_grams: entry.ethanolGrams,
          alcohol_calories: entry.alcoholCalories,
          calculation_version: entry.calculationVersion,
          consumed_at: entry.consumedAt,
          notes: entry.notes,
          client_idempotency_key: entry.clientIdempotencyKey,
          client_revision: entry.clientRevision,
        },
        { onConflict: 'user_id,client_idempotency_key' },
      );

      if (error) {
        throw new ConsumptionRemoteError(
          error.code === '409' ? 'conflict' : 'remote_error',
          error.message,
        );
      }
    },

    async deleteEntry(userId: string, entryId: string): Promise<void> {
      const client = getClient();
      const { error } = await client
        .from('consumption_entries')
        .delete()
        .eq('id', entryId)
        .eq('user_id', userId);

      if (error) {
        throw new ConsumptionRemoteError('remote_error', error.message);
      }
    },
  };
}
