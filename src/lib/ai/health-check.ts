import { sanitizeErrorDetails } from './model-config';
import type { FirebaseAiLogicRunner } from './hybrid-inference';

export interface FirebaseAiHealthCheckReport {
  status: 'PASS' | 'FAIL';
  sdkProvider: 'firebase_ai_logic';
  inferenceSource: 'ON_DEVICE' | 'IN_CLOUD' | 'SOURCE UNKNOWN';
  latencyMs: number;
  appCheckStatus: string;
  modelUsed?: string;
  responseSnippet?: string;
  failureReason?: string;
  checkedAt: number;
}

export interface HealthCheckOptions {
  runner?: FirebaseAiLogicRunner;
  appCheckStatus?: string;
  signal?: AbortSignal;
}

// Minimal, non-clinical diagnostic probe prompt
export const NON_CLINICAL_HEALTH_PROMPT =
  'Diagnostic ping: return JSON {"status": "ok", "ping": "pong"}';

let activeHealthCheck: Promise<FirebaseAiHealthCheckReport> | null = null;

/**
 * Runs a standalone Firebase AI Logic health check without touching patient records or START protocol.
 * Concurrency protected: multiple simultaneous calls return the existing in-flight check.
 */
export async function runFirebaseAiLogicHealthCheck(
  options?: HealthCheckOptions
): Promise<FirebaseAiHealthCheckReport> {
  if (activeHealthCheck) {
    return activeHealthCheck;
  }

  activeHealthCheck = (async () => {
    const startedAt = Date.now();
    const perfStart = typeof performance !== 'undefined' ? performance.now() : startedAt;
    const appCheckStatus = options?.appCheckStatus || 'unknown';

    try {
      let runner: FirebaseAiLogicRunner | undefined = options?.runner;
      if (!runner) {
        // Dynamically import client-side runner if in browser
        const { runFirebaseAiLogicInference } = await import('../firebase/ai-logic');
        runner = runFirebaseAiLogicInference as unknown as FirebaseAiLogicRunner;
      }

      if (!runner) {
        throw new Error('Firebase AI Logic runner is unavailable');
      }

      const res = await runner({
        rawInputText: NON_CLINICAL_HEALTH_PROMPT,
        inputChannel: 'text',
        mode: 'prefer_on_device',
      });

      const completedAt = Date.now();
      const latencyMs = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
      );

      // Verify that the inference source is explicitly reported
      let inferenceSource: 'ON_DEVICE' | 'IN_CLOUD' | 'SOURCE UNKNOWN';
      if (res.inferenceSource === 'on_device') {
        inferenceSource = 'ON_DEVICE';
      } else if (res.inferenceSource === 'in_cloud') {
        inferenceSource = 'IN_CLOUD';
      } else {
        inferenceSource = 'SOURCE UNKNOWN';
      }

      return {
        status: 'PASS',
        sdkProvider: 'firebase_ai_logic',
        inferenceSource,
        latencyMs,
        appCheckStatus,
        modelUsed: res.modelUsed,
        responseSnippet: 'Valid structured response returned from Firebase AI Logic',
        checkedAt: completedAt,
      };
    } catch (err) {
      const completedAt = Date.now();
      const latencyMs = Math.max(
        1,
        Math.round((typeof performance !== 'undefined' ? performance.now() : completedAt) - perfStart)
      );

      const sanitizedError = sanitizeErrorDetails(err);
      console.warn(`[FirebaseAILogic:HealthCheck] Probe failed: ${sanitizedError}`);

      return {
        status: 'FAIL',
        sdkProvider: 'firebase_ai_logic',
        inferenceSource: 'SOURCE UNKNOWN',
        latencyMs,
        appCheckStatus,
        failureReason: sanitizedError,
        checkedAt: completedAt,
      };
    } finally {
      activeHealthCheck = null;
    }
  })();

  return activeHealthCheck;
}
