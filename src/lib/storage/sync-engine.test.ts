import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryLocalStore } from './idb-store';
import { SyncEngine } from './sync-engine';
import { createEmptyObservations, createInitialHumanReview, evaluateStartAdult } from '../triage/start-protocol';
import type { TriageRecord } from '../../contracts';

function makeRecord(id: string): TriageRecord {
  const obs = createEmptyObservations('Ambulatory minor cuts');
  obs.ambulatory = { value: true, confidence: 'explicit' };
  const det = evaluateStartAdult(obs);
  const now = Date.now();
  return {
    id,
    incidentId: 'MCI-TEST',
    isSyntheticDemo: true,
    patientLabel: 'PT-TEST-01',
    intakeText: 'Ambulatory minor cuts',
    intakeChannel: 'text',
    observations: obs,
    deterministicTriage: det,
    humanReview: createInitialHumanReview(det),
    inferenceAuditId: 'audit-1',
    syncState: 'local_only',
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
}

test('Write-ahead commit saves record locally and preserves queue when offline', async () => {
  const store = new MemoryLocalStore();
  let transportCalls = 0;
  const engine = new SyncEngine(store, {
    async upsertRecord() {
      transportCalls += 1;
      return { serverSyncedAt: Date.now() };
    },
  });

  const rec = makeRecord('rec-101');
  const saved = await engine.commitLocalAndEnqueue(rec);
  assert.equal(saved.syncState, 'pending_sync');

  const stored = await store.getTriageRecord('rec-101');
  assert.ok(stored);
  assert.equal(stored.syncState, 'pending_sync');

  const offlineFlush = await engine.flushQueue(false);
  assert.equal(offlineFlush.skippedOffline, true);
  assert.equal(offlineFlush.flushedCount, 0);
  assert.equal(transportCalls, 0);
  assert.equal((await store.listQueueItems()).length, 1);
});

test('Online flush transmits with idempotencyKey and clears queue without duplication', async () => {
  const store = new MemoryLocalStore();
  const seenKeys: string[] = [];
  const engine = new SyncEngine(store, {
    async upsertRecord(_rec, key) {
      seenKeys.push(key);
      return { serverSyncedAt: Date.now(), duplicateIgnored: false };
    },
  });

  await engine.commitLocalAndEnqueue(makeRecord('rec-202'));
  const res1 = await engine.flushQueue(true);
  assert.equal(res1.flushedCount, 1);
  assert.equal(res1.skippedOffline, false);
  assert.deepEqual(seenKeys, ['triage-rec-202-v1']);

  const syncedRec = await store.getTriageRecord('rec-202');
  assert.equal(syncedRec?.syncState, 'synced');
  assert.equal((await store.listQueueItems()).length, 0);

  // Second flush is a no-op
  const res2 = await engine.flushQueue(true);
  assert.equal(res2.flushedCount, 0);
  assert.equal(seenKeys.length, 1);
});

test('Failed sync marks record sync_error and retains queue item for retry', async () => {
  const store = new MemoryLocalStore();
  let shouldFail = true;
  const engine = new SyncEngine(store, {
    async upsertRecord() {
      if (shouldFail) throw new Error('503 Gateway Unavailable');
      return { serverSyncedAt: Date.now() };
    },
  });

  await engine.commitLocalAndEnqueue(makeRecord('rec-303'));
  const failRes = await engine.flushQueue(true);
  assert.equal(failRes.failedCount, 1);
  assert.equal((await store.getTriageRecord('rec-303'))?.syncState, 'sync_error');
  assert.equal((await store.listQueueItems()).length, 1);

  shouldFail = false;
  const retryRes = await engine.flushQueue(true);
  assert.equal(retryRes.flushedCount, 1);
  assert.equal((await store.getTriageRecord('rec-303'))?.syncState, 'synced');
  assert.equal((await store.listQueueItems()).length, 0);
});
