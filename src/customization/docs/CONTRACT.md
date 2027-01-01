# PLT-W1-66 — Customization Component Contract (TASK-0002)

Status: **DRAFT** (TASK-0002 of 6 — component contract).
Scope: `packages/foundation-customization-ui/src/customization/**` and consumers.
Authoritative sources: `packages/foundation-customization-ui/src/customization/*.ts`, `packages/foundation-customization-ui/src/palette.ts`, `packages/foundation-customization-ui/src/model.ts`, `@ottili/foundation-design/customization`, `@ottili/foundation-design/themes`.

Every component listed below consumes tokens from `@ottili/foundation-design` only. No product copy, no domain logic. German copy first, English second, identical keys, no hard-coded UI strings.

## 0. Public surface

Named exports re-exported from `packages/foundation-customization-ui/src/index.ts`:

| Export | Module | Kind |
|---|---|---|
| `BrandTokenEditor` | `customization/brand-token-editor.tsx` | component |
| `ThemeDraftPreview` | `customization/theme-draft-preview.tsx` | component |
| `DashboardLayoutEditor` | `customization/dashboard-layout-editor.tsx` | component |
| `PreferencesEditor` | `customization/preferences-editor.tsx` | component |
| `usePreferences` | `customization/preferences-store.ts` | hook |
| `derivePalette` | `customization/brand-tokens.ts` | function |
| `validateSeed` | `customization/brand-tokens.ts` | function |
| `PREFERENCES_CATALOGUES` | `customization/preferences-messages.ts` | data |
| `DEFAULT_PREFERENCES` | `customization/preferences-store.ts` | data |

