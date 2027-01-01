// @ottili/foundation-customization-ui — the editor's controls.
//
// Native elements, styled by this package's own tokens-only stylesheet.
//
// Ported from `foundation-2.1 foundation-customization-ui/src/fields.tsx`, whose own header made
// the same "closed by construction" claim. Four of its mechanisms did not survive the port, and
// the first is the reason this file uses `<input>` and `<select>` rather than Foundation's:
//
//   0. **`@ottili/foundation-ui`'s `TextInput`, `Select` and `Checkbox` are presentational.** They
//      render `defaultValue` / `defaultChecked` and take no `onChange` at all — ADR-0021 puts
//      keyboard and state behaviour in the global behaviour system, not in the component. A form
//      cannot be built on them. An earlier draft of this file did exactly that and would have
//      compiled, rendered, and silently ignored every keystroke. `Button` is the exception: it
//      does take `onClick`, and it is used for the two actions.
//   1. The swatch picker was a `<div role="listbox">` of `<button role="option">` with no
//      arrow-key handling, no roving tabindex and no `aria-activedescendant` — a listbox to a
//      screen reader and a pile of buttons to everyone else. Here a swatch is a **native** radio
//      inside a `<fieldset>`, so the group semantics, the arrow keys, the single tab stop and the
//      checked state are the platform's. The input is clipped, never `display: none`, because a
//      display-none input is out of the accessibility tree *and* out of the tab order.
//   2. The hex field committed whatever was typed and let the validator complain afterwards. The
//      seed is contract-typed (`^#[0-9a-f]{6}$`), so an unparseable value in a draft is a draft
//      the platform cannot store. The typed value stays in local state, is reported inline with
//      `role="alert"`, and never becomes a seed.
//   3. The URL fields are deliberately *not* guarded locally. A layout value is an unconstrained
//      string in the schema, so any text is a legal draft and the scheme decision belongs to the
//      platform. `url_scheme_rejected` is rendered where it happens rather than pre-empted in a
//      text field, which is the only way the tenant learns the rule.
//   4. Nothing here accepts CSS, script or a token name: no `textarea`, no `contentEditable`, no
//      `dangerouslySetInnerHTML`, and the one place a colour is written is a CSS custom property
//      carrying a value `SEED_HEX_PATTERN` already matched. There is no path from a typed string
//      to a style string.

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Glyph } from '@ottili/foundation-ui';
import {
  REQUIRED_TOPBAR_SLOTS,
  TOPBAR_SLOTS,
  isProtectedNavigationId,
} from '@ottili/contracts-core/foundation-customization';
import type { CustomizationUiMessageKey } from './messages.js';
import { SEED_HEX_PATTERN, type RampOption, type Swatch } from './palette.js';

export type Translator = (
  key: string,
  values?: Readonly<Record<string, string | number>>,
) => string;

/** Join described-by targets, dropping empties so no attribute ends in a stray space. */
export function describedIds(...groups: (string | undefined)[]): string | undefined {
  const ids = groups.flatMap((group) => (group ?? '').split(' ')).filter((id) => id.length > 0);
  return ids.length === 0 ? undefined : ids.join(' ');
}

/** Interpolate `{name}` placeholders, because the catalogue is a plain string map. */
export function interpolate(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in values ? String(values[key]) : whole,
  );
}

