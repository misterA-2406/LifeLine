import type { TriageRecord } from '../../contracts';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function sanitizeFirestoreId(raw: string, maxLen = 128): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, maxLen);
  if (cleaned.length > 0 && SAFE_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return 'record-unknown';
}

export interface FirestoreTriageCreatePayload {
  id: string;
  createdByUid: string;
  incidentId: string;
  isSyntheticDemo: true;
  patientLabel: string;
  intakeText: string;
  intakeChannel: 'text' | 'voice' | 'preset';
  urgency: TriageRecord['deterministicTriage']['urgency'];
  effectiveUrgency: TriageRecord['humanReview']['effectiveUrgency'];
  colorTag: TriageRecord['deterministicTriage']['colorTag'];
  protocolVersion: 'START_ADULT_V1';
  rationaleCode: string;
  rationaleSummary: string;
  requiresHumanReview: boolean;
  reviewStatus: TriageRecord['humanReview']['status'];
  overrideReason: string;
  reviewerLabel: string;
  inferenceMode: TriageRecord['observations']['extractedByMode'];
  modelUsed: string;
  inferenceLatencyMs: number;
  inferenceAuditId: string;
  idempotencyKey: string;
  version: number;
  reportedSymptoms: string[];
  missingObservations: string[];
  cloudDispatcherNotes: string;
  createdAtMs: number;
  updatedAtMs: number;
  firestoreCreatedAt: unknown;
  firestoreUpdatedAt: unknown;
}

export interface FirestoreTriageUpdatePayload {
  effectiveUrgency: TriageRecord['humanReview']['effectiveUrgency'];
  reviewStatus: TriageRecord['humanReview']['status'];
  overrideReason: string;
  reviewerLabel: string;
  version: number;
  updatedAtMs: number;
  firestoreUpdatedAt: unknown;
  idempotencyKey: string;
  cloudDispatcherNotes: string;
}

export function buildFirestoreTriageCreatePayload(
  record: TriageRecord,
  uid: string,
  idempotencyKey: string,
  serverTimestampSentinel: unknown
): FirestoreTriageCreatePayload {
  const safeId = sanitizeFirestoreId(record.id, 128);
  const safeUid = sanitizeFirestoreId(uid, 128);
  const safeIncidentId = sanitizeFirestoreId(record.incidentId, 64);
  const safeAuditId = sanitizeFirestoreId(record.inferenceAuditId, 128);
  const safeCreatedAtMs = Math.max(1, Math.round(record.createdAt));
  const safeUpdatedAtMs = Math.max(safeCreatedAtMs, Math.round(record.updatedAt));

  return {
    id: safeId,
    createdByUid: safeUid,
    incidentId: safeIncidentId,
    isSyntheticDemo: true,
    patientLabel: (record.patientLabel || 'PT-UNKNOWN').trim().slice(0, 64),
    intakeText: (record.intakeText || 'Field observation').trim().slice(0, 4000).padEnd(3, '.'),
    intakeChannel: record.intakeChannel,
    urgency: record.deterministicTriage.urgency,
    effectiveUrgency: record.humanReview.effectiveUrgency,
    colorTag: record.deterministicTriage.colorTag,
    protocolVersion: 'START_ADULT_V1',
    rationaleCode: record.deterministicTriage.rationaleCode.slice(0, 64),
    rationaleSummary: (record.deterministicTriage.rationaleSummary || 'START_ADULT_V1 evaluated')
      .trim()
      .slice(0, 500),
    requiresHumanReview: Boolean(record.deterministicTriage.requiresHumanReview),
    reviewStatus: record.humanReview.status,
    overrideReason: (record.humanReview.overrideReason ?? '').slice(0, 500),
    reviewerLabel: (record.humanReview.reviewerLabel ?? '').slice(0, 80),
    inferenceMode: record.observations.extractedByMode,
    modelUsed: (record.cloudSummary?.modelUsed ?? (record.observations.extractedByMode === 'on_device' ? 'gemini-nano' : 'clinical-regex-fallback')).slice(0, 64),
    inferenceLatencyMs: Math.min(600000, Math.max(0, Math.round(record.observations.extractedAt - record.createdAt) || 1)),
    inferenceAuditId: safeAuditId,
    idempotencyKey: idempotencyKey.slice(0, 160),
    version: Math.min(1000, Math.max(1, Math.round(record.version))),
    reportedSymptoms: record.observations.reportedSymptoms
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 20)
      .map((item) => item.trim().slice(0, 160)),
    missingObservations: record.deterministicTriage.missingObservations
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 10)
      .map((item) => item.trim().slice(0, 160)),
    cloudDispatcherNotes: (record.cloudSummary?.dispatcherHandoffNotes ?? '').slice(0, 2000),
    createdAtMs: safeCreatedAtMs,
    updatedAtMs: safeUpdatedAtMs,
    firestoreCreatedAt: serverTimestampSentinel,
    firestoreUpdatedAt: serverTimestampSentinel,
  };
}

export function buildFirestoreTriageUpdatePayload(
  record: TriageRecord,
  idempotencyKey: string,
  serverTimestampSentinel: unknown
): FirestoreTriageUpdatePayload {
  return {
    effectiveUrgency: record.humanReview.effectiveUrgency,
    reviewStatus: record.humanReview.status,
    overrideReason: (record.humanReview.overrideReason ?? '').slice(0, 500),
    reviewerLabel: (record.humanReview.reviewerLabel ?? '').slice(0, 80),
    version: Math.min(1000, Math.max(1, Math.round(record.version))),
    updatedAtMs: Math.max(record.createdAt, Math.round(record.updatedAt)),
    firestoreUpdatedAt: serverTimestampSentinel,
    idempotencyKey: idempotencyKey.slice(0, 160),
    cloudDispatcherNotes: (record.cloudSummary?.dispatcherHandoffNotes ?? '').slice(0, 2000),
  };
}
