// @ottili/foundation-customization-ui — subpath "./customization/tokens"
//
// The design-token map each component reads, grouped by category. Every token here is a CSS
// custom property on `@ottili/foundation-design`; this module is the list so a component can
// declare "I consume these" and a reviewer can check it against the design system without
// opening the component.
//
// SSR-safe: no DOM, no global state, named exports only.

import {
  COLOUR_TOKENS,
  DENSITY_TOKENS,
  ELEVATION_TOKENS,
  MOTION_TOKENS,
  RADIUS_TOKENS,
  SPACING_TOKENS,
  TYPOGRAPHY_TOKENS,
} from './a11y.js';

/** The complete token set consumed by the BrandTokenEditor. */
export const BRAND_TOKEN_EDITOR_TOKENS = Object.freeze({
  colour: Object.freeze([...COLOUR_TOKENS]),
  spacing: Object.freeze([...SPACING_TOKENS]),
  typography: Object.freeze([...TYPOGRAPHY_TOKENS]),
  radius: Object.freeze([...RADIUS_TOKENS]),
  elevation: Object.freeze([...ELEVATION_TOKENS]),
  motion: Object.freeze([...MOTION_TOKENS]),
  density: Object.freeze([...DENSITY_TOKENS]),
});

/** The complete token set consumed by the ThemeDraftPreview. */
export const THEME_DRAFT_PREVIEW_TOKENS = Object.freeze({
  colour: Object.freeze([...COLOUR_TOKENS]),
  spacing: Object.freeze(['--foundation-space-3', '--foundation-space-4']),
  typography: Object.freeze([...TYPOGRAPHY_TOKENS]),
  radius: Object.freeze(['--foundation-radius-sm']),
  elevation: Object.freeze([...ELEVATION_TOKENS]),
  motion: Object.freeze([]),
  density: Object.freeze([...DENSITY_TOKENS]),
});

/** The complete token set consumed by the DashboardLayoutEditor. */
export const DASHBOARD_LAYOUT_EDITOR_TOKENS = Object.freeze({
  colour: Object.freeze([...COLOUR_TOKENS]),
  spacing: Object.freeze([...SPACING_TOKENS]),
  typography: Object.freeze([...TYPOGRAPHY_TOKENS]),
  radius: Object.freeze([...RADIUS_TOKENS]),
  elevation: Object.freeze([...ELEVATION_TOKENS]),
  motion: Object.freeze([...MOTION_TOKENS]),
  density: Object.freeze([...DENSITY_TOKENS]),
});

/** The complete token set consumed by the PreferencesEditor. */
export const PREFERENCES_EDITOR_TOKENS = Object.freeze({
  colour: Object.freeze([...COLOUR_TOKENS]),
  spacing: Object.freeze([...SPACING_TOKENS]),
  typography: Object.freeze([...TYPOGRAPHY_TOKENS]),
  radius: Object.freeze([...RADIUS_TOKENS]),
  elevation: Object.freeze([...ELEVATION_TOKENS]),
  motion: Object.freeze([...MOTION_TOKENS]),
  density: Object.freeze([...DENSITY_TOKENS]),
});
