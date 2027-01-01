// @ottili/foundation-customization-ui — subpath "./editor"
//
// The editor: one `EditorModel`, every action through `reduceEditor`.
//
// Ported from `foundation-2.1 foundation-customization-ui/src/editor.tsx`. The shape is the same
// and almost nothing in it could be copied, because 2.1's editor was a form over
// `CustomizationDocument` (branding / theme / shell) and this line's contract is a
// `customizationDraft` (`theme_id`, `seeds[]`, `layout[]`). See `model.ts` for the state port and
// `fields.tsx` for the control port; what is left here is the composition, and four decisions in
// it are worth stating.
//
//   1. **The editor renders a caller-supplied company id and never derives one.** `companyId` is a
//      prop. Nothing in this package reads a company from a URL, a token or a header, because a
//      client-supplied company id is exactly the thing the platform rules forbid trusting — the
//      editor is handed the scope the authenticated context established. The preview's company
//      check compares *against* that prop rather than supplying it.
//   2. **The appearance the preview renders is the actor's, not the draft's.**
//      `effectiveAppearance` from `@ottili/foundation-core/customization` is the rule that
//      accessibility preferences beat company customization, so a preview that rendered the draft's
//      own density and mode would show a palette a person who asked for high contrast or reduced
//      motion never sees. The caller passes the actor's preferences; the draft cannot move them.
//   3. **Findings are rendered with their reason, and the reason is not the detail.** A finding
//      says which rule refused (`ramp_not_reseedable`); the reason from the catalogue says why the
//      rule exists. Rendering only the first produces a form that refuses requests without
//      explaining itself, which is the failure mode a tenant files a ticket about.
//   4. **Nothing is published on a timer and nothing is refetched.** `publish()` and `rollback()`
//      are synchronous contract operations; a host that wants them over the wire passes the result
//      to its own transport. Inventing an async layer here would be a second, unpublished copy of
//      the publication rule.

import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { effectiveAppearance } from '@ottili/foundation-core/customization';
import type { PreviewRejection } from '@ottili/contracts-core/foundation-customization';
import type { FoundationPreferences } from '@ottili/foundation-core/context';
import type { FoundationEffectiveCustomization } from '@ottili/foundation-contracts/bootstrap';
import type {
  FoundationCustomizationCustomizationDraft,
  FoundationCustomizationPublication,
} from '@ottili/foundation-contracts/design';
import { admitsPublication } from '@ottili/foundation-contracts/design';
import type { Appearance } from '@ottili/foundation-design/themes';
import {
  THEME_IDS,
  RAMP_OPTIONS,
  seedSwatchesFor,
  attributeContrast,
  inheritedSeed,
  isReseedable,
  measurePalette,
} from './palette.js';
import {
  canPublish as canPublishModel,
  initialEditorModel,
  layoutValue,
  previewState,
  revalidateDraft,
  reduceEditor,
  type EditorContext,
  type EditorEvent,
  type EditorModel,
} from './model.js';
import {
  ClosedSelect,
  LockedRamps,
  NavigationOrderField,
  SeedField,
  ThemeSelect,
  TopbarSlotsField,
  UrlField,
  type Translator,
} from './fields.js';
import { PreviewPane, usePreviewClock } from './preview.js';
import { TransferPanel } from './transfer-panel.js';
import { FINDING_REASONS, type FindingCode } from './messages.js';
import { DENSITY_OPTIONS, NAVIGATION_VARIANTS, defaultTopbarSlots } from './vocabulary.js';

export const MODULE_ID = 'ottili.foundation.customization-ui/editor' as const;

/**
 * The message key for each refusal `previewRejection` can return.
 *
 * Written out rather than derived. The derivation was
 * `customization-ui.preview.${rejection.replace(/_([a-z])/g, …)}`, which turns `preview_expired`
 * into `customization-ui.preview.previewExpired` — a key the catalogue does not have, because the
 * catalogue drops the prefix the code already carries. Every one of the three refusals therefore
 * rendered as its own key: a tenant whose preview expired was told
 * `customization-ui.preview.previewExpired`. The unit suite passed, because the key is computed at
 * render time and a scan of the source for literal catalogue keys cannot see it; it was found by
 * reading a screenshot of a real expired preview (`plf04-interaction-published.png`).
 *
 * A map also fails the right way. `PreviewRejection` is the contract's own union, so a fourth
 * refusal is a type error here at build time rather than a raw key in a running page.
 */
