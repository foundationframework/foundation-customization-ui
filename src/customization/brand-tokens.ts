// @ottili/foundation-customization-ui — subpath "./customization/brand-tokens"
//
// The brand-token editor model: a seed colour becomes a derived palette.
//
// A seed is one ramp plus one `#rrggbb`, and a palette is twenty tokens. This module is the half
// that turns the one into the other and *measures* the result, so the editor can show a tenant
// not just "your colour" but "your colour, and here is what it costs at 4.5:1 in dark mode". The
// measurement itself lives in `@ottili/foundation-design/themes` (`auditContrast`); what lives
// here is the editor-shaped wrapper: the seed a tenant actually picks, the ramp it maps to, and
// the swatches offered beside it.
//
// SSR-safe: no DOM, no global state, named exports only.

import {
  RAMP_OPTIONS,
  SEED_HEX_PATTERN,
  SEED_SWATCHES,
  THEME_IDS,
  inheritedSeed,
  isSeedHex,
  seedSwatchesFor,
  type RampOption,
  type Swatch,
} from '../palette.js';
import {
  auditContrast,
  resolveSeeded,
  THEMES,
  type Appearance,
  type ContrastAudit,
  type ResolvedTheme,
} from '@ottili/foundation-design/themes';

/** One seed as the contract spells it: a ramp name and the hex it overrides. */
export interface BrandSeed {
  readonly ramp: string;
  readonly seed_srgb: string;
}

/** The result of deriving a palette from one or more seeds. */
export interface DerivedPalette {
  readonly themeId: string;
  readonly appearance: Appearance;
  readonly seeds: readonly BrandSeed[];
  readonly resolved: ResolvedTheme;
  /** Every contrast pair the floor measured, in the order `auditContrast` returns them. */
  readonly audits: readonly ContrastAudit[];
  /** True when no measured pair falls below its required ratio. */
  readonly passesFloor: boolean;
}

/** Input to `derivePalette`. */
export interface DerivePaletteInput {
  readonly themeId: string;
  readonly seeds: readonly BrandSeed[];
  readonly appearance: Appearance;
}

/**
 * Validate one seed against the hex pattern the editor accepts and the ramps the catalogue
 * publishes.
 *
 * Returns `null` when valid, or a machine-readable code when not. The code is what the form
 * renders, so a new rejection reason is a new key in `i18n.ts` — never a free-form sentence.
 */
export function validateSeed(seed: BrandSeed): null | 'seed_invalid_hex' | 'seed_unknown_ramp' {
  if (!isSeedHex(seed.seed_srgb)) return 'seed_invalid_hex';
  if (!RAMP_OPTIONS.some((r) => r.ramp === seed.ramp)) return 'seed_unknown_ramp';
  return null;
}

/**
 * Derive the palette a draft would produce under one appearance.
 *
 * Throws `RangeError` on an unknown theme or seed, never returns a partial palette: a caller
 * that catches and renders the catch as a valid state would show a tenant an unmeasured colour.
 * The throw is the signal; the caller's job is to surface it, not to swallow it.
 */
export function derivePalette(input: DerivePaletteInput): DerivedPalette {
  const theme = THEMES.find((t) => t.theme_id === input.themeId);
  if (theme === undefined) {
    throw new RangeError(`unknown theme_id: ${input.themeId}`);
  }
  const { tokens, resolved } = resolveSeeded(
    input.themeId,
    input.appearance,
    input.seeds.map((s) => ({ ramp: s.ramp, seed_srgb: s.seed_srgb })),
  );
  const audits = auditContrast(tokens, resolved);
  const passesFloor = audits.length > 0 && audits.every((audit) => audit.passes);
  return Object.freeze({
    themeId: input.themeId,
    appearance: Object.freeze({ ...input.appearance }),
    seeds: Object.freeze([...input.seeds]),
    resolved,
    audits: Object.freeze(audits),
    passesFloor,
  });
}

/** The ramps the design catalogue publishes, editable or not. */
export function seedOptions(): readonly RampOption[] {
  return Object.freeze([...RAMP_OPTIONS]);
}

/** The swatches offered next to one ramp, its own seed first. */
export function swatchesForRamp(ramp: string): readonly Swatch[] {
  return seedSwatchesFor(ramp);
}

/** The catalogue's own swatches, for the picker. */
export const SEED_SWATCHES_CATALOGUE: readonly Swatch[] = Object.freeze([...SEED_SWATCHES]);

/** The themes the editor may offer. */
export const THEME_OPTIONS: readonly string[] = Object.freeze([...THEME_IDS]);

/** `true` when every seed in the set is valid and belongs to a known ramp. */
export function seedsValid(seeds: readonly BrandSeed[]): boolean {
  return seeds.length > 0 && seeds.every((seed) => validateSeed(seed) === null);
}

/** The hex pattern the seed field renders into the DOM, for `input`/`aria-describedby`. */
export const SEED_INPUT_PATTERN: string = SEED_HEX_PATTERN.source;

/** The seed a tenant has not yet overridden, i.e. the catalogue default for this ramp. */
export function defaultSeedFor(themeId: string, ramp: string): BrandSeed | null {
  const seed_srgb = inheritedSeed(themeId, ramp);
  if (seed_srgb === null) return null;
  return Object.freeze({ ramp, seed_srgb });
}
