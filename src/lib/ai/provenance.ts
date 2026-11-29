import type { InferenceAuditEntry } from '../../contracts';
import { DEFAULT_CLOUD_MODEL } from './model-config';

export type ProvenanceVariant =
  | 'firebase_nano'
  | 'firebase_cloud'
  | 'server_fallback'
  | 'chrome_direct'
  | 'deterministic';

export interface InferenceProvenance {
  badge: string;
  variant: ProvenanceVariant;
  isFirebaseAiLogic: boolean;
  isOnDevice: boolean;
  isServerFallback: boolean;
  isDeterministic: boolean;
  sdkProvider: string;
  inferenceSource: string;
  model: string;
  fallbackReason?: string;
  fallbackChain?: string[];
  description: string;
}

/**
 * Maps an inference audit entry to an exact, truthful runtime provenance badge.
 * Never guesses on-device or Firebase AI Logic when runtime evidence is missing.
 */
export function getInferenceProvenance(
  audit?: Partial<InferenceAuditEntry> | null
): InferenceProvenance {
  if (!audit) {
    return {
      badge: 'Local deterministic parser',
      variant: 'deterministic',
      isFirebaseAiLogic: false,
      isOnDevice: false,
      isServerFallback: false,
      isDeterministic: true,
      sdkProvider: 'deterministic_local',
      inferenceSource: 'local_parser',
      model: 'clinical-regex-fallback',
      description: 'Zero AI runtime audit present; processed via local deterministic clinical parser.',
    };
  }

  const {
    sdkProvider,
    inferenceSource,
    modelOrCapability,
    actualMode,
    fallbackReason,
    fallbackChain,
  } = audit;

  // Case 1: Firebase AI Logic
  if (sdkProvider === 'firebase_ai_logic') {
    // Strictly verify that the response confirmed on_device
    if (inferenceSource === 'on_device' && actualMode === 'on_device') {
      return {
        badge: 'Firebase AI Logic · On-device Gemini Nano',
        variant: 'firebase_nano',
        isFirebaseAiLogic: true,
        isOnDevice: true,
        isServerFallback: false,
        isDeterministic: false,
        sdkProvider: 'firebase_ai_logic',
        inferenceSource: 'on_device',
        model: modelOrCapability || 'gemini-nano',
        fallbackReason,
        fallbackChain,
        description: 'Confirmed on-device Gemini Nano execution via Firebase AI Logic SDK.',
      };
    }

    // Cloud execution via Firebase AI Logic
    const cloudModel =
      modelOrCapability && modelOrCapability !== 'clinical-regex-fallback'
        ? modelOrCapability
        : DEFAULT_CLOUD_MODEL;
    return {
      badge: `Firebase AI Logic · Cloud (${cloudModel})`,
      variant: 'firebase_cloud',
      isFirebaseAiLogic: true,
      isOnDevice: false,
      isServerFallback: false,
      isDeterministic: false,
      sdkProvider: 'firebase_ai_logic',
      inferenceSource: inferenceSource || 'in_cloud',
      model: cloudModel,
      fallbackReason,
      fallbackChain,
      description: `Cloud Gemini execution via Firebase AI Logic SDK using model ${cloudModel}.`,
    };
  }

  // Case 2: Server-side fallback (NOT Firebase AI Logic!)
  if (sdkProvider === 'server_genai') {
    const srvModel = modelOrCapability || 'server-proxy';
    return {
      badge: 'Server fallback · Not Firebase AI Logic',
      variant: 'server_fallback',
      isFirebaseAiLogic: false,
      isOnDevice: false,
      isServerFallback: true,
      isDeterministic: false,
      sdkProvider: 'server_genai',
      inferenceSource: inferenceSource || 'in_cloud',
      model: srvModel,
      fallbackReason: fallbackReason || 'Firebase AI Logic unavailable; routed to backend server proxy',
      fallbackChain,
      description: 'Executed via backend /api/ai/triage server proxy (Google GenAI SDK), not Firebase AI Logic.',
    };
  }

  // Case 3: Direct Chrome Prompt API (without Firebase AI Logic wrapper)
  if (sdkProvider === 'chrome_prompt_api') {
    return {
      badge: 'Chrome Prompt API · Direct',
      variant: 'chrome_direct',
      isFirebaseAiLogic: false,
      isOnDevice: true,
      isServerFallback: false,
      isDeterministic: false,
      sdkProvider: 'chrome_prompt_api',
      inferenceSource: 'on_device',
      model: modelOrCapability || 'gemini-nano',
      fallbackReason,
      fallbackChain,
      description: 'Direct browser window.LanguageModel execution without Firebase AI Logic.',
    };
  }

  // Case 4: Deterministic Local Parser
  return {
    badge: 'Local deterministic parser',
    variant: 'deterministic',
    isFirebaseAiLogic: false,
    isOnDevice: false,
    isServerFallback: false,
    isDeterministic: true,
    sdkProvider: sdkProvider || 'deterministic_local',
    inferenceSource: inferenceSource || 'local_parser',
    model: modelOrCapability || 'clinical-regex-fallback',
    fallbackReason,
    fallbackChain,
    description: 'Local deterministic regular-expression & keyword parser; zero cloud egress and zero AI inference.',
  };
}
