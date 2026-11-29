/**
 * Centralized Gemini Model & Inference Configuration
 * Ensures consistency across client (Firebase AI Logic), server proxy, and Cloudflare Worker.
 */

// Production verified models. Gemini 2.x is deprecated (shutdown Dec 1, 2026);
// 3.x flash-lite is the recommended tier for structured observation extraction.
export const SUPPORTED_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
] as const;

export type SupportedCloudModel = (typeof SUPPORTED_GEMINI_MODELS)[number];

export const DEFAULT_CLOUD_MODEL: SupportedCloudModel = 'gemini-3.5-flash-lite';
export const ON_DEVICE_MODEL_ID = 'gemini-nano';
export const DETERMINISTIC_PARSER_ID = 'clinical-regex-fallback';

// Configurable request timeout: defaults to 6000ms (~6s)
export const DEFAULT_INFERENCE_TIMEOUT_MS = 6000;

export function getResolvedCloudModel(preferred?: string | null): string {
  if (preferred && preferred.trim()) {
    const trimmed = preferred.trim();
    if (SUPPORTED_GEMINI_MODELS.includes(trimmed as SupportedCloudModel)) {
      return trimmed;
    }
  }
  return DEFAULT_CLOUD_MODEL;
}

export function sanitizeErrorDetails(error: unknown): string {
  if (!error) return 'Unknown error';
  const msg = error instanceof Error ? error.message : String(error);
  // Redact API keys, tokens, and sensitive URL parameters
  return msg
    .replace(/AIza[0-9A-Za-z-_]+/g, '[REDACTED_API_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/key=[A-Za-z0-9._-]+/gi, 'key=[REDACTED]')
    .slice(0, 300);
}
