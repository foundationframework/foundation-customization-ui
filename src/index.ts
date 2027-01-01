// @ottili/foundation-customization-ui — the customization editor.
//
// The visible surface over `@ottili/foundation-design/customization`: a tenant re-seeds a palette
// and a layout, every edit is measured in all four appearances, and publication is the contract's
// `publish()` and `rollback()` rather than a local flag. What the editor may offer is closed by
// construction — no free CSS, no free script, no way to reach a semantic colour role.
//
// Named exports only. Chapter 14 removes the umbrella re-export, and a wildcard here would
// re-export `vocabulary`'s and `model`'s overlapping names into one namespace a consumer then has
// to disambiguate.

export {
  CustomizationEditor,
  MODULE_ID,
  canPublish,
  isReseedable,
  proposedRevision,
  proposedRollbackId,
} from './editor.js';
export type { CustomizationEditorProps, EditorAccessibility } from './editor.js';

export {
  PreviewPane,
  PREVIEW_LIFETIME_SECONDS,
  previewIsActive,
  usePreviewClock,
} from './preview.js';
export type { PreviewPaneProps } from './preview.js';

export {
  RAMP_OPTIONS,
  RESEEDABLE_RAMPS,
  SEED_HEX_PATTERN,
  SEED_SWATCHES,
  seedSwatchesFor,
  THEME_IDS,
  attributeContrast,
  inheritedSeed,
  isSeedHex,
} from './palette.js';
export type { RampOption, SeedAttribution, Swatch } from './palette.js';

export {
  canPublish as canPublishModel,
  draftDigest,
  findingsByCode,
  initialEditorModel,
  layoutValue,
  liveRevision,
  previewState,
  revalidateDraft,
  reduceEditor,
  startDraft,
} from './model.js';
export type {
  EditableLayoutSlot,
  EditorContext,
  EditorEvent,
  EditorModel,
  EditorPhase,
  PreviewGrant,
  PreviewState,
  PublishRefusalReason,
  RollbackRefusalReason,
} from './model.js';

export {
  CUSTOMIZATION_UI_REFUSALS,
  appliedDigest,
  canApplyPlan,
  initialTransferState,
  plannedDraft,
  reduceTransfer,
} from './transfer.js';
export type {
  TransferAction,
  TransferContext,
  TransferEvent,
  TransferPhase,
  TransferRefusal,
  TransferState,
} from './transfer.js';

export {
  MODULE_ID as TRANSFER_PANEL_MODULE_ID,
  TRANSFER_PANEL_KEYS,
  TransferPanel,
} from './transfer-panel.js';
export type { TransferPanelProps } from './transfer-panel.js';

export { CATALOGUES, DE, EN, FINDING_REASONS, findingReason } from './messages.js';
export type { CustomizationUiMessageKey, FindingCode } from './messages.js';

export { DENSITY_OPTIONS, NAVIGATION_VARIANTS, defaultTopbarSlots } from './vocabulary.js';

export {
  ClosedSelect,
  LockedRamps,
  NavigationOrderField,
  SeedField,
  ThemeSelect,
  TopbarSlotsField,
  UrlField,
  interpolate,
} from './fields.js';
export type { NavigationMove, TopbarSlotChange, Translator } from './fields.js';

// Theme picker for the customization surface (`theme-picker.tsx`).
export { ThemePicker } from './theme-picker.js';
export { ThemeProfileEditor } from './theme-profile-editor.js';
export type { ThemeProfileEditorProps } from './theme-profile-editor.js';
