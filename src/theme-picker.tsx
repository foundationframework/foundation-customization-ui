// @ottili/foundation-customization-ui — ThemePicker (root export)
//
// The company admin's theme surface: pick a theme set, turn the knobs, watch a live preview.
//
// Everything the picker can produce is a `{ set, knobs }` value that `normalizeThemeKnobs`
// accepts, so what is saved is exactly what was previewed, and a later no-code builder can render
// the same form from `THEME_KNOBS` instead of from this file. The preview is not an image and not
// an iframe: it is a scoped container carrying the same attributes and accent properties a whole
// product gets from `applyThemeKnobs`, with real Foundation components inside — if the preview
// looks right, the product does.
//
// No inline style attribute anywhere: swatch colours and the accent are written through the
// CSSOM after mount, which a strict CSP allows.

import { useId, useLayoutEffect, useMemo, useRef, type ReactElement, type ReactNode } from 'react';
import {
  DEFAULT_APPEARANCE,
  THEME_SETS,
  auditThemeSet,
  normalizeThemeKnobs,
  themeSet,
  type Appearance,
  type ThemeKnobs,
} from '@ottili/foundation-design';
import { Avatar, Button, Segmented, StatusPill, useThemeKnobs, useUi } from '@ottili/foundation-ui';
import { Icon } from '@ottili/foundation-ui/icons';
import type { Translator } from './fields.js';

export interface ThemeChoice {
  readonly set: string;
  readonly knobs: ThemeKnobs;
}

export interface ThemePickerProps {
  readonly value: ThemeChoice;
  readonly onChange: (next: ThemeChoice) => void;
  /** The viewer's own appearance; a set that pins mode or contrast overrides it in the preview. */
  readonly appearance?: Appearance;
  /** Replace the built-in sample screen with the product's own. */
  readonly preview?: ReactNode;
  readonly translate?: Translator;
}

/** Preset accents offered as swatches. Any `#rrggbb` is accepted through the custom field. */
export const ACCENT_PRESETS: readonly string[] = Object.freeze([
  '#6d28d9',
  '#4f46e5',
  '#1d4ed8',
  '#0f766e',
  '#1f6b52',
  '#15803d',
  '#ca8a04',
  '#ea580c',
  '#e11d48',
  '#475569',
]);

/** Paint an element's custom property after mount (CSSOM, CSP-safe). */
function usePaint(property: string, value: string | null): React.RefObject<HTMLSpanElement | null> {
  const ref = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    if (ref.current === null) return;
    if (value === null) ref.current.style.removeProperty(property);
    else ref.current.style.setProperty(property, value);
  }, [property, value]);
  return ref;
}

function Swatch(props: { readonly colour: string | null; readonly className: string }): ReactElement {
  const ref = usePaint('--cui-swatch-colour', props.colour);
  return <span ref={ref} className={props.className} aria-hidden="true" />;
}

function SetCard(props: {
  readonly id: string;
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly translate: Translator;
}): ReactElement {
  const chosen = themeSet(props.id)!;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={props.selected ? 'true' : 'false'}
      tabIndex={props.selected ? 0 : -1}
      className="cui-set"
      data-cui-set={props.id}
      onClick={props.onSelect}
      onFocus={props.onSelect}
    >
      <span className="cui-set__swatches" aria-hidden="true">
        {chosen.preview.map((colour, index) => (
          <Swatch key={index} colour={colour} className="cui-set__swatch" />
        ))}
      </span>
      <span className="cui-set__title">{props.translate(chosen.title_key)}</span>
      <span className="cui-set__description">{props.translate(chosen.description_key)}</span>
    </button>
  );
}

function AccentSwatch(props: {
  readonly colour: string | null;
  readonly selected: boolean;
  readonly label: string;
  readonly onSelect: () => void;
}): ReactElement {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={props.selected ? 'true' : 'false'}
      aria-label={props.label}
      title={props.label}
      tabIndex={props.selected ? 0 : -1}
      className="cui-accent"
      onClick={props.onSelect}
      onFocus={props.onSelect}
    >
      <Swatch colour={props.colour} className={props.colour === null ? 'cui-accent__chip cui-accent__chip--theme' : 'cui-accent__chip'} />
    </button>
  );
}

const ENUM_KNOBS: readonly { readonly id: 'canvas' | 'sidebar' | 'radius' | 'density' | 'font' | 'surface' | 'motion'; readonly values: readonly string[] }[] = Object.freeze([
  { id: 'canvas', values: ['default', 'white', 'beige', 'subtle', 'strong'] },
  { id: 'sidebar', values: ['light', 'ink'] },
  { id: 'radius', values: ['sharp', 'medium', 'round'] },
  { id: 'density', values: ['compact', 'comfortable', 'spacious'] },
  { id: 'font', values: ['inter', 'system', 'editorial'] },
  { id: 'surface', values: ['soft', 'flat'] },
  { id: 'motion', values: ['standard', 'calm', 'minimal'] },
]);

