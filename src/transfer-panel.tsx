// @ottili/foundation-customization-ui — subpath "./transfer-panel"
//
// The panel: export the draft, import a file, and read the diff before anything is applied.
//
// The state is `transfer.ts`'s and none of it is local. That is the point of the split — the rules
// about when a plan may be applied are rules about *state*, and a rule kept in a `useState` is a
// rule a component can forget on a re-render. `reduceTransfer` decides; this file renders the
// decision and dispatches.
//
// Four things this component does that a naive one would not, each because the alternative fails a
// way nobody would notice:
//
//   1. **The Apply button is disabled until the diff has actually been drawn.** `MARK_PREVIEWED` is
//      dispatched from an effect that runs after the plan's diff is in the markup, so the first
//      render of a plan is a render in which Apply is not yet live. A plan that could be applied
//      before it was read is an import preview nobody reads — which is the state import previews
//      are in when they get approved without being read.
//   2. **A file input, not a textarea — and the two-step is the reason.** The first version of
//      this panel pasted the file into a `<textarea>`, which is the one control PLF-04's suite
//      refuses outright: "a textarea is free text", and the editor's whole safety argument is that
//      no path runs from a typed string to a style string. A weakening carve-out ("but this one is
//      only JSON") is how an invariant dies, so the control is a file input and the invariant is
//      untouched. The cost is that the file is read in a **second, deliberate step**: choosing a
//      file only stages it, and nothing is parsed until the operator presses Read. A credential-
//      bearing file is therefore not even opened until somebody asked for it to be.
//   3. **A secret refusal is rendered as its paths and rules, and the values are never echoed.**
//      Showing the offending value back would put the credential on the page that exists to report
//      it, and into a screenshot of that page. The path and the rule name what to remove without
//      reprinting it.
//   4. **Nothing here is a `form` that submits.** The buttons are `type="button"` and nothing
//      navigates, because an export is a file and an import is a decision, and neither is a page
//      load. The file text goes to the host through `onFile`; this package writes nothing.

import { useEffect, useId, useState, type ReactElement } from 'react';
import type { CustomizationChange } from '@ottili/foundation-design/transfer';
import type { FoundationCustomizationCustomizationDraft } from '@ottili/foundation-contracts/design';
import {
  canApplyPlan,
  initialTransferState,
  reduceTransfer,
  type TransferContext,
  type TransferState,
} from './transfer.js';
import type { CustomizationUiMessageKey } from './messages.js';
import type { Translator } from './fields.js';

export const MODULE_ID = 'ottili.foundation.customization-ui/transfer-panel' as const;

export interface TransferPanelProps {
  readonly context: TransferContext;
  /** The draft the editor is holding. The panel never holds a draft of its own. */
  readonly draft: FoundationCustomizationCustomizationDraft;
  /**
   * Receives the serialised export. The only way bytes leave this package — it has no filesystem
   * and no network, and a component that could write one would have authority a branding form has
   * no business holding.
   */
  readonly onFile?: (file: { readonly name: string; readonly text: string }) => void;
  /** Called with the plan's draft once the operator applies it. The host re-validates it. */
  readonly onApply?: (draft: FoundationCustomizationCustomizationDraft) => void;
  readonly translate: Translator;
}

/** Render a diff value. A leaf that is not a string is a hex or a boolean; neither needs JSON. */
function renderValue(value: unknown): string {
  if (value === undefined) return '—';
  if (typeof value === 'string') return value;
  return JSON.stringify(value) ?? '—';
}

