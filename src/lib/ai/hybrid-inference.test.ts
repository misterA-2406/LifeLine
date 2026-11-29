import test from 'node:test';
import assert from 'node:assert/strict';
import { runHybridInference } from './hybrid-inference';
import { createEmptyObservations } from '../triage/start-protocol';

test('Offline pre-flight guard strictly blocks cloud fetch and Firebase cloud calls when simulateBlackout is true', async () => {
  let fetchCalled = false;
  let firebaseCalled = false;
  const spyFetch = (async () => {
    fetchCalled = true;
    throw new Error('Should never call fetch when blackout is active');
  }) as unknown as typeof fetch;

  const result = await runHybridInference({
    recordId: 'rec-1',
    incidentId: 'MCI-1',
    rawInputText: 'Ambulatory patient with minor abrasions',
    inputChannel: 'text',
    isOnline: true,
    simulateBlackout: true,
    forceLocal: false,
    fetchImpl: spyFetch,
    firebaseAiImpl: async () => {
      firebaseCalled = true;
      throw new Error('Should not run Firebase cloud during blackout when Nano unavailable');
    },
  });

  assert.equal(fetchCalled, false);
  assert.equal(firebaseCalled, false);
  assert.equal(result.audit.requestedPolicy, 'offline_airgap');
  assert.equal(result.audit.actualMode, 'unavailable');
  assert.equal(result.audit.sdkProvider, 'deterministic_local');
  assert.equal(result.observations.ambulatory.value, true);
  assert.ok(result.audit.latencyMs >= 1);
});

test('Force-local policy blocks cloud fetch calls even when online', async () => {
  let fetchCalled = false;
  const spyFetch = (async () => {
    fetchCalled = true;
    throw new Error('Should never call fetch when forceLocal is true');
  }) as unknown as typeof fetch;

  const result = await runHybridInference({
    recordId: 'rec-2',
    incidentId: 'MCI-1',
    rawInputText: 'Non-ambulatory, RR 34, radial pulse present',
    inputChannel: 'text',
    isOnline: true,
    simulateBlackout: false,
    forceLocal: true,
    fetchImpl: spyFetch,
  });

  assert.equal(fetchCalled, false);
  assert.equal(result.audit.requestedPolicy, 'force_local');
  assert.equal(result.observations.respiratoryRatePerMin.value, 34);
});

test('Online hybrid mode prioritizes Firebase AI Logic when available and records sdkProvider', async () => {
  const mockObs = createEmptyObservations('Non-ambulatory RR 32', 'text', 'on_device');
  mockObs.ambulatory = { value: false, confidence: 'explicit' };
  mockObs.breathing = { value: true, confidence: 'explicit' };
  mockObs.respiratoryRatePerMin = { value: 32, confidence: 'explicit' };

  let fetchCalled = false;
  const result = await runHybridInference({
    recordId: 'rec-fb-1',
    incidentId: 'MCI-1',
    rawInputText: 'Non-ambulatory RR 32',
    inputChannel: 'text',
    isOnline: true,
    simulateBlackout: false,
    forceLocal: false,
    fetchImpl: (async () => {
      fetchCalled = true;
      return new Response('{}', { status: 200 });
    }) as unknown as typeof fetch,
    firebaseAiImpl: async (params) => {
      assert.equal(params.mode, 'prefer_on_device');
      return {
        observations: mockObs,
        inferenceSource: 'on_device',
        modelUsed: 'gemini-nano',
      };
    },
  });

  assert.equal(fetchCalled, false);
  assert.equal(result.audit.actualMode, 'on_device');
  assert.equal(result.audit.sdkProvider, 'firebase_ai_logic');
  assert.equal(result.audit.inferenceSource, 'on_device');
  assert.equal(result.audit.modelOrCapability, 'gemini-nano');
});

