import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyObservations,
  evaluateHumanReview,
  evaluateStartAdult,
} from './start-protocol';

test('START_1_AMBULATORY: walking wounded classified as MINOR (GREEN)', () => {
  const obs = createEmptyObservations('Walking wounded minor cuts');
  obs.ambulatory = { value: true, confidence: 'explicit' };

  const res = evaluateStartAdult(obs);
  assert.equal(res.urgency, 'MINOR');
  assert.equal(res.colorTag, 'GREEN');
  assert.equal(res.rationaleCode, 'START_1_AMBULATORY');
  assert.equal(res.requiresHumanReview, false);
});

test('START_2_BREATHING_CHECK: apneic even after airway maneuver classified as EXPECTANT (BLACK)', () => {
  const obs = createEmptyObservations('Apneic post airway');
  obs.ambulatory = { value: false, confidence: 'explicit' };
  obs.breathing = { value: false, confidence: 'explicit' };
  obs.breathingAfterAirwayReposition = { value: false, confidence: 'explicit' };

  const res = evaluateStartAdult(obs);
  assert.equal(res.urgency, 'EXPECTANT');
  assert.equal(res.colorTag, 'BLACK');
  assert.equal(res.rationaleCode, 'START_2B_AIRWAY_REPOSITION');
});

test('START_2B_AIRWAY_REPOSITION: breathing resumed after airway maneuver classified as IMMEDIATE (RED)', () => {
  const obs = createEmptyObservations('Resumed breathing after jaw thrust');
  obs.ambulatory = { value: false, confidence: 'explicit' };
  obs.breathing = { value: false, confidence: 'explicit' };
  obs.breathingAfterAirwayReposition = { value: true, confidence: 'explicit' };

  const res = evaluateStartAdult(obs);
  assert.equal(res.urgency, 'IMMEDIATE');
  assert.equal(res.colorTag, 'RED');
  assert.equal(res.rationaleCode, 'START_2B_AIRWAY_REPOSITION');
});

test('START_2_BREATHING_CHECK: apneic with unverified maneuver conservatively IMMEDIATE + human review', () => {
  const obs = createEmptyObservations('Not breathing');
  obs.ambulatory = { value: false, confidence: 'explicit' };
  obs.breathing = { value: false, confidence: 'explicit' };

  const res = evaluateStartAdult(obs);
  assert.equal(res.urgency, 'IMMEDIATE');
  assert.equal(res.requiresHumanReview, true);
  assert.ok(res.missingObservations.includes('breathingAfterAirwayReposition'));
});

test('START_3_RESPIRATORY_RATE: RR > 30 classified as IMMEDIATE, RR = 30 proceeds', () => {
  const obs31 = createEmptyObservations('RR 31');
  obs31.ambulatory = { value: false, confidence: 'explicit' };
  obs31.breathing = { value: true, confidence: 'explicit' };
  obs31.respiratoryRatePerMin = { value: 31, confidence: 'explicit' };
  assert.equal(evaluateStartAdult(obs31).urgency, 'IMMEDIATE');
  assert.equal(evaluateStartAdult(obs31).rationaleCode, 'START_3_RESPIRATORY_RATE');

  const obs30 = createEmptyObservations('RR 30 stable');
  obs30.ambulatory = { value: false, confidence: 'explicit' };
  obs30.breathing = { value: true, confidence: 'explicit' };
  obs30.respiratoryRatePerMin = { value: 30, confidence: 'explicit' };
  obs30.radialPulsePresent = { value: true, confidence: 'explicit' };
  obs30.followsSimpleCommands = { value: true, confidence: 'explicit' };
  assert.equal(evaluateStartAdult(obs30).urgency, 'DELAYED');
});

test('START_3_RESPIRATORY_RATE: RR < 10 classified as IMMEDIATE', () => {
  const obs = createEmptyObservations('Bradypnea RR 8');
  obs.ambulatory = { value: false, confidence: 'explicit' };
  obs.breathing = { value: true, confidence: 'explicit' };
  obs.respiratoryRatePerMin = { value: 8, confidence: 'explicit' };

  const res = evaluateStartAdult(obs);
  assert.equal(res.urgency, 'IMMEDIATE');
  assert.equal(res.rationaleCode, 'START_3_RESPIRATORY_RATE');
});