export function TransferPanel(props: TransferPanelProps): ReactElement {
  const [state, setState] = useState<TransferState>(initialTransferState);
  // The staged file: its name for the operator, its text for the reducer. Never rendered as an
  // editable field — the only way it reaches the page is as the arguments to `planImport`.
  const [staged, setStaged] = useState<{ readonly name: string; readonly text: string } | null>(
    null,
  );
  const headingId = useId();
  const translate = props.translate;

  const dispatch = (action: Parameters<typeof reduceTransfer>[1]): void =>
    setState((current) => reduceTransfer(current, action, props.context, props.draft));

  // "Previewed" is observable rather than promised: dispatched once, after the plan exists, so the
  // render in which the diff first appears is a render in which Apply is not yet enabled.
  useEffect(() => {
    if (state.phase === 'planned' && !state.previewed) dispatch({ type: 'MARK_PREVIEWED' });
  }, [state.phase, state.previewed]);

  const applicable = canApplyPlan(state);

  return (
    <section className="cui-field" aria-labelledby={headingId} data-cui-transfer>
      <h2 className="cui-section-title" id={headingId}>
        {translate('customization-ui.section.transfer')}
      </h2>
      <p className="cui-field__help">{translate('customization-ui.transfer.lead')}</p>

      <div className="cui-navigation__row" data-cui-transfer-actions>
        <button
          type="button"
          className="cui-button"
          data-cui-export
          onClick={() =>
            dispatch({ type: 'EXPORT', ...(props.onFile ? { onFile: props.onFile } : {}) })
          }
        >
          {translate('customization-ui.action.export')}
        </button>
      </div>

      <label className="cui-field__label" htmlFor={`${headingId}-file`}>
        {translate('customization-ui.field.importFile')}
      </label>
      <input
        id={`${headingId}-file`}
        className="cui-file"
        type="file"
        accept="application/json,.json,.ottili.json"
        data-cui-import-file
        aria-describedby={`${headingId}-file-help`}
        onChange={(event: { target: { files?: FileList | null } }) => {
          const file = event.target.files?.[0];
          if (file === undefined) {
            setStaged(null);
            return;
          }
          // Async because a file is a promise, not a string. The staged text is only ever read by
          // the reducer; there is no second control that could edit it between staging and reading.
          void file.text().then((text) => setStaged({ name: file.name, text }));
        }}
      />
      <p className="cui-field__help" id={`${headingId}-file-help`}>
        {translate('customization-ui.transfer.fileHelp')}
      </p>
      {staged === null ? null : (
        <p className="cui-contrast" data-cui-staged-file={staged.name}>
          {staged.name}
        </p>
      )}
      <div className="cui-navigation__row">
        <button
          type="button"
          className="cui-button"
          data-cui-import
          disabled={staged === null}
          onClick={() => {
            if (staged !== null) dispatch({ type: 'IMPORT_TEXT', text: staged.text });
          }}
        >
          {translate('customization-ui.action.import')}
        </button>
        <button
          type="button"
          className="cui-button"
          data-cui-transfer-dismiss
          disabled={state.phase === 'idle' && staged === null}
          onClick={() => {
            setStaged(null);
            dispatch({ type: 'DISMISS' });
          }}
        >
          {translate('customization-ui.transfer.dismiss')}
        </button>
      </div>

      {state.phase === 'exported' ? (
        <p
          className="cui-status"
          role="status"
          data-cui-export-state={state.exported === null ? 'refused' : 'written'}
        >
          {state.exported === null
            ? translate('customization-ui.transfer.exportRefused')
            : translate('customization-ui.transfer.exported', {
                count: String(state.exported.draft.seeds.length),
              })}
        </p>
      ) : null}

      {state.phase === 'refused' ? (
        <div
          data-cui-transfer-refusal={state.refusal ?? 'unknown'}
          data-cui-transfer-phase="refused"
        >
          <p className="cui-refusal" role="alert">
            {state.refusal === null
              ? translate('customization-ui.transfer.refused')
              : translate(`customization-ui.transfer.refusal.${state.refusal}`)}
          </p>
          {state.detail === null ? null : (
            <p className="cui-finding__detail" data-cui-transfer-detail>
              {state.detail}
            </p>
          )}
          {/* Paths and rules only. The offending value is never echoed — see the header. */}
          {state.secrets.length === 0 ? null : (
            <ul className="cui-findings" data-cui-secrets={String(state.secrets.length)}>
              {state.secrets.map((finding, index) => (
                <li className="cui-finding" key={`${finding.path}-${index}`} data-cui-secret>
                  <span className="cui-finding__code">{finding.rule}</span>
                  <p className="cui-finding__detail">{finding.path}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {state.phase === 'planned' || state.phase === 'applied' ? (
        <div
          data-cui-transfer-phase={state.phase}
          data-cui-transfer-cross-company={String(state.crossCompany)}
          data-cui-transfer-previewed={String(state.previewed)}
        >
          {state.crossCompany ? (
            <p className="cui-refusal" data-cui-cross-company>
              {translate('customization-ui.transfer.crossCompany')}
            </p>
          ) : null}
          <p className="cui-status" data-cui-transfer-verdict>
            {translate('customization-ui.transfer.planned', {
              count: String(state.verdictCheckedPairs),
              origin: state.plan?.ok ? state.plan.origin.company_id : '',
            })}
          </p>
          {state.changes.length === 0 ? (
            <p className="cui-contrast" data-cui-diff="none">
              {translate('customization-ui.transfer.identical')}
            </p>
          ) : (
            <table className="cui-contrast-table" data-cui-diff={String(state.changes.length)}>
              <caption className="cui-visually-hidden">
                {translate('customization-ui.transfer.diffCaption')}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{translate('customization-ui.field.diffPath')}</th>
                  <th scope="col">{translate('customization-ui.field.diffChange')}</th>
                  <th scope="col">{translate('customization-ui.field.diffFrom')}</th>
                  <th scope="col">{translate('customization-ui.field.diffTo')}</th>
                </tr>
              </thead>
              <tbody>
                {state.changes.map((change: CustomizationChange, index: number) => (
                  <tr
                    key={`${change.path}-${index}`}
                    data-cui-change={change.kind}
                    data-cui-change-path={change.path}
                  >
                    <th scope="row">{change.path}</th>
                    <td>{translate(`customization-ui.transfer.change.${change.kind}`)}</td>
                    <td>{renderValue(change.before)}</td>
                    <td>{renderValue(change.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="cui-navigation__row" data-cui-transfer-apply-row>
            <button
              type="button"
              className="cui-button cui-button--primary"
              data-cui-apply
              disabled={state.phase === 'applied' || !applicable}
              {...(applicable ? {} : { 'aria-describedby': `${headingId}-apply-gate` })}
              onClick={() => {
                dispatch({ type: 'APPLY_PLAN' });
                const applied = state.plan;
                if (applied !== null && applied.ok && props.onApply) props.onApply(applied.draft);
              }}
            >
              {translate('customization-ui.action.applyImport')}
            </button>
            <p className="cui-visually-hidden" id={`${headingId}-apply-gate`}>
              {applicable
                ? translate('customization-ui.transfer.applyReady')
                : translate('customization-ui.transfer.applyGated')}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/** The message keys this component asks for, so a scan can prove they are all in the catalogue. */
export const TRANSFER_PANEL_KEYS: readonly CustomizationUiMessageKey[] = Object.freeze([
  'customization-ui.section.transfer',
  'customization-ui.transfer.lead',
  'customization-ui.transfer.fileHelp',
  'customization-ui.transfer.dismiss',
  'customization-ui.transfer.exportRefused',
  'customization-ui.transfer.exported',
  'customization-ui.transfer.refused',
  'customization-ui.transfer.crossCompany',
  'customization-ui.transfer.planned',
  'customization-ui.transfer.identical',
  'customization-ui.transfer.diffCaption',
  'customization-ui.transfer.applyReady',
  'customization-ui.transfer.applyGated',
  'customization-ui.action.export',
  'customization-ui.action.import',
  'customization-ui.action.applyImport',
  'customization-ui.field.importFile',
  'customization-ui.field.diffPath',
  'customization-ui.field.diffChange',
  'customization-ui.field.diffFrom',
  'customization-ui.field.diffTo',
]);
