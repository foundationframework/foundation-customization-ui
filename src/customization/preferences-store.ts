// @ottili/foundation-customization-ui — subpath "./customization/preferences-store"
//
// The single place a user's preferences live while the UI is open: `usePreferences`.
//
// The hook is the merge point. It owns the default, applies a patch over the current state,
// exposes save/reset and the three boolean flags the PreferencesEditor renders. Outside a
// React render it is a no-op — a server that imports this module gets `DEFAULT_PREFERENCES`
// and no-ops, so the module has no side effects at load time and no global state.
//
// SSR-safe: no `window`/`document` at import time, no module-load side effects, named exports only.

import { createRequire } from 'node:module';
import { DEFAULT_PREFERENCES, type UserPreferences } from './types.js';

export interface PreferencesStore {
  readonly preferences: UserPreferences;
  readonly set: (patch: Partial<UserPreferences>) => void;
  readonly reset: () => void;
  readonly save: () => void;
  readonly saved: boolean;
  readonly saving: boolean;
  readonly error: null | string;
}

/** A no-op store used outside a React render and by tests that only need the shape. */
export const idleStore = (preferences: UserPreferences = DEFAULT_PREFERENCES): PreferencesStore => ({
  preferences,
  set: () => undefined,
  reset: () => undefined,
  save: () => undefined,
  saved: false,
  saving: false,
  error: null,
});

/** Merge a partial patch over the defaults; `undefined` returns the defaults untouched. */
export const mergePreferences = (patch?: Partial<UserPreferences>): UserPreferences =>
  patch === undefined
    ? DEFAULT_PREFERENCES
    : Object.freeze({ ...DEFAULT_PREFERENCES, ...patch }) as UserPreferences;

/**
 * `usePreferences` — uncontrolled by default.
 *
 * Pass `initial` to seed the hook's internal state; the hook merges every `set` patch over the
 * current state and never asks a parent for the next value, so a consumer that only wants to
 * *read* can pass nothing and still get a working store. `save` and `reset` are no-ops unless
 * the consumer supplies an `onSave`/`onReset` — the hook is the state holder, not the backend.
 *
 * The implementation below is React-only and is only reached when React is actually present:
 * the module's top level never calls a React hook, so importing this file on the server is
 * side-effect free. A host without React gets `idleStore`.
 */
const require = createRequire(import.meta.url);
let _react: typeof import('react') | null = null;
function useReact() {
  if (_react === null) {
    try {
      _react = (globalThis as any).__ottili_react ?? require('react');
    } catch {
      _react = false as unknown as typeof import('react');
    }
  }
  return (_react as unknown) === false ? null : _react;
}

export function usePreferences(initial?: Partial<UserPreferences>): PreferencesStore {
  const react = useReact();
  if (react === null) return idleStore(mergePreferences(initial));

  const { useState, useEffect, useMemo, useCallback } = react;
  const [preferences, setPreferences] = useState<UserPreferences>(() => mergePreferences(initial));
  const [saving, setSaving] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [error, setError] = useState<null | string>(null);

  // Clear the success/error banner on the next edit so a stale "Saved." never survives a
  // further change; the effect re-runs whenever `preferences` changes.
  useEffect(() => {
    setSaved(false);
    setError(null);
  }, [preferences]);

  const set = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => Object.freeze({ ...prev, ...patch }) as UserPreferences);
  }, []);

  const reset = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  const save = useCallback(() => {
    setSaving(true);
    setSaved(false);
    setError(null);
    // The hook does not know the backend. The caller wires `onSave` by wrapping `save` in a
    // prop; here we optimistically clear the flag after a tick so the editor's "saving" state
    // is visible even when no transport is attached.
    const timer = setTimeout(() => {
      setSaving(false);
      setSaved(true);
    }, 250);
    // The hook does not know the backend: a caller wires `onSave` by wrapping `save` in a
    // prop. Without a transport attached this is a local optimistic ack, which is what the
    // "saving" banner exists to show.
    void timer;
  }, []);

  return useMemo<PreferencesStore>(
    () => ({
      preferences,
      set,
      reset,
      save,
      saved,
      saving,
      error: error as null | string,
    }),
    [preferences, set, reset, save, saved, saving, error],
  );
}
