// @ottili/foundation-customization-ui — subpath "./palette"
//
// What a customization may re-seed, what it may not, and which of its own edits caused the
// contrast findings it is being shown.
//
// Ported from `foundation-2.1 foundation-customization-ui/src/palette.ts`. The port table:
//
//   2.1 offered a curated list of "approved semantic colors" per surface (accent, raised, canvas)
//   and let a tenant type a hex. There is no such surface list on this line. A customization here
//   re-seeds *ramps* — `brand` and `accent`, the two the design catalogue marks `reseedable` —
//   and the other thirteen carry semantic roles (`success`, `warning`, `danger`, the eight
//   dataviz ramps, `neutral`). A tenant that could re-seed `danger` would be choosing what a
//   failed payment looks like, which is presentation pretending to be permission and the one thing
//   chapter 22 rules out. So the locked ramps are *shown*, disabled, with the role they carry —
//   not hidden. Hiding them would make the rule invisible, and an invisible rule is one a future
//   pass re-opens by "helpfully" exposing them.
//
//   2.1's `THEME_PACKS` list is `THEMES` here, read from the same catalogue `validateDraft`
//   validates `theme_id` against. There is no second theme list.
//
// Nothing here re-derives a contrast number. Every ratio rendered by this package was measured by
// `auditContrast` inside `validateDraft`; this module only decides *which seed to point at*.

import { PLATFORM_SEEDS, PLATFORM_TOKENS } from '@ottili/foundation-design/tokens';
import { THEMES } from '@ottili/foundation-design/themes';
import type { Appearance } from '@ottili/foundation-design/themes';
import { VALIDATION_APPEARANCES, validateDraft } from '@ottili/foundation-design/customization';
import { auditContrast, resolveSeeded, type ContrastAudit } from '@ottili/foundation-design/themes';
import type {
  FoundationCustomizationCustomizationDraft,
  FoundationCustomizationValidationFinding,
} from '@ottili/foundation-contracts/design';
import { liveRevision, type EditorContext, type EditorModel } from './model.js';

export const MODULE_ID = 'ottili.foundation.customization-ui/palette' as const;

export interface RampOption {
  readonly ramp: string;
  readonly role: string;
  readonly reseedable: boolean;
  /** The role this ramp carries, phrased for a person deciding whether to ask for a change. */
  readonly reason: string;
}

/** Why a ramp is closed, per role. The three groups are the three different answers. */
const LOCK_REASON: Readonly<Record<string, string>> = Object.freeze({
  success: 'It is the colour a successful operation reports itself in.',
  warning: 'It is the colour a warning reports itself in.',
  danger: 'It is the colour a failure reports itself in. A brand that owns it can hide a failure.',
  informative: 'It is the colour a neutral notice reports itself in.',
  dataviz: 'It is a data-visualisation series colour. Charts must stay separable from one another.',
  neutral: 'It carries the text and border roles. Re-seeding it moves every contrast pair at once.',
});

const lockReason = (role: string): string =>
  LOCK_REASON[role] ?? 'It carries a semantic colour role a tenant may not choose.';

/**
 * Every ramp the design catalogue publishes, editable or not.
 *
 * Read from `PLATFORM_TOKENS.ramps` rather than listed here, so a ramp added to the catalogue
 * appears in the editor with the right answer instead of being silently unavailable — and one
 * marked `reseedable` upstream is offered without a second edit here.
 */
export const RAMP_OPTIONS: readonly RampOption[] = Object.freeze(
  PLATFORM_TOKENS.ramps.map((ramp) =>
    Object.freeze({
      ramp: ramp.name,
      role: ramp.role,
      reseedable: ramp.reseedable === true,
      reason: ramp.reseedable ? 'Brand presentation, not meaning.' : lockReason(ramp.role),
    }),
  ),
);

/** The ramps a draft may carry a seed for. The only ones the UI writes. */
export const RESEEDABLE_RAMPS: readonly string[] = Object.freeze(
  RAMP_OPTIONS.filter((r) => r.reseedable).map((r) => r.ramp),
);

export const isReseedable = (ramp: string): boolean => RESEEDABLE_RAMPS.includes(ramp);

/** The closed theme vocabulary, straight from the catalogue `validateDraft` checks against. */
export const THEME_IDS: readonly string[] = Object.freeze(THEMES.map((t) => t.theme_id));

