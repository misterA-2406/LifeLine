export type TriageUrgency = 'IMMEDIATE' | 'DELAYED' | 'MINOR' | 'EXPECTANT';
export type TriageColorTag = 'RED' | 'YELLOW' | 'GREEN' | 'BLACK';

export interface TriageUrgencyMeta {
  urgency: TriageUrgency;
  colorTag: TriageColorTag;
  label: string;
  shortLabel: string;
  priorityOrder: number;
  clinicalDefinition: string;
}

export const TRIAGE_URGENCY_META: Record<TriageUrgency, TriageUrgencyMeta> = {
  IMMEDIATE: {
    urgency: 'IMMEDIATE',
    colorTag: 'RED',
    label: 'Immediate (Red)',
    shortLabel: 'Immediate',
    priorityOrder: 1,
    clinicalDefinition: 'Priority 1 — Life-threatening airway, breathing, or perfusion compromise.',
  },
  DELAYED: {
    urgency: 'DELAYED',
    colorTag: 'YELLOW',
    label: 'Delayed (Yellow)',
    shortLabel: 'Delayed',
    priorityOrder: 2,
    clinicalDefinition: 'Priority 2 — Serious injury; stable vitals and obeys commands.',
  },
  MINOR: {
    urgency: 'MINOR',
    colorTag: 'GREEN',
    label: 'Minor (Green)',
    shortLabel: 'Minor',
    priorityOrder: 3,
    clinicalDefinition: 'Priority 3 — Ambulatory (walking wounded); defer to secondary staging.',
  },
  EXPECTANT: {
    urgency: 'EXPECTANT',
    colorTag: 'BLACK',
    label: 'Expectant (Black)',
    shortLabel: 'Expectant',
    priorityOrder: 4,
    clinicalDefinition: 'Priority 4 — Apneic after airway repositioning; comfort/palliative protocol.',
  },
};

export interface ObservationField<T> {
  value: T | null;
  confidence: 'explicit' | 'inferred' | 'unknown';
  evidenceSnippet?: string;
}

export interface PatientProfile {
  ageEstimate?: number | null;
  sex?: 'male' | 'female' | 'unknown';
  chiefComplaint?: string;
}

export interface StructuredObservations {
  schemaVersion: '1.0';
  rawInputText: string;
  inputChannel: 'text' | 'voice' | 'preset';
  patientProfile: PatientProfile;
  ambulatory: ObservationField<boolean>;
  breathing: ObservationField<boolean>;
  breathingAfterAirwayReposition: ObservationField<boolean>;
  respiratoryRatePerMin: ObservationField<number>;
  radialPulsePresent: ObservationField<boolean>;
  capillaryRefillSec: ObservationField<number>;
  followsSimpleCommands: ObservationField<boolean>;
  majorBleedingSuspected: ObservationField<boolean>;
  reportedSymptoms: string[];
  mechanismOfInjury: string | null;
  extractionWarnings: string[];
  extractedByMode: 'cloud' | 'on_device' | 'unavailable';
  extractedAt: number;
}

export type StartRuleStepId =
  | 'START_1_AMBULATORY'
  | 'START_2_BREATHING_CHECK'
  | 'START_2B_AIRWAY_REPOSITION'
  | 'START_3_RESPIRATORY_RATE'
  | 'START_4_PERFUSION'
  | 'START_5_MENTAL_STATUS'
  | 'START_INCOMPLETE_CONSERVATIVE';

export interface StartStepLog {
  stepId: StartRuleStepId;
  question: string;
  observedAnswer: string;
  passed: boolean;
  outcome?: TriageUrgency;
}

export interface DeterministicTriageResult {
  protocolVersion: 'START_ADULT_V1';
  urgency: TriageUrgency;
  colorTag: TriageColorTag;
  triggeredRulePath: StartStepLog[];
  rationaleCode: StartRuleStepId;
  rationaleSummary: string;
  missingObservations: string[];
  ambiguousObservations: string[];
  requiresHumanReview: boolean;
  safetyNotices: string[];
  computedAt: number;
}

export interface CloudSummaryAnnotation {
  isSynthesizedSummaryOnly: true;
  structuredSymptomSummary: string;
  missingStartFieldsChecklist: string[];
  dispatcherHandoffNotes: string;
  hospitalReadinessChecklist: string[];
  secondaryRiskFlagsToVerify: string[];
  disclaimer: string;
  generatedAt: number;
  modelUsed: string;
}

export interface HumanReviewState {
  status: 'unreviewed' | 'confirmed' | 'overridden';
  effectiveUrgency: TriageUrgency;
  overriddenUrgency?: TriageUrgency;
  overrideReason?: string;
  reviewerLabel?: string;
  reviewedAt?: number;
}

export type SyncState =
  | 'local_only'
  | 'pending_sync'
  | 'syncing'
  | 'synced'
  | 'sync_error'
  | 'conflict';

export interface TriageRecord {
  id: string;
  incidentId: string;
  isSyntheticDemo: true;
  presetScenarioId?: string;
  patientLabel: string;
  intakeText: string;
  intakeChannel: 'text' | 'voice' | 'preset';
  observations: StructuredObservations;
  deterministicTriage: DeterministicTriageResult;
  cloudSummary?: CloudSummaryAnnotation;
  humanReview: HumanReviewState;
  inferenceAuditId: string;
  syncState: SyncState;
  version: number;
  createdAt: number;
  updatedAt: number;
  serverSyncedAt?: number;
  lastSyncError?: string;
}

export interface IncidentSession {
  id: string;
  name: string;
  sector: string;
  createdAt: number;
  isActive: boolean;
}

export interface PresetScenario {
  id: string;
  title: string;
  incidentType: string;
  expectedTag: TriageUrgency;
  patientLabel: string;
  summary: string;
  narrative: string;
}
