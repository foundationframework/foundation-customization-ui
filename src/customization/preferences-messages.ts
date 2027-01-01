// @ottili/foundation-customization-ui — subpath "./customization/preferences-messages"
//
// The preferences editor's copy, in English and German.
//
// A second catalogue inside this package, alongside `../messages.ts`, and the same reason for
// keeping it separate applies: the keys are `customization-ui.preferences.*`, disjoint from the
// editor's `customization-ui.editor.*` / `customization-ui.field.*` space, so a ratchet can hold
// the two apart. It lives under `customization/` rather than reusing `../messages.ts` because
// that file is not in this job's owned paths and a preference key added there would be a
// cross-job edit.
//
// German copy first in source order, English second — the repo's i18n convention — but both
// objects are exported so either locale can be listed first at the call site.

export type PreferencesMessageKey =
  | 'preferences.title'
  | 'preferences.lead'
  | 'preferences.section.appearance'
  | 'preferences.section.density'
  | 'preferences.section.accessibility'
  | 'preferences.section.locale'
  | 'preferences.section.shortcuts'
  | 'preferences.field.theme'
  | 'preferences.field.density'
  | 'preferences.field.reducedMotion'
  | 'preferences.field.highContrast'
  | 'preferences.field.uiScale'
  | 'preferences.field.screenReaderOptimized'
  | 'preferences.field.locale'
  | 'preferences.field.timezone'
  | 'preferences.field.shortcuts'
  | 'preferences.option.system'
  | 'preferences.option.light'
  | 'preferences.option.dark'
  | 'preferences.option.compact'
  | 'preferences.option.comfortable'
  | 'preferences.option.spacious'
  | 'preferences.option.on'
  | 'preferences.option.off'
  | 'preferences.option.automatic'
  | 'preferences.field.shortcuts.help'
  | 'preferences.status.saving'
  | 'preferences.status.saved'
  | 'preferences.status.error'
  | 'preferences.reset'
  | 'preferences.reset.confirm';

export const DE: Readonly<Record<PreferencesMessageKey, string>> = Object.freeze({
  'preferences.title': 'Einstellungen',
  'preferences.lead':
    'Wie die Oberfläche für dich aussieht. Änderungen hier sind sofort wirksam und werden mit deiner nächsten Sitzung gespeichert.',
  'preferences.section.appearance': 'Erscheinungsbild',
  'preferences.section.density': 'Dichte',
  'preferences.section.accessibility': 'Barrierefreiheit',
  'preferences.section.locale': 'Sprache und Region',
  'preferences.section.shortcuts': 'Tastenkürzel',
  'preferences.field.theme': 'Thema',
  'preferences.field.density': 'Dichte',
  'preferences.field.reducedMotion': 'Bewegungen reduzieren',
  'preferences.field.highContrast': 'Hoher Kontrast',
  'preferences.field.uiScale': 'Skalierung',
  'preferences.field.screenReaderOptimized': 'Für Bildschirmleser optimiert',
  'preferences.field.locale': 'Sprache',
  'preferences.field.timezone': 'Zeitzone',
  'preferences.field.shortcuts': 'Tastenkürzel',
  'preferences.option.system': 'System',
  'preferences.option.light': 'Hell',
  'preferences.option.dark': 'Dunkel',
  'preferences.option.compact': 'Kompakt',
  'preferences.option.comfortable': 'Komfortabel',
  'preferences.option.spacious': 'Weit',
  'preferences.option.on': 'Ein',
  'preferences.option.off': 'Aus',
  'preferences.option.automatic': 'Automatisch',
  'preferences.field.shortcuts.help': 'Ein Tastenkürzel pro Zeile, `Key + Modifikator`.',
  'preferences.status.saving': 'Wird gespeichert…',
  'preferences.status.saved': 'Gespeichert.',
  'preferences.status.error': 'Speichern fehlgeschlagen.',
  'preferences.reset': 'Auf Standard zurücksetzen',
  'preferences.reset.confirm': 'Einstellungen auf die Standardwerte zurücksetzen?',
});

export const EN: Readonly<Record<PreferencesMessageKey, string>> = Object.freeze({
  'preferences.title': 'Preferences',
  'preferences.lead':
    'How the surface looks to you. Changes here take effect immediately and are saved with your next session.',
  'preferences.section.appearance': 'Appearance',
  'preferences.section.density': 'Density',
  'preferences.section.accessibility': 'Accessibility',
  'preferences.section.locale': 'Language and region',
  'preferences.section.shortcuts': 'Shortcuts',
  'preferences.field.theme': 'Theme',
  'preferences.field.density': 'Density',
  'preferences.field.reducedMotion': 'Reduce motion',
  'preferences.field.highContrast': 'High contrast',
  'preferences.field.uiScale': 'Scale',
  'preferences.field.screenReaderOptimized': 'Optimized for screen reader',
  'preferences.field.locale': 'Language',
  'preferences.field.timezone': 'Time zone',
  'preferences.field.shortcuts': 'Shortcuts',
  'preferences.option.system': 'System',
  'preferences.option.light': 'Light',
  'preferences.option.dark': 'Dark',
  'preferences.option.compact': 'Compact',
  'preferences.option.comfortable': 'Comfortable',
  'preferences.option.spacious': 'Spacious',
  'preferences.option.on': 'On',
  'preferences.option.off': 'Off',
  'preferences.option.automatic': 'Automatic',
  'preferences.field.shortcuts.help': 'One shortcut per line, `Key + modifier`.',
  'preferences.status.saving': 'Saving…',
  'preferences.status.saved': 'Saved.',
  'preferences.status.error': 'Save failed.',
  'preferences.reset': 'Reset to defaults',
  'preferences.reset.confirm': 'Reset preferences to their defaults?',
});

export const PREFERENCES_CATALOGUES = Object.freeze({ de: DE, en: EN }) as Readonly<
  Record<'en' | 'de', Readonly<Record<PreferencesMessageKey, string>>>
>;
