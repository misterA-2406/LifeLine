import test from 'node:test';
import assert from 'node:assert/strict';
import { runFirebaseAiLogicHealthCheck, NON_CLINICAL_HEALTH_PROMPT } from './health-check';
import { createEmptyObservations } from '../triage/start-protocol';

test('Health check runs minimal non-clinical prompt and reports PASS on valid on-device response', async () => {
  let receivedPrompt = '';
  let receivedMode = '';

  const mockObs = createEmptyObservations('test', 'text', 'on_device');
  const report = await runFirebaseAiLogicHealthCheck({
    appCheckStatus: 'recaptcha_active',
    runner: async (params) => {
      receivedPrompt = params.rawInputText;
      receivedMode = params.mode;
      return {
        observations: mockObs,
        inferenceSource: 'on_device',
        modelUsed: 'gemini-nano',
      };
    },
  });

  assert.equal(report.status, 'PASS');
  assert.equal(report.sdkProvider, 'firebase_ai_logic');
  assert.equal(report.inferenceSource, 'ON_DEVICE');
  assert.equal(report.appCheckStatus, 'recaptcha_active');
  assert.equal(receivedPrompt, NON_CLINICAL_HEALTH_PROMPT);
  assert.equal(receivedMode, 'prefer_on_device');
  assert.ok(report.latencyMs >= 1);
});

test('Health check reports PASS and IN_CLOUD when response reports in_cloud', async () => {
  const mockObs = createEmptyObservations('test', 'text', 'cloud');
  const report = await runFirebaseAiLogicHealthCheck({
    appCheckStatus: 'debug_token_active',
    runner: async () => ({
      observations: mockObs,
      inferenceSource: 'in_cloud',
      modelUsed: 'gemini-3.1-flash-lite',
    }),
  });

  assert.equal(report.status, 'PASS');
  assert.equal(report.inferenceSource, 'IN_CLOUD');
  assert.equal(report.appCheckStatus, 'debug_token_active');
});

test('Health check reports FAIL with sanitized error message when Firebase AI Logic throws 403', async () => {
  const report = await runFirebaseAiLogicHealthCheck({
    appCheckStatus: 'pending_site_key',
    runner: async () => {
      throw new Error('Firebase AI Logic error: 403 Forbidden with key=AIzaSyFakeKey1234567890');
    },
  });

  assert.equal(report.status, 'FAIL');
  assert.equal(report.inferenceSource, 'SOURCE UNKNOWN');
  assert.ok(report.failureReason?.includes('403 Forbidden'));
  assert.ok(!report.failureReason?.includes('AIzaSyFakeKey1234567890'), 'API key must be redacted');
  assert.ok(report.failureReason?.includes('[REDACTED_API_KEY]'));
});
