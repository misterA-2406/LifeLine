export interface OfflineQueueItem {
  queueId: string;
  recordId: string;
  incidentId: string;
  idempotencyKey: string;
  operation: 'upsert';
  payloadVersion: number;
  status: 'pending' | 'syncing' | 'failed';
  attemptCount: number;
  maxAttempts: number;
  lastAttemptAt?: number;
  lastError?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SyncFlushResult {
  flushedCount: number;
  failedCount: number;
  skippedOffline: boolean;
  duplicateCount: number;
  completedAt: number;
}

export interface StorageQuotaInfo {
  usageBytes: number;
  quotaBytes: number;
  supported: boolean;
}
