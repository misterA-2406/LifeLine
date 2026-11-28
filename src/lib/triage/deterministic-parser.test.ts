import test from 'node:test';
import assert from 'node:assert/strict';
import { parseClinicalObservationsFallback } from './deterministic-parser';
import { evaluateStartAdult } from './start-protocol';

test('parses industrial burn scenario to IMMEDIATE due to RR 36', () => {
  const text =
    '42-year-old adult male lying on tarmac. Second-degree burns over chest. Non-ambulatory. Breathing spontaneously at 36 breaths/min. Weak radial pulse present. Follows simple commands.';
  const obs = parseClinicalObservationsFallback(text, 'preset');
  assert.equal(obs.patientProfile.ageEstimate, 42);
  assert.equal(obs.patientProfile.sex, 'male');
  assert.equal(obs.ambulatory.value, false);
  assert.equal(obs.respiratoryRatePerMin.value, 36);
  assert.equal(obs.radialPulsePresent.value, true);
  assert.equal(obs.followsSimpleCommands.value, true);
  assert.equal(evaluateStartAdult(obs).urgency, 'IMMEDIATE');
});

test('parses walking wounded firefighter narrative to MINOR', () => {
  const text =
    'Female firefighter ambulatory walking around staging area with minor smoke inhalation and arm abrasions. Vitals stable.';
  const obs = parseClinicalObservationsFallback(text, 'text');
  assert.equal(obs.patientProfile.sex, 'female');
  assert.equal(obs.ambulatory.value, true);
  assert.equal(evaluateStartAdult(obs).urgency, 'MINOR');
});

test('parses crush injury with absent radial pulse and CRT 4s to IMMEDIATE', () => {
  const text =
    '35-year-old female crush injury. Non-ambulatory. Respiratory rate 22 breaths/min. Radial pulse absent, capillary refill 4 seconds. Unable to follow commands.';
  const obs = parseClinicalObservationsFallback(text, 'text');
  assert.equal(obs.respiratoryRatePerMin.value, 22);
  assert.equal(obs.radialPulsePresent.value, false);
  assert.equal(obs.capillaryRefillSec.value, 4);
  assert.equal(obs.followsSimpleCommands.value, false);
  assert.equal(evaluateStartAdult(obs).urgency, 'IMMEDIATE');
});

test('parses hypothermia non-ambulatory stable scenario to DELAYED', () => {
  const text =
    '29-year-old male with hypothermia and leg fracture. Non-ambulatory. Respiratory rate 16 breaths/min. Radial pulse present, capillary refill 1.5 seconds. Follows simple commands.';
  const obs = parseClinicalObservationsFallback(text, 'preset');
  const res = evaluateStartAdult(obs);
  assert.equal(res.urgency, 'DELAYED');
  assert.equal(res.requiresHumanReview, false);
});

test('negated "not ambulatory" never misclassifies as MINOR walking wounded', () => {
  const text =
    'Adult male is not ambulatory after fall. Respiratory rate 28 breaths/min. Radial pulse present, obeys commands.';
  const obs = parseClinicalObservationsFallback(text, 'text');
  assert.equal(obs.ambulatory.value, false);
  assert.equal(evaluateStartAdult(obs).urgency, 'DELAYED');
});