const PREVIEW_REJECTION_KEY: Record<
  PreviewRejection,
  | 'customization-ui.preview.expired'
  | 'customization-ui.preview.stale'
  | 'customization-ui.preview.companyMismatch'
> = Object.freeze({
  preview_expired: 'customization-ui.preview.expired',
  preview_stale: 'customization-ui.preview.stale',
  preview_company_mismatch: 'customization-ui.preview.companyMismatch',
});

/** The preferences the preview must honour. A draft cannot move any of them. */
export interface EditorAccessibility {
  readonly preferences: FoundationPreferences;
  readonly customization: FoundationEffectiveCustomization;
}

export interface CustomizationEditorProps {
  /** The tenant scope the host authenticated. Never read from the URL or from a claim in the draft. */
  readonly companyId: string;
  readonly actorId: string;
  readonly currentRevision: string;
  readonly navigationItems: readonly string[];
  readonly accessibility: EditorAccessibility;
  /** Previously published revisions, so rollback has real history to select from. */
  readonly history?: readonly FoundationCustomizationPublication[];
  readonly draftId?: string;
  /**
   * A draft the host already holds — a saved one, or one another operator is blocked on.
   *
   * It is validated on the way in rather than trusted: a draft from outside this repository is
   * exactly the input the schema check exists for, and rendering one without re-validating would
   * make the editor's verdict a claim about a document it never read. The reducer is not used
   * for the load (there is no event for "this is the draft"), so `revalidateDraft` re-runs the
   * same two checks `reduceEditor` would.
   */
  readonly initialDraft?: FoundationCustomizationCustomizationDraft;
  /** Injected clock. Tests pass a fixed one; a host may pass `() => new Date()`. */
  readonly now?: () => Date;
  /** Overrides the catalogue translator, for a product that has its own copy. */
  readonly translate?: Translator;
  /** The maximum life of a preview in ms, for a harness that must not wait an hour. Test seam only. */
  readonly previewIntervalMs?: number;
  /**
   * The permissions the host's entitlement service reported, for the export/import panel.
   *
   * A prop and not a lookup. A component that went looking for its own permission would be a
   * second authority over "may this actor do this", and a host that has not established the grant
   * passes none — in which case every import is refused, which is the right answer to an
   * unestablished question.
   */
  readonly permissions?: readonly string[];
  /**
   * Receives the serialised export. The panel writes nothing itself; a branding form has no
   * business holding a filesystem or a network, and a host that needs the bytes gets them here.
   */
  readonly onExport?: (file: { readonly name: string; readonly text: string }) => void;
}

const DEFAULT_PREFS: FoundationPreferences = {
  locale: 'en',
  timezone: 'UTC',
  currency: 'USD',
  theme: 'system',
  density: 'comfortable',
  reducedMotion: false,
  highContrast: false,
  uiScale: 100,
  screenReaderOptimized: false,
};