Internal (not exported): `customization/a11y.ts`, `customization/tokens.ts`,
  `customization/preferences-store.ts` (the hook's defaults live here, but the hook is public).

## 1. Tokens consumed

Each component declares the exact token list it reads. All come from the design token set
(colour, spacing, typography, radius, elevation, motion, density). See `customization/tokens.ts`.

## 2. Accessibility contract (per component)

See per-component sections below. Common rules:

- Minimum interactive target: **24 × 24 px** (WCAG 2.2 AA, success criterion 2.5.5).
- Keyboard-only operation; visible focus indicator on every interactive element.
- WAI-ARIA Authoring Practices 1.2 patterns (dialog, menu, grid, tab, combobox, …); every
  interactive role carries the documented keyboard map in its contract section.
- Icon-only controls carry an accessible name (`aria-label` or `title`), never `aria-hidden` alone.
- Live regions for status announcements (`role="status"` / `aria-live="polite"`).
- `prefers-reduced-motion`: no motion animation when the OS flag is set.
- Forced colours / high contrast: no background-image, no colour-only encoding, logical CSS
  (`margin-inline-start`, `padding-block`, `grid-template-columns`).
- RTL-safe: all spacing uses logical properties.
- SSR-safe: no `window`/`document` at import time; no module-load side effects.

## 3. Internationalisation

No hard-coded strings. Every user-facing string goes through the i18n runtime or a prop.
Number, date and currency formatting uses `Intl` with the active locale.

## 4. Versioning

Public API = the named exports above. Breaking changes require a changeset entry
(`docs/changesets/`) and a major bump. Internal helpers may change without notice.

## 5. BrandTokenEditor

Re-exports: `BrandTokenEditor` from `customization/brand-token-editor.tsx`.

### 5.1 Props

```ts
interface BrandTokenEditorProps {
  /** The ramps the tenant may re-seed. Defaults to `RESEEDABLE_RAMPS`. */
  readonly ramps?: readonly string[];
  /** The themes the editor may offer. Defaults to `THEME_OPTIONS`. */
  readonly themes?: readonly string[];
  /** The draft currently being edited. */
  readonly draft: readonly BrandSeed[];
  /** Called on every seed change. Controlled usage. */
  readonly onSeedChange?: (seeds: readonly BrandSeed[]) => void;
  /** Optional controlled value for the active theme. */
  readonly themeId?: string;
  /** Optional controlled value for the active appearance. */
  readonly appearance?: Appearance;
  /** Optional i18n override. */
  readonly t?: (key: string) => string;
  /** Test-only: deterministic clock. */
  readonly now?: () => Date;
}
```

Defaults: `ramps` = `RESEEDABLE_RAMPS`, `themes` = `THEME_OPTIONS`, `draft` = `[]`,
`onSeedChange` = no-op, `themeId` = first theme, `appearance` = `DEFAULT_APPEARANCE`,
`t` = identity, `now` = `() => new Date()`.

### 5.2 Controlled / uncontrolled

- Controlled: pass `draft` + `onSeedChange`.
- Uncontrolled: pass only `onSeedChange` (or nothing); internal state holds the seeds.

### 5.3 Events

| Event | When | Payload |
|---|---|---|
| `seed:change` | A seed is added, removed or recoloured | `readonly BrandSeed[]` |
| `seed:validate` | The form re-validates after a change | `null \| 'seed_invalid_hex' \| 'seed_unknown_ramp'` |
| `theme:select` | The tenant picks a theme | `string` |
| `palette:measure` | The derived palette is measured | `DerivedPalette` |

### 5.4 Slots / composition

- `children` — optional footer slot for publish/reset actions.
- `swatchSlot` — optional render prop `(swatch: Swatch) => ReactNode` for custom swatch tiles.

### 5.5 Refs

- `editorRef` — points to the editor's root `<section>` element.

### 5.6 Polymorphism

`ramps` accepts a subset of `RESEEDABLE_RAMPS`; unknown ramps are silently dropped.

### 5.7 Tokens consumed

Colour: `--foundation-color-brand`, `--foundation-color-canvas`, `--foundation-color-surface`,
`--foundation-color-text`, `--foundation-color-border`.
Spacing: `--foundation-space-2`, `--foundation-space-3`, `--foundation-space-4`.
Typography: `--foundation-font-ui`, `--foundation-size-ui-base`, `--foundation-line-ui`.
Radius: `--foundation-radius-sm`, `--foundation-radius-md`.
Elevation: `--foundation-elevation-1`.
Motion: `--foundation-motion-duration-fast`.
Density: `--foundation-density-control`.

### 5.8 Keyboard map

| Key | Action |
|---|---|
| `Tab` | Moves focus to the next seed swatch, then the hex field, then the theme select, then the footer. |
| `Shift+Tab` | Reverse order. |
| `Enter` / `Space` | Activates a swatch tile (copies its hex into the field). |
| `ArrowDown` / `ArrowUp` on the theme select | Opens the listbox; moves the active option. |
| `Escape` | Closes the listbox; reverts an in-progress hex edit. |
| `Delete` / `Backspace` on a selected seed chip | Removes the seed. |

### 5.9 States

- `empty` — no seeds yet; the picker shows the catalogue swatches.
- `draft` — one or more seeds; the palette is measured live.
- `invalid` — the hex field holds an invalid value; the field is flagged and the measure is not re-run.
- `measured` — the derived palette is available and the floor verdict is shown.

### 5.10 Live regions

- `role="status"` announces "N findings, X below the floor" when the measurement lands.
- `role="alert"` announces a validation error inline.

### 5.11 Minimum targets

Every swatch tile and every control is at least 24 × 24 px.

### 5.12 Forced colours / reduced motion

Under forced colours, swatches render as solid squares with `border` only — no gradient.
Under reduced motion, the palette re-measure is instant, no fade-in.

### 5.13 RTL

All spacing uses `margin-inline-start`, `padding-block`, `grid-auto-flow`.

## 6. ThemeDraftPreview

Re-exports: `ThemeDraftPreview` from `customization/theme-draft-preview.tsx`.

### 6.1 Props

```ts
interface ThemeDraftPreviewProps {
  /** The draft to render. */
  readonly draft: readonly BrandSeed[];
  /** The theme id to resolve under. */
  readonly themeId: string;
  /** The appearance to render in. */
  readonly appearance: Appearance;
  /** Optional: a list of navigation item titles for the chrome. */
  readonly navigationItems?: readonly string[];
  /** Optional i18n override. */
  readonly t?: (key: string) => string;
  /** Test-only: deterministic clock. */
  readonly now?: () => Date;
}
```

Defaults: `navigationItems` = `[]`, `t` = identity, `now` = `() => new Date()`.

### 6.2 Controlled / uncontrolled

Fully controlled: the component never edits the draft.

### 6.3 Events

None. This is a read-only surface.

### 6.4 Slots / composition

- `children` — optional overlay rendered on top of the chrome.

### 6.5 Refs

- `previewRef` — points to the root `<article>` element.

### 6.6 Polymorphism

`navigationItems` may be empty; the chrome then renders a minimal topbar.

### 6.7 Tokens consumed

Colour: every ramp token the theme resolves to.
Spacing: `--foundation-space-3`, `--foundation-space-4`.
Typography: `--foundation-font-ui`, `--foundation-size-ui-base`.
Radius: `--foundation-radius-sm`.
Elevation: `--foundation-elevation-1`.
Motion: none (static preview).

### 6.8 Keyboard map

None. The preview is not interactive.

### 6.9 States

- `loading` — the draft is resolving.
- `ready` — the resolved theme is rendered.
- `error` — resolution threw; the catch is shown.

### 6.10 Live regions

`role="status"` announces "Preview updated" when the resolved theme lands.

### 6.11 Minimum targets

None (non-interactive).

### 6.12 Forced colours / reduced motion

Under forced colours, the preview renders with `forced-colours` overrides applied.
Under reduced motion, no transition.

### 6.13 RTL

Logical properties throughout.

## 7. DashboardLayoutEditor

Re-exports: `DashboardLayoutEditor` from `customization/dashboard-layout-editor.tsx`.

### 7.1 Props

```ts
interface DashboardLayoutEditorProps {
  /** Slot ids the tenant may arrange. */
  readonly slots: readonly string[];
  /** The current layout, slot id -> position. */
  readonly layout: Readonly<Record<string, number>>;
  /** Called when the layout changes. */
  readonly onLayoutChange?: (layout: Readonly<Record<string, number>>) => void;
  /** Optional i18n override. */
  readonly t?: (key: string) => string;
}
```

Defaults: `onLayoutChange` = no-op, `t` = identity.

### 7.2 Controlled / uncontrolled

- Controlled: pass `layout` + `onLayoutChange`.
- Uncontrolled: pass only `onLayoutChange`; internal state holds the layout.

### 7.3 Events

| Event | When | Payload |
|---|---|---|
| `layout:change` | A slot moves | `Readonly<Record<string, number>>` |
| `slot:toggle` | A slot is shown or hidden | `{ slot: string; visible: boolean }` |

### 7.4 Slots / composition

- `slotSlot` — optional render prop `(slot: string) => ReactNode` for custom slot headers.

### 7.5 Refs

- `layoutRef` — points to the root `<section>`.

### 7.6 Polymorphism

`slots` may be any string set; unknown slots are ignored.

### 7.7 Tokens consumed

Colour: `--foundation-color-surface`, `--foundation-color-border`, `--foundation-color-text`.
Spacing: `--foundation-space-3`, `--foundation-space-4`.
Typography: `--foundation-font-ui`, `--foundation-size-ui-base`.
Radius: `--foundation-radius-sm`.
Elevation: `--foundation-elevation-1`.
Motion: `--foundation-motion-duration-fast`.

### 7.8 Keyboard map

| Key | Action |
|---|---|
| `Tab` | Moves focus between slot handles. |
| `Shift+Tab` | Reverse. |
| `ArrowUp` / `ArrowDown` | Moves the focused slot up or down one rank. |
| `Enter` / `Space` | Toggles the slot's visibility. |
| `Delete` | Removes the slot from the layout. |

### 7.9 States

- `empty` — no slots.
- `arranged` — slots are placed.
- `dragging` — a slot is being moved (mouse or keyboard).

### 7.10 Live regions

`role="status"` announces "Slot moved" on each move.

### 7.11 Minimum targets

Every handle is at least 24 × 24 px.

### 7.12 Forced colours / reduced motion

Under forced colours, handles are solid outlines.
Under reduced motion, the move animation is instant.

### 7.13 RTL

Logical properties throughout.

## 8. PreferencesEditor

Re-exports: `PreferencesEditor` from `customization/preferences-editor.tsx`.

### 8.1 Props

```ts
interface PreferencesEditorProps {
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
```

Defaults: `themes` = `THEME_OPTIONS`, `locales` = `['de', 'en']`,
`timezones` = `['Europe/Berlin', 'UTC']`, `onPreferencesChange` = no-op,
`t` = identity, `messageKey` = `'preferences.title'`.

### 8.2 Controlled / uncontrolled

- Controlled: pass `preferences` + `onPreferencesChange`.
- Uncontrolled: pass only `onPreferencesChange`; internal state holds the preferences.

### 8.3 Events

| Event | When | Payload |
|---|---|---|
| `preferences:change` | Any field changes | `UserPreferences` |

### 8.4 Slots / composition

- `children` — optional footer slot for reset/save actions.

### 8.5 Refs

- `editorRef` — points to the root `<section>`.

### 8.6 Polymorphism

`themes`, `locales` and `timezones` accept subsets; unknown values are dropped.

### 8.7 Tokens consumed

Colour: `--foundation-color-surface`, `--foundation-color-text`, `--foundation-color-border`.
Spacing: `--foundation-space-3`, `--foundation-space-4`.
Typography: `--foundation-font-ui`, `--foundation-size-ui-base`.
Radius: `--foundation-radius-sm`.
Elevation: `--foundation-elevation-1`.
Motion: `--foundation-motion-duration-fast`.
Density: `--foundation-density-control`.

### 8.8 Keyboard map

| Key | Action |
|---|---|
| `Tab` | Moves focus through theme select, density segmented control, reduced-motion toggle, high-contrast toggle, ui-scale slider, locale select, timezone select, shortcuts list, then the footer. |
| `Shift+Tab` | Reverse. |
| `ArrowDown` / `ArrowUp` on a select | Opens the listbox; moves the active option. |
| `Escape` | Closes the listbox. |
| `Enter` / `Space` | Toggles a checkbox; activates a segmented-control option. |
| `Delete` / `Backspace` in the shortcuts list | Removes the focused shortcut. |

### 8.9 States

- `idle` — no unsaved changes.
- `dirty` — unsaved changes; the save button is enabled.
- `saving` — `save()` is in flight; the save button is disabled and a live region announces.
- `saved` — the last save succeeded; a live region announces.
- `error` — the last save failed; the error is shown inline.

### 8.10 Live regions

- `role="status"` announces "Saving…" / "Saved." / "Save failed." via the
  `preferences.status.*` keys in `preferences-messages.ts`.

### 8.11 Minimum targets

Every control is at least 24 × 24 px.

### 8.12 Forced colours / reduced motion

Under forced colours, toggles render as solid outlines.
Under reduced motion, the save transition is instant.

### 8.13 RTL

Logical properties throughout.

## 9. usePreferences (hook)

Re-exports: `usePreferences` from `customization/preferences-store.ts`.

### 9.1 Signature

```ts
function usePreferences(initial?: Partial<UserPreferences>): PreferencesStore;
```

### 9.2 Controlled / uncontrolled

Pass `initial` for uncontrolled usage (the hook holds the state). For controlled usage,
call `set` with a full `UserPreferences` and read `preferences` back — the hook is the
single place that merges a partial patch over `DEFAULT_PREFERENCES`.

### 9.3 Events

| Event | When | Payload |
|---|---|---|
| `set` | Any field changes | `Partial<UserPreferences>` merged over the current state |
| `reset` | The tenant confirms reset | `DEFAULT_PREFERENCES` |
| `save` | The tenant confirms save | `UserPreferences` |

### 9.4 States

- `saving: boolean` — `true` while `save()` is in flight.
- `saved: boolean` — `true` after a successful save, cleared on the next edit.
- `error: null | string` — set to a machine code on failure, cleared on the next edit.

### 9.5 SSR-safe

The hook is a no-op outside a React render: it returns `DEFAULT_PREFERENCES` and no-op
functions, so a server that imports it never allocates state.
