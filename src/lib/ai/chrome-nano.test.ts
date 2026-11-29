import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAvailability, probeChromeLanguageModel, initializeChromeLanguageModel } from './chrome-nano';

test('normalizeAvailability correctly maps Prompt API availability states', () => {
  assert.equal(normalizeAvailability('available'), 'available');
  assert.equal(normalizeAvailability('readily'), 'available');
  assert.equal(normalizeAvailability('downloadable'), 'downloadable');
  assert.equal(normalizeAvailability('after-download'), 'downloadable');
  assert.equal(normalizeAvailability('downloading'), 'downloading');
  assert.equal(normalizeAvailability('unavailable'), 'unavailable');
  assert.equal(normalizeAvailability('no'), 'unavailable');
  assert.equal(normalizeAvailability('error'), 'error');
  assert.equal(normalizeAvailability('unsupported'), 'unsupported');
  assert.equal(normalizeAvailability('some_unknown_state'), 'unknown');
  assert.equal(normalizeAvailability(null), 'unsupported');
  assert.equal(normalizeAvailability(undefined), 'unsupported');
});

test('probeChromeLanguageModel returns unsupported in node/non-browser environment', async () => {
  const result = await probeChromeLanguageModel();
  assert.equal(result.status, 'unsupported');
  assert.equal(result.supportedInBrowser, false);
  assert.ok(result.detail.includes('globalThis.LanguageModel is not exposed'));
});

test('initializeChromeLanguageModel safely handles unsupported environments without throwing', async () => {
  const result = await initializeChromeLanguageModel();
  assert.equal(result.status, 'unsupported');
  assert.equal(result.supportedInBrowser, false);
});
