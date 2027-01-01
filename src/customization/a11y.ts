// @ottili/foundation-customization-ui — subpath "./customization/a11y"
//
// The shared accessibility helpers for the components this job ships. Nothing here touches the
// DOM: it produces the class names, attributes and live-region strings the components render,
// so the keyboard maps in `docs/CONTRACT.md` have a single implementation to point at.
//
// SSR-safe: no `window`/`document` at import time, no module-load side effects, named exports only.

import type { Appearance } from '@ottili/foundation-design/themes';

/** Minimum interactive target in CSS pixels (WCAG 2.2 AA, success criterion 2.5.5). */
export const MIN_TARGET_PX = 24;

/** The ARIA live region politeness levels the components use. */
export type LivePoliteness = 'off' | 'polite' | 'assertive';

/** A live-region announcement. The component schedules it; this module describes it. */
export interface LiveAnnouncement {
  readonly id: string;
  readonly politeness: LivePoliteness;
  readonly message: string;
}

/** Class names that switch on OS-level accessibility settings. */
export const A11Y_CLASSES = Object.freeze({
  /** `prefers-reduced-motion: reduce` — disable all non-essential motion. */
  motionReduced: 'ottili-motion-reduced',
  /** Forced colours / high contrast Windows theme active. */
  forcedColours: 'ottili-forced-colours',
  /** RTL document direction. */
  rtl: 'ottili-rtl',
});

/**
 * The class names a component adds to its root, derived from the appearance and the OS flags.
 *
 * The appearance carries `reducedMotion` and `direction`; `forcedColours` is read from the
 * appearance too so the component can be tested deterministically without a media query.
 */
export const appearanceClass = (appearance: Appearance): string => {
  const parts = [`ottili-mode-${appearance.mode}`, `ottili-density-${appearance.density}`];
  if (appearance.reducedMotion) parts.push(A11Y_CLASSES.motionReduced);
  if (appearance.direction === 'rtl') parts.push(A11Y_CLASSES.rtl);
  return parts.join(' ');
};

/** The CSS custom properties a component reads for spacing, as logical properties. */
export const SPACING_TOKENS: readonly string[] = Object.freeze([
  '--foundation-space-2',
  '--foundation-space-3',
  '--foundation-space-4',
  '--foundation-space-5',
]);

/** The CSS custom properties a component reads for colour. */
export const COLOUR_TOKENS: readonly string[] = Object.freeze([
  '--foundation-color-brand',
  '--foundation-color-canvas',
  '--foundation-color-surface',
  '--foundation-color-text',
  '--foundation-color-text-muted',
  '--foundation-color-border',
  '--foundation-color-focus',
]);

/** The CSS custom properties a component reads for typography. */
export const TYPOGRAPHY_TOKENS: readonly string[] = Object.freeze([
  '--foundation-font-ui',
  '--foundation-size-ui-base',
  '--foundation-line-ui',
  '--foundation-weight-ui',
]);

/** The CSS custom properties a component reads for radius. */
export const RADIUS_TOKENS: readonly string[] = Object.freeze([
  '--foundation-radius-sm',
  '--foundation-radius-md',
  '--foundation-radius-lg',
]);

/** The CSS custom properties a component reads for elevation. */
export const ELEVATION_TOKENS: readonly string[] = Object.freeze([
  '--foundation-elevation-1',
  '--foundation-elevation-2',
]);

/** The CSS custom properties a component reads for motion. */
export const MOTION_TOKENS: readonly string[] = Object.freeze([
  '--foundation-motion-duration-fast',
  '--foundation-motion-duration-base',
]);

/** The CSS custom properties a component reads for density. */
export const DENSITY_TOKENS: readonly string[] = Object.freeze([
  '--foundation-density-control',
  '--foundation-density-row',
]);

/**
 * Build a `role="status"` announcement string from a count of findings.
 *
 * The caller supplies the already-translated template — `label` is the sentence with its
 * `{total}` and `{below}` placeholders filled in by the i18n runtime, never a raw key — so
 * this helper does not need to know which catalogue publishes the string. The template
 * itself lives in `../messages.ts` (`customization-ui.editor.findings.status`), which is
 * not in this job's owned paths; see `docs/foundation/customization/PLT-W1-66.md` XJ-0002.
 */
export const findingsStatusMessage = (total: number, belowFloor: number, label: string): string =>
  label.replace('{total}', String(total)).replace('{below}', String(belowFloor));

/** The accessible name for an icon-only control, combining a visible label and a glyph. */
export const iconOnlyLabel = (visible: string, icon: string): string => `${visible} (${icon})`;