test('START_4_PERFUSION: absent radial pulse or CRT > 2s classified as IMMEDIATE', () => {
  const noPulse = createEmptyObservations('No radial pulse');
  noPulse.ambulatory = { value: false, confidence: 'explicit' };
  noPulse.breathing = { value: true, confidence: 'explicit' };
  noPulse.respiratoryRatePerMin = { value: 20, confidence: 'explicit' };
  noPulse.radialPulsePresent = { value: false, confidence: 'explicit' };
  assert.equal(evaluateStartAdult(noPulse).urgency, 'IMMEDIATE');
  assert.equal(evaluateStartAdult(noPulse).rationaleCode, 'START_4_PERFUSION');

  const slowCrt = createEmptyObservations('CRT 2.5s');
  slowCrt.ambulatory = { value: false, confidence: 'explicit' };
  slowCrt.breathing = { value: true, confidence: 'explicit' };
  slowCrt.respiratoryRatePerMin = { value: 20, confidence: 'explicit' };
  slowCrt.capillaryRefillSec = { value: 2.5, confidence: 'explicit' };
  assert.equal(evaluateStartAdult(slowCrt).urgency, 'IMMEDIATE');
  assert.equal(evaluateStartAdult(slowCrt).rationaleCode, 'START_4_PERFUSION');
});

test('START_5_MENTAL_STATUS: fails commands -> IMMEDIATE, obeys commands with normal vitals -> DELAYED', () => {
  const altered = createEmptyObservations('Altered mental status');
  altered.ambulatory = { value: false, confidence: 'explicit' };
  altered.breathing = { value: true, confidence: 'explicit' };
  altered.respiratoryRatePerMin = { value: 18, confidence: 'explicit' };
  altered.radialPulsePresent = { value: true, confidence: 'explicit' };
  altered.followsSimpleCommands = { value: false, confidence: 'explicit' };
  assert.equal(evaluateStartAdult(altered).urgency, 'IMMEDIATE');
  assert.equal(evaluateStartAdult(altered).rationaleCode, 'START_5_MENTAL_STATUS');

  const delayed = createEmptyObservations('Obeys commands');
  delayed.ambulatory = { value: false, confidence: 'explicit' };
  delayed.breathing = { value: true, confidence: 'explicit' };
  delayed.respiratoryRatePerMin = { value: 18, confidence: 'explicit' };
  delayed.radialPulsePresent = { value: true, confidence: 'explicit' };
  delayed.followsSimpleCommands = { value: true, confidence: 'explicit' };
  const delayedRes = evaluateStartAdult(delayed);
  assert.equal(delayedRes.urgency, 'DELAYED');
  assert.equal(delayedRes.colorTag, 'YELLOW');
  assert.equal(delayedRes.requiresHumanReview, false);
});

test('START_INCOMPLETE_CONSERVATIVE: missing critical vitals escalate conservatively', () => {
  const obs = createEmptyObservations('Patient lying down');
  obs.ambulatory = { value: false, confidence: 'explicit' };
  const res = evaluateStartAdult(obs);
  assert.equal(res.urgency, 'IMMEDIATE');
  assert.equal(res.rationaleCode, 'START_INCOMPLETE_CONSERVATIVE');
  assert.equal(res.requiresHumanReview, true);
});

test('evaluateHumanReview supports confirm and requires justification on override', () => {
  const obs = createEmptyObservations('Obeys commands');
  obs.ambulatory = { value: false, confidence: 'explicit' };
  obs.breathing = { value: true, confidence: 'explicit' };
  obs.respiratoryRatePerMin = { value: 16, confidence: 'explicit' };
  obs.radialPulsePresent = { value: true, confidence: 'explicit' };
  obs.followsSimpleCommands = { value: true, confidence: 'explicit' };

  const det = evaluateStartAdult(obs);
  const confirmed = evaluateHumanReview(det, { type: 'confirm', reviewerLabel: 'Medic 12' });
  assert.equal(confirmed.status, 'confirmed');
  assert.equal(confirmed.effectiveUrgency, 'DELAYED');

  assert.throws(() =>
    evaluateHumanReview(det, { type: 'override', urgency: 'IMMEDIATE', reason: '   ' })
  );

  const overridden = evaluateHumanReview(det, {
    type: 'override',
    urgency: 'IMMEDIATE',
    reason: 'Suspected internal hemorrhage',
  });
  assert.equal(overridden.status, 'overridden');
  assert.equal(overridden.effectiveUrgency, 'IMMEDIATE');
  assert.equal(overridden.overrideReason, 'Suspected internal hemorrhage');
});
