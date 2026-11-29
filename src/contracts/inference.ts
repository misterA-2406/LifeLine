import type { CloudSummaryAnnotation, StructuredObservations } from './triage';

export type InferenceMode = 'cloud' | 'on_device' | 'unavailable';

export type LocalAvailabilityStatus =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable'
  | 'unsupported'
  | 'error'
  | 'unknown';

export type AppCheckRuntimeStatus =
  | 'recaptcha_active'
  | 'debug_token_active'
  | 'pending_site_key'
  | 'initialization_error';

export type InferenceModelId =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.8-flash'
  | 'gemini-3.1-flash-lite'
  | 'gemini-2.5-flash'
  | 'gemini-2.5-flash-lite'
  | 'gemini-4-hydrogen'
  | 'gemini-nano'
  | 'clinical-regex-fallback'
  | (string & {});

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
  fallbackChain?: string[];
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
  appCheckStatus: AppCheckRuntimeStatus;
  remoteConfigForceLocal: boolean;
  remoteConfigSource: 'remote' | 'default' | 'error';
  authReady: boolean;
  userUid: string | null;
  userEmail: string | null;
  userDisplayName: string | null;
  firestoreConnected: boolean;
  lastError?: string;
}