/** A `<label>` bound to a control, plus optional help and an alert for the error. */
export function Labelled(props: {
  readonly id: string;
  readonly label: string;
  readonly children: (describedBy: string | undefined) => ReactNode;
  readonly help?: string;
  readonly error?: string;
}): ReactElement {
  const helpId = props.help === undefined ? undefined : `${props.id}-help`;
  const errorId = props.error === undefined ? undefined : `${props.id}-error`;
  const describedBy =
    [helpId, errorId].filter((v): v is string => v !== undefined).join(' ') || undefined;
  return (
    <div className="cui-field" data-cui-field={props.id}>
      <label className="cui-field__label" htmlFor={props.id}>
        {props.label}
      </label>
      {props.help === undefined ? null : (
        <p className="cui-field__help" id={helpId}>
          {props.help}
        </p>
      )}
      {props.children(describedBy)}
      {props.error === undefined ? null : (
        <p className="cui-field__error" id={errorId} role="alert" data-cui-error={props.id}>
          {props.error}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------- the seed field */

/**
 * The hex seed for one ramp, with a swatch picker beside it.
 *
 * `draftValue` is what the draft holds; `inherited` is what the base theme resolves to when the
 * draft says nothing, shown so "we did not change this" is visible rather than inferred from an
 * empty field.
 */
export function SeedField(props: {
  readonly translate: Translator;
  readonly ramp: string;
  readonly draftValue: string | null;
  readonly inherited: string | null;
  readonly swatches: readonly Swatch[];
  readonly onCommit: (seedSrgb: string) => void;
  readonly contrast: ReactNode;
  readonly describedBy?: string;
}): ReactElement {
  const fieldId = `cui-seed-${props.ramp}`;
  const helpId = `${fieldId}-help`;
  const [typed, setTyped] = useState(props.draftValue ?? '');
  // The last value the draft accepted, so a rollback or a discard is not overwritten by a buffer
  // the user is still looking at.
  const committed = useRef<string | null>(props.draftValue);
  useEffect(() => {
    if (committed.current !== props.draftValue) {
      committed.current = props.draftValue;
      setTyped(props.draftValue ?? '');
    }
  }, [props.draftValue]);

  const unparseable = typed !== '' && !SEED_HEX_PATTERN.test(typed);
  // Only the caller's own target is added: `Labelled` already put the help (and the error) id in
  // `describedBy`, and repeating it produced `aria-describedby="x x"`, which a screen reader
  // announces twice.
  const described = [props.describedBy].filter((v): v is string => v !== undefined).join(' ');

  return (
    // An `<li>`, because these rows sit inside the palette's `<ul>` alongside the locked ramps.
    // A `<div>` there is invalid HTML, and the browser's parser closes the list — which shows up
    // as the locked ramps escaping the list rather than as a validation error.
    <li className="cui-ramp" data-cui-ramp={props.ramp} data-cui-reseedable="true">
      <Labelled
        id={fieldId}
        label={`${props.ramp} — ${props.translate('customization-ui.field.seed')}`}
        help={props.translate('customization-ui.field.seed.help')}
        {...(unparseable ? { error: props.translate('customization-ui.seed.invalid') } : {})}
      >
        {(fieldDescribedBy) => (
          <input
            className="cui-input"
            id={fieldId}
            type="text"
            value={typed}
            spellCheck={false}
            autoComplete="off"
            inputMode="text"
            aria-invalid={unparseable ? 'true' : undefined}
            aria-describedby={describedIds(fieldDescribedBy, described)}
            data-cui-seed-input={props.ramp}
            onChange={(event) => {
              const next = event.target.value;
              setTyped(next);
              if (SEED_HEX_PATTERN.test(next)) {
                committed.current = next;
                props.onCommit(next);
              }
            }}
          />
        )}
      </Labelled>
      <fieldset className="cui-swatches" data-cui-swatches={props.ramp}>
        <legend className="cui-visually-hidden">
          {interpolate(props.translate('customization-ui.swatch.choose'), {
            name: props.ramp,
          })}
        </legend>
        {props.swatches.map((swatch, index) => {
          // Indexed, not hashed from the value: `PLATFORM_SEEDS` carries the same hex for
          // several ramps (`#4f46e5` is both `brand` and `viz`), and two elements with the same
          // `id` break the `<label for>` that names them — an accessibility failure that renders
          // perfectly and is invisible in a screenshot.
          const swatchId = `${fieldId}-swatch-${index}`;
          return (
            <span className="cui-swatch" key={swatch.value}>
              <input
                className="cui-swatch__input"
                type="radio"
                id={swatchId}
                name={`${fieldId}-group`}
                checked={props.draftValue === swatch.value}
                aria-label={interpolate(props.translate('customization-ui.swatch.choose'), {
                  name: `${swatch.label} ${swatch.value}`,
                })}
                data-cui-swatch={swatch.value}
                onChange={() => {
                  committed.current = swatch.value;
                  setTyped(swatch.value);
                  props.onCommit(swatch.value);
                }}
              />
              <label
                className="cui-swatch__label"
                htmlFor={swatchId}
                style={{ '--cui-swatch-colour': swatch.value } as CSSProperties}
              >
                <span className="cui-swatch__chip" aria-hidden="true" />
                <span className="cui-swatch__text">{swatch.value}</span>
              </label>
            </span>
          );
        })}
      </fieldset>
      <p className="cui-ramp__reason" data-cui-seed-state={props.ramp}>
        {props.draftValue === null
          ? props.inherited === null
            ? props.translate('customization-ui.seed.untouched')
            : `${props.translate('customization-ui.seed.untouched')} — ${props.inherited}`
          : props.draftValue}
      </p>
      <div className="cui-contrast" data-cui-contrast={props.ramp}>
        {props.contrast}
      </div>
    </li>
  );
}

/* ---------------------------------------------------------------------- a locked ramp row */

/**
 * The ramps a draft may not re-seed, shown rather than hidden.
 *
 * One `<details>` disclosure, not thirteen rows. Two earlier shapes were tried and both were
 * wrong: hiding the ramps makes the rule invisible, which is one a future pass re-opens by
 * "helpfully" exposing them; and a disabled checkbox per ramp is a *fake control* — a checkbox
 * says "toggle this", renders as a large empty box when disabled, and costs thirteen screens of
 * vertical space to state a fact that never changes. A disclosure says "here they are, and here is
 * why", costs one line, and is still there for whoever goes looking.
 */
export function LockedRamps(props: {
  readonly translate: Translator;
  readonly ramps: readonly RampOption[];
}): ReactElement | null {
  if (props.ramps.length === 0) return null;
  return (
    <li className="cui-locked" data-cui-locked-group={String(props.ramps.length)}>
      <details className="cui-locked__details">
        <summary className="cui-locked__summary">
          {interpolate(props.translate('customization-ui.ramp.lockedCount'), {
            count: props.ramps.length,
          })}
        </summary>
        <ul className="cui-ramp-list">
          {props.ramps.map((ramp) => (
            <li
              className="cui-ramp cui-ramp--impaired"
              key={ramp.ramp}
              data-cui-ramp={ramp.ramp}
              data-cui-locked="true"
            >
              <p className="cui-navigation__id">
                {`${ramp.ramp} — ${props.translate('customization-ui.ramp.locked')}`}
              </p>
              <p className="cui-ramp__reason" data-cui-locked-reason={ramp.ramp}>
                {ramp.reason}
              </p>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

/* ------------------------------------------------------------------- the closed selects */

export function ThemeSelect(props: {
  readonly translate: Translator;
  readonly themeIds: readonly string[];
  readonly value: string;
  readonly onChange: (themeId: string) => void;
}): ReactElement {
  const id = 'cui-theme';
  return (
    <Labelled id={id} label={props.translate('customization-ui.field.theme')}>
      {(describedBy) => (
        <select
          className="cui-select"
          id={id}
          value={props.value}
          aria-describedby={describedBy}
          data-cui-theme
          onChange={(event) => props.onChange(event.target.value)}
        >
          {props.themeIds.map((themeId) => (
            <option key={themeId} value={themeId}>
              {props.translate(`foundation.theme.${themeId}`)}
            </option>
          ))}
        </select>
      )}
    </Labelled>
  );
}

export function ClosedSelect(props: {
  readonly translate: Translator;
  readonly labelKey: CustomizationUiMessageKey;
  readonly slot: string;
  readonly value: string;
  readonly options: readonly string[];
  readonly onChange: (value: string) => void;
}): ReactElement {
  const id = `cui-${props.slot.replace(/_/g, '-')}`;
  return (
    <Labelled id={id} label={props.translate(props.labelKey)}>
      {(describedBy) => (
        <select
          className="cui-select"
          id={id}
          value={props.value}
          aria-describedby={describedBy}
          data-cui-slot={props.slot}
          onChange={(event) => props.onChange(event.target.value)}
        >
          {props.options.map((option) => (
            <option key={option} value={option}>
              {props.translate(`customization-ui.option.${option}`)}
            </option>
          ))}
        </select>
      )}
    </Labelled>
  );
}

/** A free-typed https URL. Local validation is deliberately absent — see the header. */
export function UrlField(props: {
  readonly translate: Translator;
  readonly labelKey: CustomizationUiMessageKey;
  readonly slot: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const id = `cui-${props.slot.replace(/_/g, '-')}`;
  return (
    <Labelled id={id} label={props.translate(props.labelKey)}>
      {(describedBy) => (
        <input
          className="cui-input"
          id={id}
          type="url"
          value={props.value}
          spellCheck={false}
          autoComplete="off"
          aria-describedby={describedBy}
          data-cui-slot={props.slot}
          onChange={(event) => props.onChange(event.target.value)}
        />
      )}
    </Labelled>
  );
}

/* ------------------------------------------------------------------- navigation ordering */

export interface NavigationMove {
  readonly id: string;
  readonly toIndex: number;
}

/**
 * The navigation reorder list.
 *
 * Move-up and move-down **buttons**, never drag. Drag-and-drop reordering is unusable with a
 * keyboard and unusable with a screen reader unless a great deal of focus management is added on
 * top, and the platform already decided that: two native buttons per row is the whole feature, it
 * works with a switch device, and the resulting announcement is a live region a caller fills in.
 *
 * The protected entries are annotated in place with the reason from the contract, so a tenant
 * learns that `console.legal.processing` is not theirs to move out of the way *before* moving it,
 * not from a finding after the fact. They are not disabled: reordering a protected entry is
 * allowed, hiding it is not, and the editor does not pretend otherwise.
 */
export function NavigationOrderField(props: {
  readonly translate: Translator;
  readonly items: readonly string[];
  readonly order: readonly string[];
  readonly onMove: (move: NavigationMove) => void;
  readonly announcement: string;
}): ReactElement {
  const id = 'cui-navigation-order';
  return (
    <fieldset className="cui-field" id={id}>
      <legend className="cui-field__label">
        {props.translate('customization-ui.field.navigationOrder')}
      </legend>
      <ol className="cui-navigation" data-cui-navigation>
        {props.order.map((item, index) => {
          const protectedEntry = isProtectedNavigationId(item);
          const name = interpolate(props.translate('customization-ui.navigation.position'), {
            item,
            position: index + 1,
            total: props.order.length,
          });
          return (
            <li className="cui-navigation__row" key={item} data-cui-navigation-item={item}>
              <span className="cui-navigation__id" title={item}>
                {item}
              </span>
              {protectedEntry === null ? null : (
                <span
                  className="cui-ramp__reason"
                  data-cui-protected={item}
                  data-cui-protected-category={protectedEntry.category}
                >
                  {interpolate(props.translate('customization-ui.navigation.protected'), {
                    reason: protectedEntry.reason,
                  })}
                </span>
              )}
              <button
                type="button"
                className="cui-button"
                aria-label={interpolate(props.translate('customization-ui.navigation.moveUp'), {
                  item,
                })}
                data-cui-move={item}
                data-direction="up"
                disabled={index === 0}
                onClick={() => props.onMove({ id: item, toIndex: index - 1 })}
              >
                <Glyph name="arrow-up" />
              </button>
              <button
                type="button"
                className="cui-button"
                aria-label={interpolate(props.translate('customization-ui.navigation.moveDown'), {
                  item,
                })}
                data-cui-move={item}
                data-direction="down"
                disabled={index === props.order.length - 1}
                onClick={() => props.onMove({ id: item, toIndex: index + 1 })}
              >
                <Glyph name="arrow-down" />
              </button>
              <span className="cui-visually-hidden">{name}</span>
            </li>
          );
        })}
      </ol>
      <p className="cui-visually-hidden" role="status" aria-live="polite" data-cui-announcement>
        {props.announcement}
      </p>
      {props.items.length === 0 ? (
        <p className="cui-ramp__reason" data-cui-navigation-empty>
          {props.translate('customization-ui.navigation.empty')}
        </p>
      ) : null}
    </fieldset>
  );
}

/* ------------------------------------------------------------------------ topbar slots */

export interface TopbarSlotChange {
  readonly slot: string;
  readonly next: readonly string[];
  readonly nowSelected: boolean;
}

/**
 * The topbar slot checkboxes.
 *
 * The three required slots render checked and `disabled`: a control that is disabled *and* checked
 * still reports its state to a screen reader, and a tenant who cannot uncheck the company switcher
 * does not also need a validation message about it. The reason is still rendered beside them, for
 * the person who was about to look for it.
 */
export function TopbarSlotsField(props: {
  readonly translate: Translator;
  readonly selected: readonly string[];
  readonly onChange: (change: TopbarSlotChange) => void;
}): ReactElement {
  const uid = useId();
  const selected = new Set([...props.selected, ...REQUIRED_TOPBAR_SLOTS]);
  return (
    <fieldset className="cui-topbar" data-cui-topbar>
      <legend className="cui-field__label">
        {props.translate('customization-ui.field.topbarSlots')}
      </legend>
      {TOPBAR_SLOTS.map((slot) => {
        const required = REQUIRED_TOPBAR_SLOTS.includes(slot);
        const id = `${uid}-${slot.replace(/_/g, '-')}`;
        return (
          <span className="cui-navigation__row" key={slot} data-cui-topbar-slot={slot}>
            <input
              className="cui-checkbox__input"
              type="checkbox"
              id={id}
              checked={selected.has(slot)}
              disabled={required}
              data-cui-topbar-input={slot}
              onChange={(event) =>
                props.onChange({
                  slot,
                  nowSelected: event.target.checked,
                  next: event.target.checked
                    ? [...selected, slot]
                    : [...selected].filter((s) => s !== slot),
                })
              }
            />
            <label className="cui-navigation__id" htmlFor={id}>
              {slot.replace(/_/g, ' ')}
            </label>
            {required ? (
              <span className="cui-ramp__reason" data-cui-required={slot}>
                {props.translate('customization-ui.topbar.reason')}
              </span>
            ) : null}
          </span>
        );
      })}
    </fieldset>
  );
}

export { REQUIRED_TOPBAR_SLOTS, TOPBAR_SLOTS };
