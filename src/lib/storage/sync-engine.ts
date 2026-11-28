import type {
  OfflineQueueItem,
  StorageQuotaInfo,
  SyncFlushResult,
  TriageRecord,
} from '../../contracts';
import type { LocalStoreAdapter } from './idb-store';

export interface SyncTransport {
  upsertRecord(
    record: TriageRecord,
    idempotencyKey: string
  ): Promise<{ serverSyncedAt: number; duplicateIgnored?: boolean }>;
}

export const httpSyncTransport: SyncTransport = {
  async upsertRecord(record: TriageRecord, idempotencyKey: string) {
    const response = await fetch(`/api/triage-queue/${encodeURIComponent(record.id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({ record, idempotencyKey }),
    });
    if (!response.ok) {
      throw new Error(`Sync failed with HTTP ${response.status}`);
    }
    return (await response.json()) as { serverSyncedAt: number; duplicateIgnored?: boolean };
  },
};

export class SyncEngine {
  private inFlightQueueIds = new Set<string>();
  private store: LocalStoreAdapter;
  private transport: SyncTransport;

  constructor(store: LocalStoreAdapter, transport: SyncTransport = httpSyncTransport) {
    this.store = store;
    this.transport = transport;
  }

  async commitLocalAndEnqueue(record: TriageRecord): Promise<TriageRecord> {
    const now = Date.now();
    const pendingRecord: TriageRecord = {
      ...record,
      syncState: 'pending_sync',
      updatedAt: now,
    };

    // Write-ahead local persistence BEFORE any network attempt
    await this.store.saveTriageRecord(pendingRecord);

    const queueId = `${pendingRecord.id}_v${pendingRecord.version}`;
    const queueItem: OfflineQueueItem = {
      queueId,
      recordId: pendingRecord.id,
      incidentId: pendingRecord.incidentId,
      idempotencyKey: `triage-${pendingRecord.id}-v${pendingRecord.version}`,
      operation: 'upsert',
      payloadVersion: pendingRecord.version,
      status: 'pending',
      attemptCount: 0,
      maxAttempts: 5,
      createdAt: now,
      updatedAt: now,
    };

    await this.store.enqueueSyncItem(queueItem);
    return pendingRecord;
  }

  async flushQueue(canTransmit: boolean): Promise<SyncFlushResult> {
    const now = Date.now();
    if (!canTransmit) {
      return {
        flushedCount: 0,
        failedCount: 0,
        skippedOffline: true,
        duplicateCount: 0,
        completedAt: now,
      };
    }

    const items = await this.store.listQueueItems();
    let flushedCount = 0;
    let failedCount = 0;
    let duplicateCount = 0;

    for (const item of items) {
      if (this.inFlightQueueIds.has(item.queueId)) {
        continue;
      }
      if (item.attemptCount >= item.maxAttempts) {
        continue;
      }

      const record = await this.store.getTriageRecord(item.recordId);
      if (!record) {
        await this.store.removeQueueItem(item.queueId);
        continue;
      }

      this.inFlightQueueIds.add(item.queueId);
      try {
        await this.store.saveTriageRecord({
          ...record,
          syncState: 'syncing',
          updatedAt: Date.now(),
        });
        await this.store.enqueueSyncItem({
          ...item,
          status: 'syncing',
          attemptCount: item.attemptCount + 1,
          lastAttemptAt: Date.now(),
          updatedAt: Date.now(),
        });

        const res = await this.transport.upsertRecord(record, item.idempotencyKey);
        if (res.duplicateIgnored) {
          duplicateCount += 1;
        }

        await this.store.saveTriageRecord({
          ...record,
          syncState: 'synced',
          serverSyncedAt: res.serverSyncedAt,
          lastSyncError: undefined,
          updatedAt: Date.now(),
        });
        await this.store.removeQueueItem(item.queueId);
        flushedCount += 1;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Network error during sync';
        await this.store.saveTriageRecord({
          ...record,
          syncState: 'sync_error',
          lastSyncError: message,
          updatedAt: Date.now(),
        });
        await this.store.enqueueSyncItem({
          ...item,
          status: 'failed',
          attemptCount: item.attemptCount + 1,
          lastAttemptAt: Date.now(),
          lastError: message,
          updatedAt: Date.now(),
        });
        failedCount += 1;
      } finally {
        this.inFlightQueueIds.delete(item.queueId);
      }
    }

    return {
      flushedCount,
      failedCount,
      skippedOffline: false,
      duplicateCount,
      completedAt: Date.now(),
    };
  }
}

export async function getBrowserStorageQuota(): Promise<StorageQuotaInfo> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.estimate === 'function'
  ) {
    try {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: est.usage ?? 0,
        quotaBytes: est.quota ?? 0,
        supported: true,
      };
    } catch {
      return { usageBytes: 0, quotaBytes: 0, supported: false };
    }
  }
  return { usageBytes: 0, quotaBytes: 0, supported: false };
}