/** The built-in sample screen: a sidebar, a header, three figures, a short list and an action. */
function SampleScreen(props: { readonly knobs: ThemeKnobs; readonly translate: Translator; readonly locale: string }): ReactElement {
  const t = props.translate;
  // Sample figures, formatted in the viewer's locale like any product figure.
  const figures = {
    revenue: new Intl.NumberFormat(props.locale, { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 0 }).format(312_400),
    deals: new Intl.NumberFormat(props.locale).format(48),
    win_rate: new Intl.NumberFormat(props.locale, { style: 'percent' }).format(0.32),
  };
  const nav = ['overview', 'customers', 'deals', 'reports'] as const;
  return (
    <div className="cui-sample">
      <div className="cui-sample__sidebar">
        <span className="cui-sample__brand">
          {props.knobs.logo === null ? (
            <span className="cui-sample__logo" aria-hidden="true">
              O
            </span>
          ) : (
            <img className="cui-sample__logo cui-sample__logo--image" src={props.knobs.logo.src} alt={props.knobs.logo.alt} />
          )}
          <span className="cui-sample__product">{t('foundation.theme.preview.product')}</span>
        </span>
        <ul className="cui-sample__nav">
          {nav.map((item, index) => (
            <li key={item} className={index === 0 ? 'cui-sample__nav-item is-active' : 'cui-sample__nav-item'}>
              <Icon name={index === 0 ? 'home' : index === 1 ? 'customers' : index === 2 ? 'deals' : 'reports'} size={16} />
              {t(`foundation.theme.preview.nav.${item}`)}
            </li>
          ))}
        </ul>
        {props.knobs.brandPanel === null ? null : (
          <img className="cui-sample__panel" src={props.knobs.brandPanel.src} alt={props.knobs.brandPanel.alt} />
        )}
      </div>
      <div className="cui-sample__main">
        <div className="cui-sample__header">
          <h3 className="cui-sample__title">{t('foundation.theme.preview.title')}</h3>
          <Avatar name={t('foundation.theme.preview.person')} />
        </div>
        <div className="cui-sample__figures">
          {(['revenue', 'deals', 'win_rate'] as const).map((figure) => (
            <div key={figure} className="cui-sample__figure">
              <span className="cui-sample__figure-label">{t(`foundation.theme.preview.figure.${figure}`)}</span>
              <span className="cui-sample__figure-value">{figures[figure]}</span>
            </div>
          ))}
        </div>
        <ul className="cui-sample__rows">
          {(['succeeded', 'pending', 'overdue'] as const).map((status, index) => (
            <li key={status} className="cui-sample__row">
              <span>{t(`foundation.theme.preview.row.${index + 1}`)}</span>
              <StatusPill status={status} />
            </li>
          ))}
        </ul>
        <div className="cui-sample__actions">
          <Button variant="secondary" labelKey="foundation.action.cancel" />
          <Button variant="primary" labelKey="foundation.action.save" />
        </div>
      </div>
    </div>
  );
}

function ImageField(props: {
  readonly id: string;
  readonly knob: 'brandPanel' | 'logo';
  readonly value: ThemeKnobs['brandPanel'];
  readonly onChange: (next: ThemeKnobs['brandPanel']) => void;
  readonly translate: Translator;
}): ReactElement {
  const src = props.value?.src ?? '';
  // Typed text is validated by the same function that reads a stored draft.
  const invalid = src !== '' && normalizeThemeKnobs({ [props.knob]: { src, alt: '' } }).findings.length > 0;
  return (
    <div className="cui-image-field">
      <label className="cui-knob__label" htmlFor={props.id}>
        {props.translate(`foundation.theme.knob.${props.knob}`)}
      </label>
      <input
        id={props.id}
        className="cui-image-field__input"
        type="url"
        inputMode="url"
        value={src}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={`${props.id}-hint`}
        onChange={(event) => {
          const next = event.currentTarget.value.trim();
          props.onChange(next === '' ? null : { src: next, alt: props.value?.alt ?? '' });
        }}
      />
      <span id={`${props.id}-hint`} className={invalid ? 'cui-image-field__hint is-invalid' : 'cui-image-field__hint'}>
        {props.translate(invalid ? 'foundation.theme.picker.image_invalid' : 'foundation.theme.picker.image_hint')}
      </span>
    </div>
  );
}

