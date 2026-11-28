import test from 'node:test';
import assert from 'node:assert/strict';
import type { TriageRecord } from '../../contracts';
import { createEmptyObservations, evaluateStartAdult, createInitialHumanReview } from '../triage/start-protocol';
import {
  buildFirestoreTriageCreatePayload,
  buildFirestoreTriageUpdatePayload,
  sanitizeFirestoreId,
} from './firestore-payload';

test('sanitizeFirestoreId enforces safe character set and max length', () => {
  assert.equal(sanitizeFirestoreId('rec-123_abc'), 'rec-123_abc');
  assert.equal(sanitizeFirestoreId('bad/id?with$chars'), 'bad-id-with-chars');
  assert.equal(sanitizeFirestoreId('x'.repeat(200), 64).length, 64);
});

test('buildFirestoreTriageCreatePayload enforces firebase-blueprint.json volumetric constraints', () => {
  const obs = createEmptyObservations('x'.repeat(5000), 'text', 'on_device');
  obs.ambulatory = { value: false, confidence: 'explicit' };
  obs.breathing = { value: true, confidence: 'explicit' };
  obs.respiratoryRatePerMin = { value: 34, confidence: 'explicit' };
  obs.reportedSymptoms = Array.from({ length: 30 }, (_, i) => `symptom-${i}-` + 'z'.repeat(200));

  const triage = evaluateStartAdult(obs);
  const record: TriageRecord = {
    id: 'rec-test-001',
    incidentId: 'MCI-2026-ALPHA',
    isSyntheticDemo: true,
    patientLabel: 'P'.repeat(100),
    intakeText: 'x'.repeat(5000),
    intakeChannel: 'text',
    observations: obs,
    deterministicTriage: triage,
    humanReview: createInitialHumanReview(triage),
    inferenceAuditId: 'audit-001',
    syncState: 'pending_sync',
    version: 1,
    createdAt: 1700000000000,
    updatedAt: 1700000000500,
  };

  const sentinel = { __serverTimestamp: true };
  const payload = buildFirestoreTriageCreatePayload(
    record,
    'uid-responder-1',
    'idem-key-001',
    sentinel
  );

  assert.equal(payload.id, 'rec-test-001');
  assert.equal(payload.createdByUid, 'uid-responder-1');
  assert.equal(payload.isSyntheticDemo, true);
  assert.equal(payload.protocolVersion, 'START_ADULT_V1');
  assert.equal(payload.patientLabel.length, 64);
  assert.equal(payload.intakeText.length, 4000);
  assert.equal(payload.reportedSymptoms.length, 20);
  assert.equal(payload.reportedSymptoms[0].length, 160);
  assert.ok(payload.missingObservations.length <= 10);
  assert.equal(payload.firestoreCreatedAt, sentinel);
  assert.equal(payload.firestoreUpdatedAt, sentinel);
});

test('buildFirestoreTriageUpdatePayload restricts output strictly to mutable review/sync fields', () => {
  const obs = createEmptyObservations('Walking wounded', 'text', 'cloud');
  obs.ambulatory = { value: true, confidence: 'explicit' };
  const triage = evaluateStartAdult(obs);
  const record: TriageRecord = {
    id: 'rec-test-002',
    incidentId: 'MCI-2026-ALPHA',
    isSyntheticDemo: true,
    patientLabel: 'PT-ALPHA-02',
    intakeText: 'Walking wounded',
    intakeChannel: 'text',
    observations: obs,
    deterministicTriage: triage,
    humanReview: {
      status: 'overridden',
      effectiveUrgency: 'DELAYED',
      overriddenUrgency: 'DELAYED',
      overrideReason: 'Secondary bleed discovered',
      reviewerLabel: 'MD-01',
      reviewedAt: 1700000002000,
    },
    inferenceAuditId: 'audit-002',
    syncState: 'pending_sync',
    version: 2,
    createdAt: 1700000000000,
    updatedAt: 1700000002000,
  };

  const sentinel = { __serverTimestamp: true };
  const update = buildFirestoreTriageUpdatePayload(record, 'idem-key-002', sentinel);
  const keys = Object.keys(update).sort();

  assert.deepEqual(keys, [
    'cloudDispatcherNotes',
    'effectiveUrgency',
    'firestoreUpdatedAt',
    'idempotencyKey',
    'overrideReason',
    'reviewStatus',
    'reviewerLabel',
    'updatedAtMs',
    'version',
  ]);
  assert.equal(update.version, 2);
  assert.equal(update.effectiveUrgency, 'DELAYED');
  assert.equal(update.reviewStatus, 'overridden');
});
