// @ottili/foundation-customization-ui — closed vocabularies the editor offers.
//
// Each list here is a *closed* set, and each one is copied from the module that enforces it
// rather than from the module that renders it. That direction matters: the validator in
// `@ottili/contracts-core/foundation-customization` refuses `layout_value_rejected` for a density
// outside its list and `topbar_slot_unknown` for a slot outside `TOPBAR_SLOTS`, so a UI list that
// was a superset would let a tenant pick something the platform will refuse, and a UI list that
// was a subset would hide a legal choice. The test asserts equality with the enforcing module, so
// the two cannot drift apart silently.

import {
  REQUIRED_TOPBAR_SLOTS,
  TOPBAR_SLOTS,
} from '@ottili/contracts-core/foundation-customization';

/** `density_default`, as the validator's list. */
export const DENSITY_OPTIONS: readonly string[] = Object.freeze([
  'compact',
  'comfortable',
  'spacious',
]);

/** `navigation_variant`, as the validator's list. */
export const NAVIGATION_VARIANTS: readonly string[] = Object.freeze([
  'default',
  'compact',
  'rail',
  'collapsed',
]);

/**
 * The topbar slots a fresh draft starts with: every slot, which is the only answer that keeps all
 * three required slots in the draft.
 *
 * A draft with no `topbar_slots` entry at all also passes — the rule is about the *value*, and
 * absence is not a value. So this is a presentation default rather than a rule, and it is written
 * as "every slot" so that a future slot added to `TOPBAR_SLOTS` is included by default instead of
 * silently dropped from every new draft.
 */
export const defaultTopbarSlots = (): readonly string[] => Object.freeze([...TOPBAR_SLOTS]);

export { REQUIRED_TOPBAR_SLOTS, TOPBAR_SLOTS };
