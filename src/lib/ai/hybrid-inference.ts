import type {
  CloudSummaryAnnotation,
  HybridInferenceResult,
  InferenceAuditEntry,
  StructuredObservations,
} from '../../contracts';
import { parseClinicalObservationsFallback } from '../triage/deterministic-parser';
import { generateUuidV4, sanitizeFieldInput } from '../triage/sanitizer';
import { extractObservationsWithChromeNano, probeChromeLanguageModel } from './chrome-nano';

export type FirebaseAiLogicRunner = (params: {
  rawInputText: string;
  inputChannel: 'text' | 'voice' | 'preset';
  mode: 'only_on_device' | 'prefer_on_device';
}) => Promise<{
  observations: StructuredObservations;
  cloudSummary?: CloudSummaryAnnotation;
  inferenceSource: 'on_device' | 'in_cloud';
  modelUsed: 'gemini-nano' | 'gemini-3.1-flash-lite';
}>;

export interface HybridInferenceOptions {
  recordId: string;
  incidentId: string;
  rawInputText: string;
  inputChannel: 'text' | 'voice' | 'preset';
  isOnline: boolean;
  simulateBlackout: boolean;
  forceLocal: boolean;
  fetchImpl?: typeof fetch;
  firebaseAiImpl?: FirebaseAiLogicRunner;
  onStepChange?: (step: 'capability' | 'inference' | 'protocol') => void;
}

interface CloudTriageApiResponse {
  observations: StructuredObservations;
  cloudSummary?: CloudSummaryAnnotation;
  modelUsed: string;
  serverLatencyMs?: number;
}