test('Online hybrid mode cascades cleanly from Firebase AI Logic error to /api/ai/triage cloud proxy', async () => {
  const mockObs = createEmptyObservations('Non-ambulatory RR 36', 'text', 'cloud');
  mockObs.ambulatory = { value: false, confidence: 'explicit' };
  mockObs.breathing = { value: true, confidence: 'explicit' };
  mockObs.respiratoryRatePerMin = { value: 36, confidence: 'explicit' };

  const okFetch = (async () => {
    return new Response(
      JSON.stringify({
        observations: mockObs,
        cloudSummary: {
          isSynthesizedSummaryOnly: true,
          structuredSymptomSummary: 'Tachypnea noted at 36 breaths/min.',
          missingStartFieldsChecklist: [],
          dispatcherHandoffNotes: 'Prepare trauma bay.',
          hospitalReadinessChecklist: ['Burn unit standby'],
          secondaryRiskFlagsToVerify: ['Verify inhalation injury'],
          disclaimer: 'Synthetic non-diagnostic readiness note.',
          generatedAt: Date.now(),
          modelUsed: 'gemini-4-hydrogen',
        },
        modelUsed: 'gemini-4-hydrogen',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as unknown as typeof fetch;

  const result = await runHybridInference({
    recordId: 'rec-3',
    incidentId: 'MCI-1',
    rawInputText: 'Non-ambulatory RR 36',
    inputChannel: 'text',
    isOnline: true,
    simulateBlackout: false,
    forceLocal: false,
    fetchImpl: okFetch,
    firebaseAiImpl: async () => {
      throw new Error('Firebase AI Logic API not enabled yet');
    },
  });

  assert.equal(result.audit.actualMode, 'cloud');
  assert.equal(result.audit.sdkProvider, 'server_genai');
  assert.notEqual(result.audit.sdkProvider, 'firebase_ai_logic');
  assert.ok(result.audit.fallbackReason?.includes('Firebase AI Logic API not enabled'));
  assert.ok(result.audit.fallbackChain?.some((c) => c.includes('firebase_ai_logic (failed:')));
  assert.ok(result.audit.fallbackChain?.some((c) => c.includes('server_genai')));
  assert.equal(result.observations.respiratoryRatePerMin.value, 36);
  assert.ok(result.cloudSummary);
});

test('Firebase AI Logic 403 Forbidden is sanitized and recorded as server_genai fallback', async () => {
  const mockObs = createEmptyObservations('Ambulatory true', 'text', 'cloud');
  mockObs.ambulatory = { value: true, confidence: 'explicit' };

  const okFetch = (async () => {
    return new Response(
      JSON.stringify({
        observations: mockObs,
        modelUsed: 'gemini-2.5-flash',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as unknown as typeof fetch;

  const result = await runHybridInference({
    recordId: 'rec-403',
    incidentId: 'MCI-1',
    rawInputText: 'Ambulatory true',
    inputChannel: 'text',
    isOnline: true,
    simulateBlackout: false,
    forceLocal: false,
    fetchImpl: okFetch,
    firebaseAiImpl: async () => {
      throw new Error('Firebase AI Logic error: 403 Forbidden [key=AIzaSySecret123456789]');
    },
  });

  assert.equal(result.audit.sdkProvider, 'server_genai');
  assert.notEqual(result.audit.sdkProvider, 'firebase_ai_logic');
  assert.ok(result.audit.fallbackReason?.includes('403 Forbidden'));
  assert.ok(!result.audit.fallbackReason?.includes('AIzaSySecret123456789'), 'Secret API key must not leak');
  assert.ok(result.audit.fallbackChain?.[0].includes('firebase_ai_logic (failed:'));
});

test('Online hybrid mode gracefully falls back to local parser when cloud returns 503', async () => {
  const failFetch = (async () => {
    return new Response(JSON.stringify({ error: 'Gemini API key unavailable' }), { status: 503 });
  }) as unknown as typeof fetch;

  const result = await runHybridInference({
    recordId: 'rec-4',
    incidentId: 'MCI-1',
    rawInputText: 'Female ambulatory walking wounded',
    inputChannel: 'text',
    isOnline: true,
    simulateBlackout: false,
    forceLocal: false,
    fetchImpl: failFetch,
  });

  assert.equal(result.audit.actualMode, 'unavailable');
  assert.equal(result.audit.sdkProvider, 'deterministic_local');
  assert.equal(result.audit.success, true);
  assert.ok(result.audit.fallbackReason?.includes('Gemini API key unavailable'));
  assert.equal(result.observations.ambulatory.value, true);
});