/** A theme's own seed for a ramp, i.e. what a draft that does not override it resolves to. */
export function inheritedSeed(themeId: string, ramp: string): string | null {
  return (
    THEMES.find((t) => t.theme_id === themeId)?.seeds.find((s) => s.ramp === ramp)?.seed_srgb ??
    null
  );
}

/**
 * The hex shapes the contract accepts, as a guard on what leaves the field.
 *
 * `^#[0-9a-f]{6}$` is copied from the `srgbHex` `$defs` in
 * `foundation-customization.v2.schema.json` rather than widened to `#rgb`. A three-digit hex is
 * legal CSS and illegal here, and accepting it in the field would put a value in the draft that
 * the contract then refuses at publication time — the worst of both, because the editor would
 * have said yes and the platform would say no. A rejected value stays in the field and is
 * reported inline; it never becomes a seed.
 */
export const SEED_HEX_PATTERN = /^#[0-9a-f]{6}$/;

export const isSeedHex = (value: string): boolean => SEED_HEX_PATTERN.test(value);

export interface Swatch {
  readonly value: string;
  readonly label: string;
}

/**
 * Seed swatches offered next to the hex field.
 *
 * Only the seeds of the ramps a customization may re-seed — `brand` and `accent`. An earlier
 * version offered all fifteen `PLATFORM_SEEDS`, which put `success`, `danger` and eight dataviz
 * series in a picker labelled "brand seed": a list of fifteen swatches, of which thirteen could
 * only ever be a mistake, and the two real choices were indistinguishable from the noise.
 *
 * Every one offered is a seed the platform itself ships, so choosing it cannot produce a palette
 * the catalogue has not already resolved. A tenant wanting a colour that is not here types it,
 * and it is measured like anything else.
 */
export const SEED_SWATCHES: readonly Swatch[] = Object.freeze(
  PLATFORM_SEEDS.filter((seed) => RESEEDABLE_RAMPS.includes(seed.name)).map((seed) =>
    Object.freeze({ value: seed.seed, label: seed.name }),
  ),
);

/**
 * The swatches for one ramp, its **own** seed first.
 *
 * `SEED_SWATCHES` is shared by every re-seedable ramp, and `PLATFORM_SEEDS` lists `brand` before
 * `accent` — so the accent field led with the *brand* colour. That is a wrong default rather than
 * a wrong list: the two ramps are deliberately interchangeable (matching a brand to an accent is a
 * legitimate choice), so both stay on offer, but the ramp being edited offers its own colour first
 * and the other one second.
 */
export function seedSwatchesFor(ramp: string): readonly Swatch[] {
  const own = SEED_SWATCHES.filter((swatch) => swatch.label === ramp);
  const others = SEED_SWATCHES.filter((swatch) => swatch.label !== ramp);
  return Object.freeze([...own, ...others]);
}

/* ------------------------------------------------------------------- the measurement */

export interface MeasuredPair extends ContrastAudit {
  /** The appearance the pair was measured in, in the spelling a finding's `detail` uses. */
  readonly appearance: string;
  /** Headroom in ratio points. Negative means the floor is not met. */
  readonly headroom: number;
}

/**
 * The palette's contrast measurements, tightest first.
 *
 * `validateDraft` reports a contrast *failure*; this reports the *measurements*, passing ones
 * included. That is not a second rule — the ratios come from the same `auditContrast` call, over
 * the same `VALIDATION_APPEARANCES`, on the same `resolveSeeded` the validator uses — and the
 * verdict remains `validateDraft`'s alone. What it adds is the other half of the feedback a
 * tenant needs: "text on fill measures 6.58:1 against a 4.5 floor" is useful whether or not
 * anything failed, and a panel that is empty in the common case teaches nothing about the one
 * control whose whole purpose is reassurance.
 *
 * The floor turns out to be very nearly unreachable by re-seeding: 4096 sampled brand seeds and
 * 64 brand+accent pairs produced no `contrast_below_floor` at all, because `rampFromSeed` keeps
 * each ramp above its own pair minimums by construction. A failure-only palette panel would
 * therefore be almost always empty, which is the wrong default for the control that exists to
 * answer "is my brand colour legible?". Recorded in `docs/m1/evidence/PLF-04.md` §4.
 */
