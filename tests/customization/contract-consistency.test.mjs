// @ottili/foundation-customization-ui — contract consistency test.
//
// The contract document in `src/customization/docs/CONTRACT.md` is the source reviewers use to
// derive the test list. This test asserts it actually says what the task's DONE WHEN requires:
// every component lists a keyboard map and a states section, and the public types in
// `src/customization/types.ts` export the props the document names. A contract that drifts
// from its types is a contract nobody can check, so the test fails when they disagree.
//
// Pure file reads, no browser, no DOM, no network. Run with `node --test`.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CONTRACT = readFileSync(new URL('../../src/customization/docs/CONTRACT.md', import.meta.url), 'utf8');
const TYPES = readFileSync(new URL('../../src/customization/types.ts', import.meta.url), 'utf8');

/** Every component the contract must document, and the section header it lives under. */
const COMPONENTS = [
  ['BrandTokenEditor', 'BrandTokenEditorProps'],
  ['ThemeDraftPreview', 'ThemeDraftPreviewProps'],
  ['DashboardLayoutEditor', 'DashboardLayoutEditorProps'],
  ['PreferencesEditor', 'PreferencesEditorProps'],
];

/**
 * Slice the contract from a top-level component header (`## N. Component`) up to the next
 * top-level header. The contract uses `### ` for subsections, so a naive `split('## ')` would
 * put each subsection in its own block and the component body would be empty.
 */
/**
 * Slice the contract from a top-level component header (`## N. Component`, N a single digit)
 * up to the next top-level header.
 *
 * Subsections are `## N.N Subsection`, so a regex lookahead on `## ` alone would cut the body
 * at the first Props subsection and return an empty slice — which is exactly what happened
 * before this helper was written. The implementation instead collects every top-level header
 * position first and slices between them, so the body is whole by construction.
 */
/**
 * Slice the contract from a top-level component header (`## N. Component`, N a single digit)
 * up to the next top-level header.
 *
 * Subsections are `## N.N Subsection`, so a regex lookahead on `## ` alone would cut the body
 * at the first Props subsection and return an empty slice — which is exactly what happened
 * before this helper was written. The implementation instead collects every top-level header
 * position first and slices between them, so the body is whole by construction. A header is
 * either at index 0 or preceded by a newline; the loop matches both rather than seeding the
 * first one separately (the first attempt seeded index 0, but the file actually opens with
 * `# PLT-W1-66 — ...` and the first `## ` header sits after a blank line, so the seed was
 * wrong and every lookup returned null).
 */
const sectionFor = (component) => {
  const headers = [];
  const re = /(^|\n)## [0-9]\. /g;
  let m;
  while ((m = re.exec(CONTRACT)) !== null) {
    headers.push(m.index + (m[1] === '\n' ? 1 : 0));
  }
  for (let i = 0; i < headers.length; i += 1) {
    const start = headers[i];
    const end = headers[i + 1] ?? CONTRACT.length;
    const headerLine = CONTRACT
      .slice(start, CONTRACT.indexOf('\n', start))
      .trim()
      .replace(/^## /, '');
    if (headerLine.replace(/^[0-9]\.\s*/, '') === component) {
      return CONTRACT.slice(start, end);
    }
  }
  return null;
};

for (const [component, propsType] of COMPONENTS) {
  test(`contract documents ${component} with a keyboard map and states`, () => {
    const section = sectionFor(component);
    assert.ok(section, `the contract has a section for ${component}`);
    assert.ok(
      section.includes('Keyboard map'),
      `${component}'s contract section must list a keyboard map`,
    );
    assert.ok(
      section.includes('States'),
      `${component}'s contract section must list its states`,
    );
    assert.ok(
      section.includes('Props'),
      `${component}'s contract section must list its props`,
    );
  });

  test(`types.ts exports ${propsType}`, () => {
    assert.ok(
      TYPES.includes(`export interface ${propsType}`),
      `types.ts must export the ${propsType} interface`,
    );
  });
}

test('the contract lists every public export named in its own surface table', () => {
  const surface = CONTRACT.split('## 0. Public surface')[1].split('## ')[0];
  const exports = [...surface.matchAll(/`(\w+)`/g)].map((m) => m[1]);
  assert.ok(exports.includes('BrandTokenEditor'));
  assert.ok(exports.includes('ThemeDraftPreview'));
  assert.ok(exports.includes('DashboardLayoutEditor'));
  assert.ok(exports.includes('PreferencesEditor'));
  assert.ok(exports.includes('usePreferences'));
  assert.ok(exports.includes('derivePalette'));
  assert.ok(exports.includes('validateSeed'));
  assert.ok(exports.includes('PREFERENCES_CATALOGUES'));
  assert.ok(exports.includes('DEFAULT_PREFERENCES'));
});

test('the contract declares a11y minimum target of 24x24 px', () => {
  assert.ok(CONTRACT.includes('24 × 24 px'));
});

test('the contract declares WCAG 2.2 AA and WAI-ARIA 1.2', () => {
  assert.ok(CONTRACT.includes('WCAG 2.2 AA'));
  assert.ok(CONTRACT.includes('WAI-ARIA Authoring Practices 1.2'));
});
