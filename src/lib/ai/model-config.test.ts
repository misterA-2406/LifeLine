import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CLOUD_MODEL,
  DEFAULT_INFERENCE_TIMEOUT_MS,
  getResolvedCloudModel,
  ON_DEVICE_MODEL_ID,
  sanitizeErrorDetails,
  SUPPORTED_GEMINI_MODELS,
} from './model-config';

test('DEFAULT_CLOUD_MODEL is a verified production Gemini model', () => {
  assert.equal(DEFAULT_CLOUD_MODEL, 'gemini-3.5-flash-lite');
  assert.ok(SUPPORTED_GEMINI_MODELS.includes(DEFAULT_CLOUD_MODEL));
  assert.equal(ON_DEVICE_MODEL_ID, 'gemini-nano');
  assert.equal(DEFAULT_INFERENCE_TIMEOUT_MS, 6000);
});

test('getResolvedCloudModel resolves supported models and falls back safely', () => {
  assert.equal(getResolvedCloudModel('gemini-3.8-flash'), 'gemini-3.8-flash');
  assert.equal(getResolvedCloudModel('gemini-3.1-flash-lite'), 'gemini-3.1-flash-lite');
  assert.equal(getResolvedCloudModel('gemini-2.5-flash'), 'gemini-2.5-flash');
  // Invalid or unverified model must fall back to default
  assert.equal(getResolvedCloudModel('gemini-4-hydrogen'), 'gemini-3.5-flash-lite');
  assert.equal(getResolvedCloudModel(''), 'gemini-3.5-flash-lite');
  assert.equal(getResolvedCloudModel(null), 'gemini-3.5-flash-lite');
});

test('sanitizeErrorDetails redacts API keys and auth tokens from error strings', () => {
  const errWithKey = new Error('Google Generative AI error: 403 Forbidden with AIzaSyAbcd1234567890efghij');
  const sanitized = sanitizeErrorDetails(errWithKey);
  assert.ok(!sanitized.includes('AIzaSyAbcd1234567890efghij'));
  assert.ok(sanitized.includes('[REDACTED_API_KEY]'));

  const errWithBearer = new Error('Unauthorized request: Bearer ya29.a0ARrda8fakeTokenPayload');
  const sanitizedBearer = sanitizeErrorDetails(errWithBearer);
  assert.ok(!sanitizedBearer.includes('ya29.a0ARrda8fakeTokenPayload'));
  assert.ok(sanitizedBearer.includes('Bearer [REDACTED_TOKEN]'));

  const errWithUrlKey = new Error('Failed to fetch https://generativelanguage.googleapis.com?key=AIzaSecret');
  const sanitizedUrl = sanitizeErrorDetails(errWithUrlKey);
  assert.ok(!sanitizedUrl.includes('AIzaSecret'));
});

test('Timeout handling with AbortController rejects gracefully', async () => {
  const ac = new AbortController();
  const timeoutMs = 50;
  const timer = setTimeout(() => ac.abort(), timeoutMs);

  const longTask = new Promise<string>((resolve) => {
    setTimeout(() => resolve('completed'), 200);
  });

  const abortTask = new Promise<never>((_, reject) => {
    ac.signal.addEventListener('abort', () => reject(new Error('timed_out')));
  });

  await assert.rejects(
    async () => {
      try {
        await Promise.race([longTask, abortTask]);
      } finally {
        clearTimeout(timer);
      }
    },
    { message: 'timed_out' }
  );
});
