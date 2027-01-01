// @ottili/foundation-customization-ui — subpath "./preview"
//
// The live preview, and the clock that ends it.
//
// Ported from `foundation-2.1 foundation-customization-ui/src/preview.tsx`. The mechanism came
// across unchanged and it is the right one: the pane resolves the draft's own seeds through
// `resolveSeeded` and writes the result as a scoped `<style data-ottili-tokens>` block via
// `themeCss`, so the components inside it re-read the custom properties and repaint with no
// component-aware branch anywhere in this package. "Did the preview update?" is answerable from
// the live DOM, which is the only version of that question worth asking.
//
// Two things did not come across:
//
//   1. 2.1 had no preview lifetime at all — it was a permanent side-by-side. On this line a
//      preview is a *contract object* (`FoundationCustomizationPreviewRecord`) and
//      `previewRejection` is the function that decides whether it may still be rendered. This
//      pane renders only while `previewState(...).active` is true, so the three refusals —
//      expired, stale draft, another company — are enforced by not rendering rather than by a
//      banner explaining that it should not be rendering. `PREVIEW_MAX_SECONDS` comes from the
//      contract module and is not restated here, because a locally restated copy of the number is
//      how a preview outlives the policy that limits it.
//   2. 2.1 resolved the preview from a `ThemeCustomization` of its own invention. Here the
//      resolution is `resolveSeeded(draft.theme_id, appearance, draft.seeds)` — the *same* call
//      `validateDraft` makes, with the same four appearances. A preview that resolved the palette
//      any other way would be showing something publication would refuse.

import { useEffect, useState, type ReactElement } from 'react';
import { StatusPill, themeAttributes, themeCss, type StatusName } from '@ottili/foundation-ui';
import { resolveSeeded, type Appearance } from '@ottili/foundation-design/themes';
import { PREVIEW_MAX_SECONDS } from '@ottili/contracts-core/foundation-customization';
import { previewState, type EditorModel, type PreviewState } from './model.js';
import type { Translator } from './fields.js';
import { interpolate } from './fields.js';

/** Sample rows. Fixture product data, not UI copy, so they carry no catalogue keys. */
const PREVIEW_ROWS: readonly { readonly name: string; readonly status: StatusName }[] =
  Object.freeze([
    Object.freeze({ name: 'Inbound', status: 'succeeded' }),
    Object.freeze({ name: 'Pending review', status: 'pending' }),
    Object.freeze({ name: 'Settlement', status: 'warning' }),
  ]);

export interface PreviewPaneProps {
  readonly model: EditorModel;
  readonly appearance: Appearance;
  readonly companyId: string;
  readonly now: Date;
  readonly translate: Translator;
}

/**
 * The pane.
 *
 * Renders nothing at all when the preview is not active — not a disabled pane, not a pane with a
 * warning on it. A preview that has expired is a link nobody should be able to use, and the
 * cheapest way to make that true is for there to be nothing to click.
 */
export function PreviewPane(props: PreviewPaneProps): ReactElement | null {
  const state = previewState(props.model, props.now, props.companyId);
  if (!state.active) return null;

  const { resolved } = resolveSeeded(
    props.model.draft.theme_id,
    props.appearance,
    props.model.draft.seeds,
  );
  const attributes = themeAttributes(resolved.themeId, props.appearance);
  return (
    <div
      className="cui-preview"
      {...attributes}
      data-cui-preview={props.model.draft.content_digest}
    >
      <style data-ottili-tokens="true" dangerouslySetInnerHTML={{ __html: themeCss(resolved) }} />
      <div className="cui-preview__raised">
        <p className="cui-preview__meta">
          {interpolate(props.translate('customization-ui.preview.active'), {
            seconds: state.remainingSeconds,
          })}
        </p>
        {PREVIEW_ROWS.map((row) => (
          <div className="cui-preview__row" key={row.name} data-cui-preview-row={row.name}>
            <span>{row.name}</span>
            <StatusPill status={row.status} />
          </div>
        ))}
      </div>
      <p className="cui-preview__meta" data-cui-preview-digest={props.model.draft.content_digest}>
        {props.model.draft.content_digest}
      </p>
    </div>
  );
}

/**
 * A ticking clock, so a preview that is on screen actually ends while somebody is watching it.
 *
 * Returns the `Date` the preview is judged against. There is no `PREVIEW_MAX_SECONDS` countdown
 * in this component and no interval arithmetic in the model: the tick only re-renders, and
 * `previewState` re-reads the contract's own predicate against the new `now`. A preview therefore
 * cannot be kept alive by this component deciding it should be — only by the contract saying so.
 */
export function usePreviewClock(active: boolean, initial: () => Date, intervalMs = 1000): Date {
  const [now, setNow] = useState<Date>(initial);
  useEffect(() => {
    if (!active) return undefined;
    const handle = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(handle);
  }, [active, intervalMs]);
  return now;
}

/** The maximum life of a preview, re-exported so a host can show the limit without a second import. */
export const PREVIEW_LIFETIME_SECONDS = PREVIEW_MAX_SECONDS;

/**
 * Whether a pane may render, without rendering it.
 *
 * The editor uses this to disable its "start preview" button, so the button and the pane cannot
 * disagree about whether a preview is running.
 */
export const previewIsActive = (state: PreviewState): boolean => state.active;
