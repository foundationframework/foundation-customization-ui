// @ottili/foundation-customization-ui — ThemeProfileEditor
//
// The controlled editor over a theme profile: the default colour mode, then the theme picker (set,
// accent, the closed knobs, logo and brand panel) with its live preview.
//
// It holds no state of its own. The caller owns the profile and decides what a change means — the
// Console previews it on the page and publishes it on request, a product's own admin screen might
// save on every change — and the editor only reports the next profile. Because the value *is* the
// stored document, what the preview shows is, by construction, what `serializeThemeProfile`
// writes.

import { useId, useMemo, type ReactElement, type ReactNode } from 'react';
import {
  DEFAULT_APPEARANCE,
  THEME_COLOUR_MODES,
  themeSet,
  type ThemeColourMode,
  type ThemeProfile,
} from '@ottili/foundation-design';
import { Segmented, useSystemColourMode, useUi } from '@ottili/foundation-ui';
import type { Translator } from './fields.js';
import { ThemePicker } from './theme-picker.js';

export interface ThemeProfileEditorProps {
  readonly value: ThemeProfile;
  readonly onChange: (next: ThemeProfile) => void;
  /** Replace the built-in sample screen with the product's own. */
  readonly preview?: ReactNode;
  readonly translate?: Translator;
}

export function ThemeProfileEditor(props: ThemeProfileEditorProps): ReactElement {
  const ui = useUi();
  const translate: Translator = props.translate ?? ((key, values) => ui.translate(key, values));
  const base = useId();
  const systemMode = useSystemColourMode();
  const { value, onChange } = props;

  // The mode the preview shows: the profile's own, or the system's when it follows the system.
  // A set that pins a mode is shown in it by the preview already; the note below says so.
  const appearance = useMemo(
    () => ({ ...DEFAULT_APPEARANCE, mode: value.mode === 'system' ? systemMode : value.mode }),
    [value.mode, systemMode],
  );
  const pinned = themeSet(value.set)?.mode ?? null;

  return (
    <div className="cui-profile-editor" data-cui-profile-editor={value.set}>
      <div className="cui-knob cui-profile-editor__mode">
        <span className="cui-knob__label" id={`${base}-mode`}>
          {translate('foundation.theme.profile.mode')}
        </span>
        <Segmented
          id={`${base}-mode-control`}
          labelKey="foundation.theme.profile.mode"
          value={value.mode}
          onValueChange={(mode) => onChange({ ...value, mode: mode as ThemeColourMode })}
          options={THEME_COLOUR_MODES.map((mode) => ({
            value: mode,
            labelKey: `foundation.theme.profile.mode.${mode}`,
          }))}
        />
        <p className="cui-knob__hint">
          {pinned === null
            ? translate('foundation.theme.profile.mode.hint')
            : translate('foundation.theme.profile.mode.pinned', {
                mode: translate(`foundation.theme.profile.mode.${pinned}`),
              })}
        </p>
      </div>
      <ThemePicker
        value={{ set: value.set, knobs: value.knobs }}
        onChange={(next) => onChange({ ...value, set: next.set, knobs: next.knobs })}
        appearance={appearance}
        translate={translate}
        {...(props.preview === undefined ? {} : { preview: props.preview })}
      />
    </div>
  );
}
