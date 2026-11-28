import type { CloudSummaryAnnotation, StructuredObservations } from './triage';

export type InferenceMode = 'cloud' | 'on_device' | 'unavailable';

export type LocalAvailabilityStatus =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable'
  | 'unsupported';

export type InferenceModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-3.1-flash-lite'
  | 'gemini-nano'
  | 'clinical-regex-fallback';

export type InferenceSdkProvider =
  | 'firebase_ai_logic'
  | 'chrome_prompt_api'
  | 'server_genai'
  | 'deterministic_local';

export interface InferenceAuditEntry {
  requestId: string;
  recordId: string;
  requestKind: 'observation_extraction' | 'cloud_logistics_summary';
  requestedPolicy: 'hybrid_auto' | 'force_local' | 'offline_airgap';
  actualMode: InferenceMode;
  sdkProvider?: InferenceSdkProvider;
  inferenceSource?: 'on_device' | 'in_cloud' | 'local_parser';
  routingReason: string;
  modelOrCapability: InferenceModelId;
  startedAt: number;
  completedAt: number;
  latencyMs: number;
  success: boolean;
  fallbackReason?: string;
  errorMessage?: string;
}

export interface HybridInferenceResult {
  observations: StructuredObservations;
  cloudSummary?: CloudSummaryAnnotation;
  audit: InferenceAuditEntry;
  cloudAudit?: InferenceAuditEntry;
}

export interface LocalModelCapability {
  status: LocalAvailabilityStatus;
  supportedInBrowser: boolean;
  checkedAt: number;
  detail: string;
  downloadProgress?: number;
}

export interface FirebaseRuntimeStatus {
  projectId: string;
  firestoreDatabaseId: string;
  aiLogicInitialized: boolean;
  appCheckStatus: 'recaptcha_active' | 'debug_token_active' | 'pending_site_key';
  remoteConfigForceLocal: boolean;
  remoteConfigSource: 'remote' | 'default' | 'error';
  authReady: boolean;
  userUid: string | null;
  userEmail: string | null;
  userDisplayName: string | null;
  firestoreConnected: boolean;
  lastError?: string;
}