export function CustomizationEditor(props: CustomizationEditorProps): ReactElement {
  const clock = props.now ?? ((): Date => new Date());
  const context = useMemo<EditorContext>(
    () => ({
      companyId: props.companyId,
      actorId: props.actorId,
      currentRevision: props.currentRevision,
      navigationItems: props.navigationItems,
      now: clock,
    }),
    [props.companyId, props.actorId, props.currentRevision, props.navigationItems, clock],
  );

  const [model, setModel] = useState<EditorModel>(() => {
    const started = initialEditorModel(context, {
      ...(props.draftId === undefined ? {} : { draftId: props.draftId }),
      ...(props.history === undefined ? {} : { history: props.history }),
    });
    return props.initialDraft === undefined
      ? started
      : revalidateDraft(started, props.initialDraft, context);
  });
  const [announcement, setAnnouncement] = useState('');

  // A draft replaced from the outside (a host re-fetching, a collaborator's save) is re-validated
  // for the same reason the initial one is. This is React's documented "adjust state when a prop
  // changes" shape — the setState calls happen during render, they are conditional on the prop
  // having actually moved, and the next render sees them and stops. An effect would be one render
  // late, which for this editor means one frame that gates publication on a verdict about the
  // *previous* draft.
  const incoming = props.initialDraft;
  const [loadedDraft, setLoadedDraft] = useState<FoundationCustomizationCustomizationDraft | null>(
    incoming ?? null,
  );
  if (incoming !== undefined && incoming !== loadedDraft) {
    setLoadedDraft(incoming);
    setModel((current) => revalidateDraft(current, incoming, context));
  }

  const dispatch = useCallback(
    (event: EditorEvent): void => setModel((current) => reduceEditor(current, event, context)),
    [context],
  );

  // The clock only exists so an on-screen preview ends while somebody is watching it.
  const previewActive = model.preview !== null;
  const now = usePreviewClock(previewActive, clock, props.previewIntervalMs ?? 1000);
  const view = previewState(model, now, props.companyId);

  // The appearance the preview renders: the actor's preferences, with the customization applied
  // only where a preference does not already win. `effectiveAppearance` is the rule; this does
  // not re-derive it.
  const effective = effectiveAppearance(
    props.accessibility.customization,
    props.accessibility.preferences ?? DEFAULT_PREFS,
  );
  const appearance = useMemo<Appearance>(
    () => ({
      mode: effective.themeMode === 'dark' ? 'dark' : 'light',
      density: effective.density,
      contrast: effective.highContrast ? 'high' : 'standard',
      uiScale: effective.uiScale,
      reducedMotion: effective.reducedMotion,
      direction: 'ltr',
    }),
    [effective],
  );

  const attribution = useMemo(
    () => attributeContrast(model, context),
    // `model.draft` and `model.verdict` are the two inputs; keying on the digest means the
    // attribution re-runs exactly when the draft it describes changed.
    [model.draft, model.verdict, context],
  );

  // The palette's measured contrast, tightest first. This is the feedback a tenant reads whether
  // or not anything failed — see `measurePalette` for why it is not a failure list.
  const measurements = useMemo(() => measurePalette(model.draft), [model.draft]);

  // Hoisted with the other memos rather than written inline in the JSX below. A hook called from
  // inside an element's props is still called on every render, so it happens to be legal — but it
  // reads as though it were conditional, and the next person to add a condition above it makes it
  // a hooks-order bug that only shows up on the render that skipped it.
  const transferContext = useMemo(
    () => ({ ...context, permissions: props.permissions ?? [] }),
    [context, props.permissions],
  );

  const translate: Translator = props.translate ?? ((key, values) => key);
  const publishable = canPublishModel(model);
  const order = navigationOrder(model, context);
  const topbar =
    layoutValue(model, 'topbar_slots')
      ?.split(',')
      .filter((s) => s.length > 0) ?? defaultTopbarSlots();

  return (
    <div className="cui-editor" data-cui-editor data-company={props.companyId}>
      <header>
        <h1 className="cui-section-title">{translate('customization-ui.editor.title')}</h1>
        <p className="cui-editor__lead">{translate('customization-ui.editor.lead')}</p>
      </header>

      <div className="cui-layout">
        <div className="cui-panel" data-cui-form>
          <section className="cui-field" aria-labelledby="cui-h-palette">
            <h2 className="cui-section-title" id="cui-h-palette">
              {translate('customization-ui.section.palette')}
            </h2>
            <ThemeSelect
              translate={translate}
              themeIds={THEME_IDS}
              value={model.draft.theme_id}
              onChange={(themeId) => dispatch({ type: 'THEME', themeId })}
            />
            <ul className="cui-ramp-list" data-cui-ramps>
              {RAMP_OPTIONS.filter((r) => r.reseedable).map((ramp) => {
                // `attributeContrast` proved this ramp's involvement by re-validating without it.
                // Nothing here re-guesses it from a substring of the finding's detail.
                const implicated = attribution.implicatedRamps.includes(ramp.ramp);
                const failing = implicated ? attribution.attributed : [];
                return (
                  <SeedField
                    key={ramp.ramp}
                    translate={translate}
                    ramp={ramp.ramp}
                    draftValue={
                      model.draft.seeds.find((s) => s.ramp === ramp.ramp)?.seed_srgb ?? null
                    }
                    inherited={inheritedSeed(model.draft.theme_id, ramp.ramp)}
                    swatches={seedSwatchesFor(ramp.ramp)}
                    onCommit={(seedSrgb) => dispatch({ type: 'SEED', ramp: ramp.ramp, seedSrgb })}
                    contrast={
                      <p
                        className={
                          failing.length === 0
                            ? 'cui-contrast'
                            : 'cui-contrast cui-contrast--failing'
                        }
                        data-cui-contrast-state={ramp.ramp}
                      >
                        {failing.length === 0
                          ? translate('customization-ui.contrast.pass')
                          : `${translate('customization-ui.contrast.failing')}: ${failing
                              .map(
                                (f) =>
                                  `${f.detail} (${f.measured_ratio ?? 0} < ${f.required_ratio ?? 0})`,
                              )
                              .join('; ')}`}
                      </p>
                    }
                  />
                );
              })}
              <LockedRamps
                translate={translate}
                ramps={RAMP_OPTIONS.filter((r) => !r.reseedable)}
              />
            </ul>
            {attribution.unattributed.length === 0 ? null : (
              <p className="cui-contrast" data-cui-contrast-unattributed>
                {translate('customization-ui.contrast.unattributed')}
              </p>
            )}
            <h3 className="cui-field__label" id="cui-h-contrast">
              {translate('customization-ui.section.contrast')}
            </h3>
            <table
              className="cui-contrast-table"
              aria-labelledby="cui-h-contrast"
              data-cui-contrast-table
            >
              <thead>
                <tr>
                  <th scope="col">{translate('customization-ui.field.measured')}</th>
                  <th scope="col">{translate('customization-ui.field.appearance')}</th>
                  <th scope="col">{translate('customization-ui.field.ratio')}</th>
                </tr>
              </thead>
              <tbody>
                {measurements.map((pair) => (
                  <tr
                    key={`${pair.appearance}-${pair.token}`}
                    data-cui-pair={pair.token}
                    data-cui-pair-passes={String(pair.passes)}
                  >
                    <th scope="row">{`${pair.token} on ${pair.against}`}</th>
                    <td>{pair.appearance}</td>
                    <td>{`${pair.measured.toFixed(2)} / ${String(pair.required)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="cui-field" aria-labelledby="cui-h-layout">
            <h2 className="cui-section-title" id="cui-h-layout">
              {translate('customization-ui.section.layout')}
            </h2>
            <ClosedSelect
              translate={translate}
              labelKey="customization-ui.field.navigationVariant"
              slot="navigation_variant"
              value={layoutValue(model, 'navigation_variant') ?? 'default'}
              options={NAVIGATION_VARIANTS}
              onChange={(value) => dispatch({ type: 'LAYOUT', slot: 'navigation_variant', value })}
            />
            <ClosedSelect
              translate={translate}
              labelKey="customization-ui.field.densityDefault"
              slot="density_default"
              value={layoutValue(model, 'density_default') ?? 'comfortable'}
              options={DENSITY_OPTIONS}
              onChange={(value) => dispatch({ type: 'LAYOUT', slot: 'density_default', value })}
            />
            <UrlField
              translate={translate}
              labelKey="customization-ui.field.logoUrl"
              slot="logo_url"
              value={layoutValue(model, 'logo_url') ?? ''}
              onChange={(value) => dispatch({ type: 'LAYOUT', slot: 'logo_url', value })}
            />
            <UrlField
              translate={translate}
              labelKey="customization-ui.field.faviconUrl"
              slot="favicon_url"
              value={layoutValue(model, 'favicon_url') ?? ''}
              onChange={(value) => dispatch({ type: 'LAYOUT', slot: 'favicon_url', value })}
            />
            <UrlField
              translate={translate}
              labelKey="customization-ui.field.supportUrl"
              slot="support_url"
              value={layoutValue(model, 'support_url') ?? ''}
              onChange={(value) => dispatch({ type: 'LAYOUT', slot: 'support_url', value })}
            />
          </section>

          <section className="cui-field" aria-labelledby="cui-h-navigation">
            <h2 className="cui-section-title" id="cui-h-navigation">
              {translate('customization-ui.section.navigation')}
            </h2>
            <NavigationOrderField
              translate={translate}
              items={context.navigationItems}
              order={order}
              announcement={announcement}
              onMove={(move) => {
                setAnnouncement(
                  translate('customization-ui.navigation.moved', {
                    item: move.id,
                    position: move.toIndex + 1,
                    total: order.length,
                  }),
                );
                dispatch({
                  type: 'LAYOUT',
                  slot: 'navigation_order',
                  value: moveTo(order, move.id, move.toIndex).join(','),
                });
              }}
            />
          </section>

          <section className="cui-field" aria-labelledby="cui-h-topbar">
            <h2 className="cui-section-title" id="cui-h-topbar">
              {translate('customization-ui.section.topbar')}
            </h2>
            <TopbarSlotsField
              translate={translate}
              selected={topbar}
              onChange={(change) =>
                dispatch({ type: 'LAYOUT', slot: 'topbar_slots', value: change.next.join(',') })
              }
            />
          </section>

          <section className="cui-field" aria-labelledby="cui-h-findings">
            <h2 className="cui-section-title" id="cui-h-findings">
              {translate('customization-ui.section.findings')}
            </h2>
            <p className="cui-status" role="status" aria-live="polite" data-cui-status>
              {statusLine(model, translate)}
            </p>
            {model.refusal === null ? null : (
              <p className="cui-refusal" role="alert" data-cui-refusal={model.refusal}>
                {translate('customization-ui.status.refused', {
                  reason: translate(`customization-ui.refusal.${model.refusal}`),
                })}
              </p>
            )}
            {model.schemaViolations.length === 0 ? null : (
              <ul className="cui-findings" data-cui-schema-violations>
                {model.schemaViolations.map((violation) => (
                  <li className="cui-finding" key={violation}>
                    <p className="cui-finding__detail">{violation}</p>
                  </li>
                ))}
              </ul>
            )}
            {model.verdict.findings.length === 0 ? (
              <p className="cui-contrast" data-cui-findings="none">
                {translate('customization-ui.findings.none')}
              </p>
            ) : (
              <ul
                className="cui-findings"
                data-cui-findings={String(model.verdict.findings.length)}
              >
                {model.verdict.findings.map((finding, index) => (
                  <li
                    className="cui-finding"
                    key={`${finding.code}-${index}`}
                    data-cui-finding={finding.code}
                  >
                    <span className="cui-finding__code">{finding.code}</span>
                    <p className="cui-finding__detail">{finding.detail}</p>
                    <p className="cui-finding__reason">
                      {FINDING_REASONS[finding.code as FindingCode] ??
                        translate(`customization-ui.option.${finding.code}`)}
                    </p>
                    {finding.measured_ratio === null ? null : (
                      <p className="cui-contrast" data-cui-ratio={finding.code}>
                        {`${translate('customization-ui.contrast.measured')} ${finding.measured_ratio} / ${String(finding.required_ratio)}`}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="cui-navigation__row" data-cui-actions>
              <button
                type="button"
                className="cui-button cui-button--primary"
                data-cui-publish
                disabled={!publishable}
                {...(publishable ? {} : { 'aria-describedby': 'cui-publish-gate' })}
                onClick={() => dispatch({ type: 'PUBLISH', revision: nextRevision(model) })}
              >
                {translate('customization-ui.action.publish')}
              </button>
              <button
                type="button"
                className="cui-button"
                data-cui-discard
                onClick={() => {
                  setAnnouncement('');
                  dispatch({ type: 'DISCARD' });
                }}
              >
                {translate('customization-ui.action.discard')}
              </button>
              <p className="cui-visually-hidden" id="cui-publish-gate">
                {model.verdict.findings.length === 0
                  ? translate('customization-ui.findings.none')
                  : translate('customization-ui.findings.count', {
                      count: model.verdict.findings.length,
                    })}
              </p>
            </div>
          </section>

          {/* The empty state lives *inside* the section rather than replacing it. Rendered as a
              replacement it was a bare paragraph outside every landmark, which axe reports as
              `region` — and a component whose only content on a first run is an unlandmarked
              sentence is a component whose first run reads worst. */}
          <TransferPanel
            context={transferContext}
            draft={model.draft}
            translate={translate}
            {...(props.onExport === undefined ? {} : { onFile: props.onExport })}
            // The one place the two models meet. The panel hands back a plan's draft; the editor
            // installs it through the same `revalidateDraft` a host-supplied draft goes through, so
            // an import is validated again at the moment it is applied and not only when it was
            // planned. A plan forged in memory is therefore re-judged here, against the draft in
            // hand, rather than trusted because somebody called it a plan.
            onApply={(imported) =>
              setModel((current) => revalidateDraft(current, imported, context))
            }
          />

          <section className="cui-field" aria-labelledby="cui-h-history">
            <h2 className="cui-section-title" id="cui-h-history">
              {translate('customization-ui.section.history')}
            </h2>
            {model.published.length === 0 ? (
              <p className="cui-contrast" data-cui-history="empty">
                {translate('customization-ui.history.empty')}
              </p>
            ) : (
              <ul className="cui-history" data-cui-history={String(model.published.length)}>
                {[...model.published].reverse().map((publication) => (
                  <li
                    className="cui-history__row"
                    key={publication.revision}
                    data-cui-revision={publication.revision}
                  >
                    <span className="cui-history__revision">{publication.revision}</span>
                    {publication.revision === model.currentRevision ? (
                      <span className="cui-ramp__reason" data-cui-live>
                        {translate('customization-ui.history.current')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="cui-button"
                        data-cui-rollback={publication.revision}
                        onClick={() =>
                          dispatch({
                            type: 'ROLLBACK',
                            toRevision: publication.revision,
                            reason: 'operator_request',
                            rollbackId: proposedRollbackId(publication.revision),
                          })
                        }
                      >
                        {translate('customization-ui.action.rollback', {
                          revision: publication.revision,
                        })}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="cui-panel" aria-labelledby="cui-h-preview">
          <h2 className="cui-section-title" id="cui-h-preview">
            {translate('customization-ui.section.preview')}
          </h2>
          {view.active ? null : (
            <p className="cui-contrast" data-cui-preview-state={view.rejection ?? 'off'}>
              {view.rejection === null
                ? translate('customization-ui.preview.off')
                : translate(PREVIEW_REJECTION_KEY[view.rejection])}
            </p>
          )}
          {/* Only while a preview is actually running. "Expires in: 0s" beside a button that
              says "Start preview" reads as a preview that just died. */}
          {view.active ? (
            <p
              className="cui-preview__meta"
              data-cui-preview-seconds={String(view.remainingSeconds)}
            >
              {`${translate('customization-ui.field.previewSeconds')}: ${String(view.remainingSeconds)}s`}
            </p>
          ) : null}
          <button
            type="button"
            className="cui-button"
            data-cui-preview-start
            disabled={view.active}
            onClick={() => dispatch({ type: 'START_PREVIEW' })}
          >
            {translate('customization-ui.preview.start')}
          </button>
          <PreviewPane
            model={model}
            appearance={appearance}
            companyId={props.companyId}
            now={now}
            translate={translate}
          />
        </aside>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------- the helpers */

/**
 * The navigation order the editor shows.
 *
 * A draft with no `navigation_order` override shows the platform's order unchanged, so the list
 * is never empty and the move buttons are never disabled against a null. A draft that *does*
 * override it shows its own comma-separated ids, filtered to the published set so a draft
 * arriving from outside cannot make the editor render an item the platform never published.
 */
function navigationOrder(model: EditorModel, context: EditorContext): readonly string[] {
  const raw = layoutValue(model, 'navigation_order');
  if (raw === null) return context.navigationItems;
  const published = new Set(context.navigationItems);
  const requested = raw.split(',').filter((id) => published.has(id));
  const seen = new Set<string>();
  const ordered = requested.filter((id) => (seen.has(id) ? false : (seen.add(id), true)));
  return [...ordered, ...context.navigationItems.filter((id) => !seen.has(id))];
}

const moveTo = (order: readonly string[], id: string, toIndex: number): readonly string[] => {
  const from = order.indexOf(id);
  if (from === -1) return order;
  const next = [...order];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return order;
  next.splice(Math.max(0, Math.min(next.length, toIndex)), 0, moved);
  return next;
};

/**
 * Propose the next revision id.
 *
 * `publish()` re-checks the digest and the supersedes pointer and throws if either disagrees, so
 * this is a proposal rather than an allocation — a host that owns revision ids passes its own.
 * The *shape* is not cosmetic, though: the contract's `revision` pattern is Crockford base32
 * between 10 and 26 characters, which excludes I, L, O, U **and** V. The obvious
 * `REV0001CUSTOMIZATION` fails it twice over, and a draft whose ids are not contract-shaped is
 * refused by the schema check before a publication is even attempted — so the editor would have
 * refused its own draft for a reason that looks like a platform bug.
 */
export function proposedRevision(publications: readonly unknown[]): string {
  const ordinal = String(publications.length + 1).padStart(6, '0');
  return `CSTM${ordinal}`;
}

/** Propose a rollback id from the revision being restored. Same alphabet, same 10–26 length. */
export const proposedRollbackId = (toRevision: string): string => `CSTR${toRevision}`.slice(0, 26);

const nextRevision = (model: EditorModel): string => proposedRevision(model.published);

const statusLine = (model: EditorModel, translate: Translator): string => {
  if (model.phase === 'published') {
    return translate('customization-ui.status.published', {
      revision: model.currentRevision,
    });
  }
  if (model.phase === 'rolled_back') {
    return translate('customization-ui.status.rolledBack', {
      revision: model.currentRevision,
    });
  }
  if (model.refusal !== null) {
    return translate('customization-ui.status.refused', {
      reason: translate(`customization-ui.refusal.${model.refusal}`),
    });
  }
  if (admitsPublication(model.verdict)) return translate('customization-ui.status.passing');
  return translate('customization-ui.status.failing', {
    count: model.verdict.findings.length,
  });
};

export { canPublishModel as canPublish, isReseedable };
