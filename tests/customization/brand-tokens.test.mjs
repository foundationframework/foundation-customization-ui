// @ottili/foundation-customization-ui — brand-token editor model tests.
//
// Pure functions over the design catalogue, run with `node --test`. No browser, no DOM: the
// measurement these functions perform is the same `auditContrast` the validator uses, and the
// point of the test is that the editor's wrapper agrees with the contract's verdict, not that a
// pixel is the right colour.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULT_APPEARANCE, THEMES } from '@ottili/foundation-design/themes';
import {
  derivePalette,
  seedsValid,
  seedOptions,
  SEED_INPUT_PATTERN,
  swatchesForRamp,
  THEME_OPTIONS,
  validateSeed,
} from '../../dist/customization/brand-tokens.js';

const THEME_ID = THEMES[0].theme_id;

test('seedOptions lists every ramp the catalogue publishes', () => {
  const options = seedOptions();
  assert.ok(options.length > 0);
  for (const option of options) {
    assert.ok(typeof option.ramp === 'string');
    assert.ok(typeof option.reseedable === 'boolean');
  }
});

test('THEME_OPTIONS matches the catalogue themes', () => {
  assert.deepEqual([...THEME_OPTIONS].sort(), [...THEMES.map((t) => t.theme_id)].sort());
});

test('validateSeed accepts a re-seedable ramp and a six-digit hex', () => {
  const first = seedOptions().find((o) => o.reseedable);
  assert.ok(first, 'the catalogue publishes at least one re-seedable ramp');
  assert.strictEqual(validateSeed({ ramp: first.ramp, seed_srgb: '#1d4ed8' }), null);
});

test('validateSeed rejects a non-hex and an unknown ramp', () => {
  assert.strictEqual(validateSeed({ ramp: 'brand', seed_srgb: '1d4ed8' }), 'seed_invalid_hex');
  assert.strictEqual(validateSeed({ ramp: 'no-such-ramp', seed_srgb: '#1d4ed8' }), 'seed_unknown_ramp');
});

test('seedsValid is false for an empty set and true for a valid set', () => {
  assert.strictEqual(seedsValid([]), false);
  const first = seedOptions().find((o) => o.reseedable);
  assert.ok(first);
  assert.strictEqual(seedsValid([{ ramp: first.ramp, seed_srgb: '#1d4ed8' }]), true);
});

test('SEED_INPUT_PATTERN matches the editor hex field', () => {
  assert.ok(SEED_INPUT_PATTERN.startsWith('^#'));
  assert.ok(new RegExp(SEED_INPUT_PATTERN).test('#000000'));
  assert.ok(!new RegExp(SEED_INPUT_PATTERN).test('000000'));
});

test('swatchesForRamp puts the ramp\'s own seed first', () => {
  const first = seedOptions().find((o) => o.reseedable);
  assert.ok(first);
  const swatches = swatchesForRamp(first.ramp);
  assert.ok(swatches.length > 0);
  assert.strictEqual(swatches[0].label, first.ramp);
});

test('derivePalette measures the resolved palette and reports the floor', () => {
  const first = seedOptions().find((o) => o.reseedable);
  assert.ok(first);
  const palette = derivePalette({
    themeId: THEME_ID,
    seeds: [{ ramp: first.ramp, seed_srgb: '#1d4ed8' }],
    appearance: DEFAULT_APPEARANCE,
  });
  assert.ok(palette.audits.length > 0, 'the floor measures at least one pair');
  assert.strictEqual(typeof palette.passesFloor, 'boolean');
  // The digest itself is `draftDigest`'s job (it digests the draft, not the resolved theme,
  // because the theme carries float contrast ratios the canonicaliser refuses). What this
  // wrapper guarantees is determinism: the same seed under the same appearance is byte-identical,
  // so the editor can cache a measurement and know it is still valid.
  const again = derivePalette({
    themeId: THEME_ID,
    seeds: [{ ramp: first.ramp, seed_srgb: '#1d4ed8' }],
    appearance: DEFAULT_APPEARANCE,
  });
  assert.deepEqual(palette.audits, again.audits);
  assert.strictEqual(palette.passesFloor, again.passesFloor);
});

test('derivePalette throws on an unknown theme rather than returning a partial palette', () => {
  assert.throws(() => derivePalette({
    themeId: 'no-such-theme',
    seeds: [],
    appearance: DEFAULT_APPEARANCE,
  }), RangeError);
});