export async function runHybridInference(
  options: HybridInferenceOptions
): Promise<HybridInferenceResult> {
  const cleanText = sanitizeFieldInput(options.rawInputText);
  const requestId = generateUuidV4();
  const startedAt = Date.now();
  const perfStart = typeof performance !== 'undefined' ? performance.now() : startedAt;
  const fetchFn = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);

  const airgapped = !options.isOnline || options.simulateBlackout;
  const requestedPolicy = airgapped
    ? 'offline_airgap'
    : options.forceLocal
    ? 'force_local'
    : 'hybrid_auto';

  options.onStepChange?.('capability');

  // PRE-FLIGHT GUARD: Strictly block cloud egress when airgapped or forced local
  if (airgapped || options.forceLocal) {
    const cap = await probeChromeLanguageModel();
    options.onStepChange?.('inference');

    if (cap.status === 'available') {
      // Attempt Firebase AI Logic ONLY_ON_DEVICE first when injected or in browser, then direct Chrome Nano
      if (options.firebaseAiImpl) {
        try {
          const fbRes = await options.firebaseAiImpl({
            rawInputText: cleanText,
            inputChannel: options.inputChannel,
            mode: 'only_on_device',
          });
          const completedAt = Date.now();
          const latencyMs = Math.max(
            1,
            Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
          );
          return {
            observations: fbRes.observations,
            audit: {
              requestId,
              recordId: options.recordId,
              requestKind: 'observation_extraction',
              requestedPolicy,
              actualMode: 'on_device',
              sdkProvider: 'firebase_ai_logic',
              inferenceSource: 'on_device',
              routingReason: airgapped
                ? 'Pre-flight offline guard enforced InferenceMode.ONLY_ON_DEVICE via Firebase AI Logic.'
                : 'Force-local policy enforced InferenceMode.ONLY_ON_DEVICE via Firebase AI Logic.',
              modelOrCapability: 'gemini-nano',
              startedAt,
              completedAt,
              latencyMs,
              success: true,
            },
          };
        } catch {
          // Fall through to direct Chrome Prompt API
        }
      }

      try {
        const observations = await extractObservationsWithChromeNano(
          cleanText,
          options.inputChannel
        );
        const completedAt = Date.now();
        const latencyMs = Math.max(
          1,
          Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
        );
        const audit: InferenceAuditEntry = {
          requestId,
          recordId: options.recordId,
          requestKind: 'observation_extraction',
          requestedPolicy,
          actualMode: 'on_device',
          sdkProvider: 'chrome_prompt_api',
          inferenceSource: 'on_device',
          routingReason: airgapped
            ? 'Pre-flight offline guard blocked cloud calls; executed on-device Gemini Nano.'
            : 'Force-local policy active; executed on-device Gemini Nano.',
          modelOrCapability: 'gemini-nano',
          startedAt,
          completedAt,
          latencyMs,
          success: true,
        };
        return { observations, audit };
      } catch (err) {
        const observations = parseClinicalObservationsFallback(cleanText, options.inputChannel);
        const completedAt = Date.now();
        const latencyMs = Math.max(
          1,
          Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
        );
        const audit: InferenceAuditEntry = {
          requestId,
          recordId: options.recordId,
          requestKind: 'observation_extraction',
          requestedPolicy,
          actualMode: 'unavailable',
          sdkProvider: 'deterministic_local',
          inferenceSource: 'local_parser',
          routingReason: 'On-device Nano session failed; routed to deterministic clinical parser.',
          modelOrCapability: 'clinical-regex-fallback',
          startedAt,
          completedAt,
          latencyMs,
          success: true,
          fallbackReason: err instanceof Error ? err.message : 'On-device execution error',
        };
        return { observations, audit };
      }
    }

    // Nano unavailable/unsupported while offline or forced local -> instant deterministic parser
    const observations = parseClinicalObservationsFallback(cleanText, options.inputChannel);
    const completedAt = Date.now();
    const latencyMs = Math.max(
      1,
      Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
    );
    const audit: InferenceAuditEntry = {
      requestId,
      recordId: options.recordId,
      requestKind: 'observation_extraction',
      requestedPolicy,
      actualMode: 'unavailable',
      sdkProvider: 'deterministic_local',
      inferenceSource: 'local_parser',
      routingReason: airgapped
        ? `Offline airgap active and Chrome Gemini Nano is ${cap.status}; executed local deterministic parser with zero cloud egress.`
        : `Force-local active and Chrome Gemini Nano is ${cap.status}; executed local deterministic parser.`,
      modelOrCapability: 'clinical-regex-fallback',
      startedAt,
      completedAt,
      latencyMs,
      success: true,
      fallbackReason: cap.detail,
    };
    return { observations, audit };
  }

  // ONLINE HYBRID ROUTE:
  // 1) Try Firebase AI Logic SDK (PREFER_ON_DEVICE -> Nano or Cloud Gemini)
  options.onStepChange?.('inference');
  let firebaseFallbackReason: string | undefined;
  if (options.firebaseAiImpl) {
    try {
      const fbRes = await options.firebaseAiImpl({
        rawInputText: cleanText,
        inputChannel: options.inputChannel,
        mode: 'prefer_on_device',
      });
      const completedAt = Date.now();
      const latencyMs = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
      );
      const isLocal = fbRes.inferenceSource === 'on_device';
      return {
        observations: fbRes.observations,
        cloudSummary: fbRes.cloudSummary,
        audit: {
          requestId,
          recordId: options.recordId,
          requestKind: 'observation_extraction',
          requestedPolicy,
          actualMode: isLocal ? 'on_device' : 'cloud',
          sdkProvider: 'firebase_ai_logic',
          inferenceSource: fbRes.inferenceSource,
          routingReason: isLocal
            ? 'Firebase AI Logic (PREFER_ON_DEVICE) executed on-device Gemini Nano.'
            : 'Firebase AI Logic (PREFER_ON_DEVICE) routed to Cloud Gemini for structured extraction & hospital handoff.',
          modelOrCapability: fbRes.modelUsed,
          startedAt,
          completedAt,
          latencyMs,
          success: true,
        },
      };
    } catch (fbErr) {
      firebaseFallbackReason =
        fbErr instanceof Error ? fbErr.message : 'Firebase AI Logic unavailable';
    }
  }

  // 2) Server-side Cloud Gemini proxy (/api/ai/triage) -> Chrome Nano -> deterministic parser
  if (fetchFn) {
    try {
      const response = await fetchFn('/api/ai/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawInputText: cleanText,
          inputChannel: options.inputChannel,
          incidentId: options.incidentId,
        }),
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || `Cloud endpoint returned HTTP ${response.status}`);
      }

      const data = (await response.json()) as CloudTriageApiResponse;
      const completedAt = Date.now();
      const latencyMs = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
      );

      const observations: StructuredObservations = {
        ...data.observations,
        extractedByMode: 'cloud',
        extractedAt: completedAt,
      };

      const audit: InferenceAuditEntry = {
        requestId,
        recordId: options.recordId,
        requestKind: 'observation_extraction',
        requestedPolicy,
        actualMode: 'cloud',
        sdkProvider: 'server_genai',
        inferenceSource: 'in_cloud',
        routingReason: firebaseFallbackReason
          ? 'Firebase AI Logic API pending/unavailable; routed to server-side Cloud Gemini for structured extraction & hospital handoff.'
          : 'Online hybrid policy routed to server-side Cloud Gemini for structured extraction & hospital logistics handoff.',
        modelOrCapability:
          data.modelUsed === 'gemini-3.1-flash-lite'
            ? 'gemini-3.1-flash-lite'
            : 'gemini-4-hydrogen',
        startedAt,
        completedAt,
        latencyMs,
        success: true,
        fallbackReason: firebaseFallbackReason,
      };

      return {
        observations,
        cloudSummary: data.cloudSummary,
        audit,
      };
    } catch (cloudErr) {
      const cap = await probeChromeLanguageModel();
      if (cap.status === 'available') {
        try {
          const observations = await extractObservationsWithChromeNano(
            cleanText,
            options.inputChannel
          );
          const completedAt = Date.now();
          const latencyMs = Math.max(
            1,
            Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
          );
          const audit: InferenceAuditEntry = {
            requestId,
            recordId: options.recordId,
            requestKind: 'observation_extraction',
            requestedPolicy,
            actualMode: 'on_device',
            sdkProvider: 'chrome_prompt_api',
            inferenceSource: 'on_device',
            routingReason: 'Cloud Gemini unreachable/unconfigured; escalated fallback to on-device Gemini Nano.',
            modelOrCapability: 'gemini-nano',
            startedAt,
            completedAt,
            latencyMs,
            success: true,
            fallbackReason:
              cloudErr instanceof Error ? cloudErr.message : 'Cloud request failed',
          };
          return { observations, audit };
        } catch {
          // continue to deterministic fallback
        }
      }

      const observations = parseClinicalObservationsFallback(cleanText, options.inputChannel);
      const completedAt = Date.now();
      const latencyMs = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
      );
      const audit: InferenceAuditEntry = {
        requestId,
        recordId: options.recordId,
        requestKind: 'observation_extraction',
        requestedPolicy,
        actualMode: 'unavailable',
        sdkProvider: 'deterministic_local',
        inferenceSource: 'local_parser',
        routingReason:
          'Cloud Gemini unavailable and on-device Nano unsupported; executed deterministic clinical parser.',
        modelOrCapability: 'clinical-regex-fallback',
        startedAt,
        completedAt,
        latencyMs,
        success: true,
        fallbackReason:
          cloudErr instanceof Error ? cloudErr.message : 'Cloud inference unavailable',
      };
      return { observations, audit };
    }
  }

  // No fetch available (e.g. isolated unit test) -> deterministic parser
  const observations = parseClinicalObservationsFallback(cleanText, options.inputChannel);
  const completedAt = Date.now();
  const latencyMs = Math.max(
    1,
    Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
  );
  return {
    observations,
    audit: {
      requestId,
      recordId: options.recordId,
      requestKind: 'observation_extraction',
      requestedPolicy,
      actualMode: 'unavailable',
      sdkProvider: 'deterministic_local',
      inferenceSource: 'local_parser',
      routingReason: 'No HTTP transport available; executed local deterministic parser.',
      modelOrCapability: 'clinical-regex-fallback',
      startedAt,
      completedAt,
      latencyMs,
      success: true,
    },
  };
}
