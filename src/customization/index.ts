// @ottili/foundation-customization-ui — subpath "./customization"
//
// The W1-66 customization runtime: brand-token editor, theme draft/preview/publish/rollback,
// dashboard layout editor and user preferences. Re-exports the public surface declared in
// `docs/CONTRACT.md`; the internal helpers (`a11y`, `tokens`, `preferences-store`) are not
// re-exported.
//
// SSR-safe: this file imports only modules that are themselves SSR-safe. No `window`/`document`
// at import time, no module-load side effects, named exports only.

export { usePreferences, idleStore, mergePreferences } from './preferences-store.js';
export {
  derivePalette,
  validateSeed,
  seedOptions,
  swatchesForRamp,
  SEED_SWATCHES_CATALOGUE,
  THEME_OPTIONS,
  SEED_INPUT_PATTERN,
  seedsValid,
  defaultSeedFor,
  type BrandSeed,
  type DerivedPalette,
  type DerivePaletteInput,
} from './brand-tokens.js';
export { PREFERENCES_CATALOGUES, type PreferencesMessageKey } from './preferences-messages.js';
export { DEFAULT_PREFERENCES, DEFAULT_LOCALES, DEFAULT_TIMEZONES, type UserPreferences } from './types.js';