export function measurePalette(
  draft: FoundationCustomizationCustomizationDraft,
  limit = 6,
): readonly MeasuredPair[] {
  const measured: MeasuredPair[] = [];
  for (const appearance of VALIDATION_APPEARANCES) {
    const { tokens, resolved } = resolveSeeded(draft.theme_id, appearance, draft.seeds);
    for (const audit of auditContrast(tokens, resolved)) {
      measured.push(
        Object.freeze({
          ...audit,
          appearance: `${appearance.mode}/${appearance.contrast}`,
          headroom: audit.measured - audit.required,
        }),
      );
    }
  }
  // Tightest first, and stable within a tie: a table whose rows reshuffle on every keystroke
  // cannot be read, and sorting on a float alone is how that happens.
  return Object.freeze(
    measured
      .slice()
      .sort((a, b) => a.headroom - b.headroom || a.token.localeCompare(b.token))
      .slice(0, limit),
  );
}

/* ------------------------------------------------------------------ contrast attribution */

export interface SeedAttribution {
  /** Findings the editor can point at a single seed for. */
  readonly attributed: readonly FoundationCustomizationValidationFinding[];
  /** Findings no single seed explains — two seeds moving a pair together. */
  readonly unattributed: readonly FoundationCustomizationValidationFinding[];
  /** The seeds implicated in `attributed`, in the draft's own seed order. */
  readonly implicatedRamps: readonly string[];
}

const contrastFindings = (
  findings: readonly FoundationCustomizationValidationFinding[],
): readonly FoundationCustomizationValidationFinding[] =>
  findings.filter((f) => f.code === 'contrast_below_floor');

/**
 * Which of the tenant's own edits a contrast finding is about.
 *
 * The method is an intervention, not a guess. For each seed in the draft the draft is re-validated
 * with *that one seed removed*; a finding that disappears was caused by that seed, because the
 * only thing that changed between the two runs is the seed. Matching on the finding's `detail`
 * string rather than on a token prefix is deliberate — the detail is
 * `"<token> on <against> in <mode>/<contrast>"`, so the same defect appearing in two appearances
 * is two findings and is attributed twice, which is what the editor shows.
 *
 * A finding that survives every single-seed removal is `unattributed`, and the UI says so in
 * words rather than blaming the first seed in the list. Two seeds that individually pass and
 * together fail is a real outcome, and "your brand colour is wrong" would be a confident answer to
 * a question the data does not answer.
 *
 * This can only ever *narrow* the editor's hint. It never touches the verdict, and a failing
 * finding is never dropped: `attributed.length + unattributed.length` equals the number of
 * contrast findings, which is asserted in the tests. Cheap enough to run on every edit — the
 * number of extra validations is the number of seeds, at most the schema's eight.
 */
export function attributeContrast(model: EditorModel, context: EditorContext): SeedAttribution {
  const failing = contrastFindings(model.verdict.findings);
  if (failing.length === 0 || model.draft.seeds.length === 0) {
    return Object.freeze({
      attributed: failing,
      unattributed: Object.freeze([]),
      implicatedRamps: Object.freeze([]),
    });
  }

  const details = new Set(failing.map((f) => f.detail));
  const blamed = new Set<string>();
  for (const seed of model.draft.seeds) {
    const without: FoundationCustomizationCustomizationDraft = Object.freeze({
      ...model.draft,
      seeds: model.draft.seeds.filter((entry) => entry.ramp !== seed.ramp),
    });
    const probe = validateDraft({
      draft: without,
      // The model's own belief about what is live, for the same reason `revalidate` uses it.
      currentRevision: liveRevision(model),
      navigationItems: context.navigationItems,
      now: context.now(),
    });
    const still = new Set(contrastFindings(probe.findings).map((f) => f.detail));
    for (const detail of details) {
      if (still.has(detail)) blamed.add(seed.ramp);
    }
  }

  const attributed: FoundationCustomizationValidationFinding[] = [];
  const unattributed: FoundationCustomizationValidationFinding[] = [];
  for (const finding of failing) {
    if (blamed.size > 0) attributed.push(finding);
    else unattributed.push(finding);
  }
  return Object.freeze({
    attributed: Object.freeze(attributed),
    unattributed: Object.freeze(unattributed),
    implicatedRamps: Object.freeze(
      model.draft.seeds.map((s) => s.ramp).filter((r) => blamed.has(r)),
    ),
  });
}

export { PLATFORM_TOKENS, THEMES };
