// @ottili/foundation-customization-ui — subpath "./customization/types"
//
// The TypeScript contract for the components this job ships. Every public prop, event, slot,
// ref and design token consumed by BrandTokenEditor, ThemeDraftPreview, DashboardLayoutEditor
// and PreferencesEditor lives here, so the component implementations and the contract document
// in `docs/CONTRACT.md` cannot drift: the document is generated from these types.
//
// SSR-safe: no DOM, no global state, named exports only. React is a peer dependency; the local
// aliases below are structural and compatible with the real types when `@types/react` is present.

/**
 * React's own types are not resolvable in this package today (see docs/gaps/PLT-W1-66.md
 * GAP-0004: `react@19.3.1` ships no `types` field and `@types/react` is not hoisted here).
 * These are the four shapes the components need; they are declared locally so the contract
 * compiles without a React import. A host that has `@types/react` installed gets the real
 * types by passing its own component — the local aliases are structural and compatible.
 */
type ReactNode = unknown;
type ReactElement = unknown;
type Ref<T> = { readonly current: T | null } | ((instance: T | null) => void) | null;
import { THEMES, type Appearance, type ContrastAudit, type ResolvedTheme } from '@ottili/foundation-design/themes';
import type { RampOption, Swatch } from '../palette.js';
import type { BrandSeed, DerivedPalette } from './brand-tokens.js';
import type { PreferencesMessageKey } from './preferences-messages.js';

/* ------------------------------------------------------------------ design tokens */

/** The design-token CSS custom properties a component reads, grouped by category. */
export interface DesignTokenSet {
  readonly colour: readonly string[];
  readonly spacing: readonly string[];
  readonly typography: readonly string[];
  readonly radius: readonly string[];
  readonly elevation: readonly string[];
  readonly motion: readonly string[];
  readonly density: readonly string[];
}

/* ------------------------------------------------------------------ shared */

/** A function that resolves an i18n key to a localized string. Identity when omitted. */
export type Translator = (key: string) => string;

/** A deterministic clock, for tests. Defaults to `() => new Date()`. */
export type Clock = () => Date;

/* ------------------------------------------------------------------ BrandTokenEditor */

export interface BrandTokenEditorProps {
  readonly ramps?: readonly string[];
  readonly themes?: readonly string[];
  readonly draft?: readonly BrandSeed[];
  readonly onSeedChange?: (seeds: readonly BrandSeed[]) => void;
  readonly themeId?: string;
  readonly appearance?: Appearance;
  readonly t?: Translator;
  readonly now?: Clock;
  readonly children?: ReactNode;
  readonly swatchSlot?: (swatch: Swatch) => ReactNode;
  readonly editorRef?: Ref<HTMLElement>;
}

export type BrandTokenSeedEvent = { readonly type: 'seed:change'; readonly seeds: readonly BrandSeed[] };
export type BrandTokenValidateEvent = {
  readonly type: 'seed:validate';
  readonly code: null | 'seed_invalid_hex' | 'seed_unknown_ramp';
};
export type BrandTokenThemeEvent = { readonly type: 'theme:select'; readonly themeId: string };
export type BrandTokenMeasureEvent = { readonly type: 'palette:measure'; readonly palette: DerivedPalette };
export type BrandTokenEvent =
  | BrandTokenSeedEvent
  | BrandTokenValidateEvent
  | BrandTokenThemeEvent
  | BrandTokenMeasureEvent;

/* ------------------------------------------------------------------ ThemeDraftPreview */

export interface ThemeDraftPreviewProps {
  readonly draft: readonly BrandSeed[];
  readonly themeId: string;
  readonly appearance: Appearance;
  readonly navigationItems?: readonly string[];
  readonly t?: Translator;
  readonly now?: Clock;
  readonly children?: ReactNode;
  readonly previewRef?: Ref<HTMLElement>;
}

/* ------------------------------------------------------------------ DashboardLayoutEditor */

export interface DashboardLayoutEditorProps {
  readonly slots: readonly string[];
  readonly layout: Readonly<Record<string, number>>;
  readonly onLayoutChange?: (layout: Readonly<Record<string, number>>) => void;
  readonly onSlotToggle?: (slot: string, visible: boolean) => void;
  readonly t?: Translator;
  readonly children?: ReactNode;
  readonly slotSlot?: (slot: string) => ReactNode;
  readonly layoutRef?: Ref<HTMLElement>;
}

