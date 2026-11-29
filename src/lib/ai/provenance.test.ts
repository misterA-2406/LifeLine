import test from 'node:test';
import assert from 'node:assert/strict';
import { getInferenceProvenance } from './provenance';
import type { InferenceAuditEntry } from '../../contracts';

test('Provenance badge for confirmed on-device Firebase AI Logic', () => {
  const audit: Partial<InferenceAuditEntry> = {
    sdkProvider: 'firebase_ai_logic',
    inferenceSource: 'on_device',
    actualMode: 'on_device',
    modelOrCapability: 'gemini-nano',
  };
  const result = getInferenceProvenance(audit);
  assert.equal(result.badge, 'Firebase AI Logic · On-device Gemini Nano');
  assert.equal(result.variant, 'firebase_nano');
  assert.equal(result.isFirebaseAiLogic, true);
  assert.equal(result.isOnDevice, true);
  assert.equal(result.isServerFallback, false);
});

test('Provenance badge for Cloud Firebase AI Logic with explicit model', () => {
  const audit: Partial<InferenceAuditEntry> = {
    sdkProvider: 'firebase_ai_logic',
    inferenceSource: 'in_cloud',
    actualMode: 'cloud',
    modelOrCapability: 'gemini-2.5-flash',
  };
  const result = getInferenceProvenance(audit);
  assert.equal(result.badge, 'Firebase AI Logic · Cloud (gemini-2.5-flash)');
  assert.equal(result.variant, 'firebase_cloud');
  assert.equal(result.isFirebaseAiLogic, true);
  assert.equal(result.isOnDevice, false);
});

test('Do NOT claim on-device if Firebase AI Logic inferenceSource is in_cloud even if on-device was requested', () => {
  const audit: Partial<InferenceAuditEntry> = {
    sdkProvider: 'firebase_ai_logic',
    requestedPolicy: 'hybrid_auto',
    inferenceSource: 'in_cloud', // runtime returned in_cloud
    actualMode: 'cloud',
    modelOrCapability: 'gemini-2.5-flash',
  };
  const result = getInferenceProvenance(audit);
  assert.notEqual(result.badge, 'Firebase AI Logic · On-device Gemini Nano');
  assert.equal(result.badge, 'Firebase AI Logic · Cloud (gemini-2.5-flash)');
  assert.equal(result.isOnDevice, false);
});

test('Provenance badge identifies Server Fallback and NEVER mislabels as Firebase AI Logic', () => {
  const audit: Partial<InferenceAuditEntry> = {
    sdkProvider: 'server_genai',
    inferenceSource: 'in_cloud',
    actualMode: 'cloud',
    modelOrCapability: 'gemini-2.5-flash',
    fallbackReason: 'Firebase AI Logic failed: 403 Forbidden',
    fallbackChain: [
      'firebase_ai_logic (failed: 403 Forbidden)',
      'server_genai (gemini-2.5-flash)',
    ],
  };
  const result = getInferenceProvenance(audit);
  assert.equal(result.badge, 'Server fallback · Not Firebase AI Logic');
  assert.equal(result.variant, 'server_fallback');
  assert.equal(result.isFirebaseAiLogic, false);
  assert.equal(result.isServerFallback, true);
  assert.equal(result.fallbackReason, 'Firebase AI Logic failed: 403 Forbidden');
});

test('Provenance badge identifies direct Chrome Prompt API execution', () => {
  const audit: Partial<InferenceAuditEntry> = {
    sdkProvider: 'chrome_prompt_api',
    inferenceSource: 'on_device',
    actualMode: 'on_device',
    modelOrCapability: 'gemini-nano',
  };
  const result = getInferenceProvenance(audit);
  assert.equal(result.badge, 'Chrome Prompt API · Direct');
  assert.equal(result.variant, 'chrome_direct');
  assert.equal(result.isFirebaseAiLogic, false);
  assert.equal(result.isOnDevice, true);
});

test('Provenance badge for deterministic local parser', () => {
  const audit: Partial<InferenceAuditEntry> = {
    sdkProvider: 'deterministic_local',
    inferenceSource: 'local_parser',
    actualMode: 'unavailable',
    modelOrCapability: 'clinical-regex-fallback',
  };
  const result = getInferenceProvenance(audit);
  assert.equal(result.badge, 'Local deterministic parser');
  assert.equal(result.variant, 'deterministic');
  assert.equal(result.isDeterministic, true);
  assert.equal(result.isFirebaseAiLogic, false);
});

test('Provenance for null or missing audit defaults safely to local deterministic parser', () => {
  const result = getInferenceProvenance(null);
  assert.equal(result.badge, 'Local deterministic parser');
  assert.equal(result.variant, 'deterministic');
  assert.equal(result.isDeterministic, true);
  assert.equal(result.isFirebaseAiLogic, false);
  assert.equal(result.isOnDevice, false);
});