export function ThemePicker(props: ThemePickerProps): ReactElement {
  const ui = useUi();
  const translate: Translator = props.translate ?? ((key, values) => ui.translate(key, values));
  const base = useId();
  const appearance = props.appearance ?? DEFAULT_APPEARANCE;
  const { set, knobs } = props.value;
  const previewRef = useRef<HTMLDivElement | null>(null);
  useThemeKnobs(previewRef, set, knobs, appearance);

  const failures = useMemo(
    () =>
      auditThemeSet(set, knobs.accent, { ...appearance, density: knobs.density })
        .filter((audit) => themeSet(set)?.contrast !== 'high' || audit.appearance.contrast === 'high')
        .reduce((sum, audit) => sum + audit.failures.length, 0),
    [set, knobs.accent, knobs.density, appearance],
  );

  const update = (patch: Partial<ThemeKnobs>): void => props.onChange({ set, knobs: { ...knobs, ...patch } });
  const chooseSet = (id: string): void => {
    if (id === set) return;
    // A new set brings its own defaults; the company's accent and images survive the switch.
    const defaults = themeSet(id)!.knobs;
    props.onChange({ set: id, knobs: { ...defaults, accent: knobs.accent, brandPanel: knobs.brandPanel, logo: knobs.logo } });
  };

  return (
    <div className="cui-theme-picker" data-cui-theme-picker={set}>
      <div className="cui-theme-picker__layout">
      <div className="cui-theme-picker__controls">
        <fieldset className="cui-knob">
          <legend className="cui-knob__label">{translate('foundation.theme.picker.sets')}</legend>
          <div className="cui-sets" role="radiogroup" aria-label={translate('foundation.theme.picker.sets')} data-ottili-behaviour="roving">
            {THEME_SETS.map((candidate) => (
              <SetCard
                key={candidate.id}
                id={candidate.id}
                selected={candidate.id === set}
                onSelect={() => chooseSet(candidate.id)}
                translate={translate}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="cui-knob">
          <legend className="cui-knob__label">{translate('foundation.theme.knob.accent')}</legend>
          <div className="cui-accents" role="radiogroup" aria-label={translate('foundation.theme.knob.accent')} data-ottili-behaviour="roving">
            <AccentSwatch
              colour={null}
              selected={knobs.accent === null}
              label={translate('foundation.theme.knob.accent.default')}
              onSelect={() => update({ accent: null })}
            />
            {ACCENT_PRESETS.map((colour) => (
              <AccentSwatch
                key={colour}
                colour={colour}
                selected={knobs.accent === colour}
                label={colour}
                onSelect={() => update({ accent: colour })}
              />
            ))}
          </div>
          <label className="cui-accent-custom" htmlFor={`${base}-accent`}>
            <span>{translate('foundation.theme.knob.accent.custom')}</span>
            <input
              id={`${base}-accent`}
              type="color"
              className="cui-accent-custom__input"
              value={knobs.accent ?? '#6d28d9'}
              onChange={(event) => update({ accent: event.currentTarget.value.toLowerCase() })}
            />
            <span className="cui-accent-custom__value">{knobs.accent ?? translate('foundation.theme.knob.accent.default')}</span>
          </label>
        </fieldset>

        {ENUM_KNOBS.map((descriptor) => (
          <div key={descriptor.id} className="cui-knob">
            <span className="cui-knob__label" id={`${base}-${descriptor.id}`}>
              {translate(`foundation.theme.knob.${descriptor.id}`)}
            </span>
            <Segmented
              id={`${base}-${descriptor.id}-control`}
              labelKey={`foundation.theme.knob.${descriptor.id}`}
              value={knobs[descriptor.id]}
              onValueChange={(value) => update({ [descriptor.id]: value } as Partial<ThemeKnobs>)}
              options={descriptor.values.map((value) => ({ value, labelKey: `foundation.theme.knob.${descriptor.id}.${value}` }))}
            />
          </div>
        ))}

        <ImageField id={`${base}-logo`} knob="logo" value={knobs.logo} onChange={(logo) => update({ logo })} translate={translate} />
        <ImageField
          id={`${base}-panel`}
          knob="brandPanel"
          value={knobs.brandPanel}
          onChange={(brandPanel) => update({ brandPanel })}
          translate={translate}
        />

        <p className={failures === 0 ? 'cui-theme-picker__audit' : 'cui-theme-picker__audit is-failing'} role="status">
          <Icon name={failures === 0 ? 'check-circle' : 'alert'} size={16} />
          {failures === 0
            ? translate('foundation.theme.picker.contrast_ok')
            : translate('foundation.theme.picker.contrast_failing', { count: failures })}
        </p>
        <div className="cui-theme-picker__footer">
          <Button
            variant="ghost"
            labelKey="foundation.theme.picker.reset"
            onClick={() => props.onChange({ set, knobs: themeSet(set)!.knobs })}
          />
        </div>
      </div>

      <section className="cui-theme-picker__preview" aria-label={translate('foundation.theme.picker.preview')}>
        <p className="cui-knob__label">{translate('foundation.theme.picker.preview')}</p>
        <div ref={previewRef} className="cui-theme-preview">
          {props.preview ?? <SampleScreen knobs={knobs} translate={translate} locale={ui.locale ?? 'en'} />}
        </div>
      </section>
      </div>
    </div>
  );
}