/* ------------------------------------------------------------------ PreferencesEditor */

export interface DensityPreference {
  readonly value: 'compact' | 'comfortable' | 'spacious';
  readonly label: string;
}

export interface PreferenceShortcut {
  readonly key: string;
  readonly modifier: string;
  readonly description: string;
}

export interface UserPreferences {
  readonly themeId: string;
  readonly density: 'compact' | 'comfortable' | 'spacious';
  readonly reducedMotion: boolean;
  readonly highContrast: boolean;
  readonly uiScale: number;
  readonly screenReaderOptimized: boolean;
  readonly locale: string;
  readonly timezone: string;
  readonly shortcuts: readonly PreferenceShortcut[];
}

export interface PreferencesEditorProps {
  readonly preferences: UserPreferences;
  readonly onPreferencesChange?: (preferences: UserPreferences) => void;
  readonly themes?: readonly string[];
  readonly locales?: readonly string[];
  readonly timezones?: readonly string[];
  readonly t?: Translator;
  readonly messageKey?: PreferencesMessageKey;
  readonly children?: ReactNode;
  readonly editorRef?: Ref<HTMLElement>;
}

export interface PreferencesEvent {
  readonly type: 'preferences:change';
  readonly preferences: UserPreferences;
}

/* ------------------------------------------------------------------ usePreferences */

export interface PreferencesStore {
  readonly preferences: UserPreferences;
  readonly set: (patch: Partial<UserPreferences>) => void;
  readonly reset: () => void;
  readonly save: () => void;
  readonly saved: boolean;
  readonly saving: boolean;
  readonly error: null | string;
}

/* ------------------------------------------------------------------ public API re-export */

/** The full public API surface of this job, re-exported from the package index. */
type ComponentType<P> = (props: P) => ReactNode;
export type BrandTokenEditorComponent = ComponentType<BrandTokenEditorProps>;
export type ThemeDraftPreviewComponent = ComponentType<ThemeDraftPreviewProps>;
export type DashboardLayoutEditorComponent = ComponentType<DashboardLayoutEditorProps>;
export type PreferencesEditorComponent = ComponentType<PreferencesEditorProps>;

/**
 * The full public API surface of this job, re-exported from the package index.
 *
 * Kept as a type-level checklist rather than a runtime object: the index re-exports the named
 * members, and this interface asserts they all exist with the signatures above. A consumer
 * that imports `CustomizationPublicApi` gets a compile-time contract, not a value.
 */
export interface CustomizationPublicApi {
  readonly BrandTokenEditor: BrandTokenEditorComponent;
  readonly ThemeDraftPreview: ThemeDraftPreviewComponent;
  readonly DashboardLayoutEditor: DashboardLayoutEditorComponent;
  readonly PreferencesEditor: PreferencesEditorComponent;
  readonly usePreferences: (initial?: Partial<UserPreferences>) => PreferencesStore;
  readonly derivePalette: (input: { readonly themeId: string; readonly seeds: readonly BrandSeed[]; readonly appearance: Appearance }) => DerivedPalette;
  readonly validateSeed: (seed: BrandSeed) => null | 'seed_invalid_hex' | 'seed_unknown_ramp';
  readonly PREFERENCES_CATALOGUES: Readonly<Record<'en' | 'de', Readonly<Record<PreferencesMessageKey, string>>>>;
  readonly DEFAULT_PREFERENCES: UserPreferences;
}

/* ------------------------------------------------------------------ defaults & catalogue */

/** The preferences a tenant who has never chosen anything gets. */
const FIRST_THEME_ID: string = THEMES[0]?.theme_id ?? 'ottili-light';

export const DEFAULT_PREFERENCES: UserPreferences = Object.freeze({
  themeId: FIRST_THEME_ID,
  density: 'comfortable',
  reducedMotion: false,
  highContrast: false,
  uiScale: 100,
  screenReaderOptimized: false,
  locale: 'de',
  timezone: 'Europe/Berlin',
  shortcuts: Object.freeze([]),
});

/** The locales the editor offers when none are supplied. */
export const DEFAULT_LOCALES: readonly string[] = Object.freeze(['de', 'en']);

/** The timezones the editor offers when none are supplied. */
export const DEFAULT_TIMEZONES: readonly string[] = Object.freeze(['Europe/Berlin', 'UTC']);
