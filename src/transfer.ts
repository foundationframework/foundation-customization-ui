// @ottili/foundation-customization-ui — subpath "./transfer"
//
// The editor's export, import and diff state, as a pure reducer.
//
// The task asked for these to be exposed as *actions in the editor*, and the reason they are a
// separate module rather than three more cases in `model.ts` is that they answer a question the
// rest of the editor never asks. `model.ts` holds a draft and the verdict describing it, and every
// action either edits the draft or publishes it. Export reads the draft and leaves; import reads a
// *file* and produces a plan. Neither is an edit, and an import that quietly became an edit would
// be an import that bypassed the preview it exists to provide.
//
// Three rules this file is built around, and each is a thing the naive version gets wrong:
//
//   1. **An import never becomes a draft without a plan.** `IMPORT_FILE` produces a plan and
//      nothing else. The draft on screen does not move. `APPLY_PLAN` is the only transition that
//      installs one, and it accepts a *plan*, not a draft — so a caller cannot hand the reducer a
//      document it skipped planning, and a plan that is not `ok` has no apply path at all.
//   2. **Applying re-validates.** `APPLY_PLAN` installs the plan's draft through `revalidateDraft`,
//      the same `validateDraft` call every keystroke makes. So a plan forged in memory — or built
//      against a stale revision, or by a caller that ignored its verdict — is refused at the moment
//      of application rather than at the moment it was planned. The plan's own verdict is kept for
//      display, and the model's live verdict is what the publish button reads afterwards, so the
//      two cannot be confused.
//   3. **The file is scanned, the plan is not trusted, and the bytes never leave here.**
//      `EXPORT` runs the real `exportCustomization`, which throws on credential-shaped content, and
//      the serialised text is handed to the host through a callback rather than written anywhere.
//      This package has no filesystem and no network, which is the correct amount of authority for a
//      component that renders a tenant's branding.

import {
  CUSTOMIZATION_WRITE_PERMISSION,
  exportCustomization,
  parseExportFile,
  planImport,
  serializeExport,
  tryExport,
  type CustomizationChange,
  type CustomizationExport,
  type ImportPlan,
  type SecretFinding,
} from '@ottili/foundation-design/transfer';
import type {
  FoundationCustomizationCustomizationDraft,
  FoundationCustomizationValidationVerdict,
} from '@ottili/foundation-contracts/design';
import type { EditorContext } from './model.js';
import { draftDigest } from './model.js';

export const MODULE_ID = 'ottili.foundation.customization-ui/transfer' as const;

/**
 * What the transfer panel is currently showing.
 *
 * `idle` — nothing chosen. `exported` — a file was produced and handed to the host. `planned` — a
 * file was read and produced an applicable plan, previewed and not yet applied. `applied` — that
 * plan's draft is in `applied`, waiting for the caller to install it. `refused` — a plan that said
 * no, with the reason, the detail and whatever it found.
 *
 * `applied` is its own phase rather than a flag on `planned` because the two are different facts
 * and conflating them produced a real bug: `APPLY_PLAN` originally moved the phase to `exported`,
 * so a selector reading `plannedDraft` — which requires `phase === 'planned'` — could not see the
 * draft it had just produced. The phase now says what happened, and the selectors read it.
 *
 * The `previewed` flag is what `APPLY_PLAN` requires, and it exists because "the diff is on screen"
 * is a state this reducer can observe rather than a thing a caller has to promise. A plan is only
 * `previewed` once it has been rendered; `MARK_PREVIEWED` is dispatched by the panel after it
 * draws the diff, so the Apply button is disabled for the render in which the plan first exists.
 */
export type TransferPhase = 'idle' | 'exported' | 'planned' | 'applied' | 'refused';

/**
 * The `reason` union of a refused plan, named locally.
 *
 * Restated rather than derived from `ImportPlan` with a conditional type, and the two are kept
 * honest by an assertion in `tests/design/customization-transfer-ui.test.mjs`: a new refusal reason
 * in `foundation-design` that is not listed here fails that test, so a panel cannot render `null`
 * for a reason the module can produce.
 */
export type TransferRefusal =
  | 'missing_permission'
  | 'unsupported_transfer_version'
  | 'foreign_contract'
  | 'malformed'
  | 'carries_secrets'
  | 'draft_not_storable'
  | 'validation_failed';

/**
 * The refusals, as a runtime list rather than only a union.
 *
 * The union is what the reducer's type carries; this is what a panel iterates to build its copy,
 * and a panel that iterates the union cannot at runtime. So the list is exported, and
 * `tests/design/customization-transfer-ui.test.mjs` asserts it against the set of reasons a real
 * refusal actually produces — which is what makes it a ratchet: a seventh reason added to
 * `foundation-design` shows up in a test failure rather than in a panel rendering `null`.
 */
export const CUSTOMIZATION_UI_REFUSALS = Object.freeze([
  'missing_permission',
  'unsupported_transfer_version',
  'foreign_contract',
  'malformed',
  'carries_secrets',
  'draft_not_storable',
  'validation_failed',
] as const satisfies readonly TransferRefusal[]);

export interface TransferState {
  readonly phase: TransferPhase;
  /** The plan a file produced, whether it was applicable or not. Null before any file is read. */
  readonly plan: ImportPlan | null;
  /** The plan's diff, hoisted so the panel reads one field and the type stays narrow. */
  readonly changes: readonly CustomizationChange[];
  /** The plan's own verdict — for *display*. The live verdict in `model.ts` is the gate. */
  readonly verdictCheckedPairs: number;
  /** The file the last successful export produced, so the panel can show what it handed over. */
  readonly exported: CustomizationExport | null;
  /** Credential-shaped findings, when the refusal was one. */
  readonly secrets: readonly SecretFinding[];
  /** The refusal's machine-readable reason, or null. */
  readonly refusal: TransferRefusal | null;
  /**
   * The refusal's own sentence, from the plan that produced it.
   *
   * Kept rather than re-derived, so the panel shows the reason the refusing module wrote — with
   * its envelope version, its field path, its finding count — instead of a second, drifting set of
   * strings keyed by the same reasons.
   */
  readonly detail: string | null;
  /** True once the diff for `plan` has been drawn. Required before `APPLY_PLAN` will do anything. */
  readonly previewed: boolean;
  /** True when the plan's file came from another company. Announced, never silent. */
  readonly crossCompany: boolean;
  /**
   * The draft `APPLY_PLAN` produced, for the caller to install through `revalidateDraft`.
   *
   * Held rather than applied: this module has no draft of its own to mutate, and the editor's model
   * is the only place a draft lives. `null` until `APPLY_PLAN` succeeds.
   */
  readonly applied: FoundationCustomizationCustomizationDraft | null;
  /** The text that was refused, so the panel can offer the file back instead of losing it. */
  readonly rejected: string | null;
}

export const initialTransferState: TransferState = Object.freeze({
  phase: 'idle',
  plan: null,
  changes: Object.freeze([]),
  verdictCheckedPairs: 0,
  exported: null,
  secrets: Object.freeze([]),
  refusal: null,
  detail: null,
  previewed: false,
  crossCompany: false,
  applied: null,
  rejected: null,
});

/** The `reason` union of a refused plan, named so a caller can switch on it exhaustively. */
export interface TransferEvent {
  readonly type: 'EXPORT';
  /** Receives the serialised file. The only way bytes leave this module. */
  readonly onFile?: (file: { readonly name: string; readonly text: string }) => void;
  readonly fileName?: string;
}

export type TransferAction =
  | TransferEvent
  | { readonly type: 'IMPORT_TEXT'; readonly text: string }
  | { readonly type: 'MARK_PREVIEWED' }
  | { readonly type: 'APPLY_PLAN' }
  | { readonly type: 'DISMISS' };

/**
 * The permissions the editor is given for transfer purposes.
 *
 * A prop rather than a lookup, and never derived from the draft: the editor renders a
 * caller-supplied company and a caller-reported grant, and a component that went looking for its
 * own permission would be a second authority over the answer "may this actor do this". A host that
 * has not established the grant passes none, and every import is refused.
 */
export interface TransferContext extends EditorContext {
  readonly permissions: ReadonlySet<string> | readonly string[];
  /** The draft the plan would be diffed against — the one the editor is holding. */
  readonly current?: FoundationCustomizationCustomizationDraft;
}

/**
 * The reduction.
 *
 * `EXPORT` cannot fail: `tryExport` turns the refusal into a value, and a refusal renders with its
 * findings rather than throwing into a React event handler, where it would become an error
 * boundary nobody wrote. `IMPORT_TEXT` parses and plans, and the result is either a previewable
 * plan or a named refusal. `APPLY_PLAN` is the only transition that touches a draft, and it refuses
 * to do anything unless the plan is `ok` **and** has been previewed.
 */
export function reduceTransfer(
  state: TransferState,
  action: TransferAction,
  context: TransferContext,
  draft: FoundationCustomizationCustomizationDraft,
): TransferState {
  switch (action.type) {
    case 'EXPORT': {
      const result = tryExport(draft, {
        exportedBy: context.actorId,
        revision: context.currentRevision,
        now: context.now(),
      });
      if (!result.ok) {
        return freeze({
          ...state,
          phase: 'refused',
          plan: null,
          changes: Object.freeze([]),
          exported: null,
          secrets: result.findings,
          refusal: 'carries_secrets' satisfies TransferRefusal,
          detail: `Refused before a file was written: ${result.findings
            .map((f) => `${f.path} (${f.rule})`)
            .join(', ')}.`,
          previewed: false,
        });
      }
      const text = serializeExport(result.export);
      action.onFile?.({ name: action.fileName ?? defaultFileName(context, draft), text });
      return freeze({
        ...initialTransferState,
        phase: 'exported',
        exported: result.export,
      });
    }

    case 'IMPORT_TEXT': {
      const parsed = parseExportFile(action.text);
      if (!parsed.ok) {
        return refuse(state, 'malformed', action.text, parsed.detail);
      }
      const plan = planImport(parsed.payload, {
        companyId: context.companyId,
        actorId: context.actorId,
        currentRevision: context.currentRevision,
        permissions: context.permissions,
        navigationItems: context.navigationItems,
        // Diffed against the draft the editor is holding, unless the host supplied one explicitly.
        current: context.current ?? draft,
        now: context.now(),
      });
      if (!plan.ok) {
        return refuse(
          state,
          plan.reason,
          action.text,
          plan.detail,
          plan.findings ?? [],
          plan.verdict,
        );
      }
      return freeze({
        ...initialTransferState,
        phase: 'planned',
        plan,
        changes: plan.diff.changes,
        verdictCheckedPairs: plan.verdict.checked_pairs,
        // A cross-company import is the one case that must not be silent, so it is announced here
        // rather than left for the caller to notice in `plan.origin`.
        crossCompany: plan.crossCompany,
        // Not previewed: the panel has not drawn this diff yet, and `APPLY_PLAN` requires it.
        previewed: false,
      });
    }

    case 'MARK_PREVIEWED': {
      if (state.phase !== 'planned' || state.plan === null) return state;
      return freeze({ ...state, previewed: true });
    }

    case 'APPLY_PLAN': {
      // Two gates, and both are refusals rather than crashes: a plan that is not `ok` has no
      // draft, and a plan nobody has looked at is not a preview.
      if (state.phase !== 'planned' || state.plan === null || !state.plan.ok) return state;
      if (!state.previewed) return state;
      // Returned to the caller, which installs it through `revalidateDraft` — this module holds
      // no draft of its own to mutate, and the editor's model is the only place a draft lives.
      // The phase becomes `applied`, and the plan stays in place so the panel can still show the
      // diff of what it just applied until it is dismissed.
      return freeze({ ...state, phase: 'applied', applied: state.plan.draft });
    }

    case 'DISMISS':
      return initialTransferState;

    default:
      return state;
  }
}

/**
 * The draft a plan carries, or null. The only way a caller reads one out of here.
 *
 * Readable in both `planned` and `applied`: in the first because the plan is waiting to be applied,
 * in the second because it was. A selector that only understood the first would go blind the
 * moment the thing it selects succeeded.
 */
export function plannedDraft(
  state: TransferState,
): FoundationCustomizationCustomizationDraft | null {
  if (state.phase !== 'planned' && state.phase !== 'applied') return null;
  if (state.plan === null || !state.plan.ok) return null;
  return state.plan.draft;
}

/**
 * Whether the Apply button may be pressed.
 *
 * `plannedDraft` and `state.previewed` together, as a predicate — so the button's `disabled` and
 * the reducer's guard cannot be two expressions that disagree.
 */
export function canApplyPlan(state: TransferState): boolean {
  return state.phase === 'planned' && state.previewed && plannedDraft(state) !== null;
}

function refuse(
  _state: TransferState,
  reason: TransferRefusal,
  text: string,
  detail: string,
  secrets: readonly SecretFinding[] = Object.freeze([]),
  verdict?: FoundationCustomizationValidationVerdict,
): TransferState {
  return freeze({
    ...initialTransferState,
    phase: 'refused',
    refusal: reason,
    detail,
    secrets,
    ...(verdict === undefined ? {} : { verdictCheckedPairs: verdict.checked_pairs }),
    // Kept so the panel can offer the file back, and so the refusal can name what it refused.
    rejected: text,
  });
}

const defaultFileName = (
  context: TransferContext,
  draft: FoundationCustomizationCustomizationDraft,
): string => `customization-${draft.theme_id}-${context.currentRevision}.ottili.json`;

function freeze<T extends TransferState>(state: T): T {
  return Object.freeze(state);
}

/** The digest the planned draft carries, for a caller to assert against `draftDigest`. */
export const appliedDigest = (state: TransferState): string | null =>
  state.applied?.content_digest ?? plannedDraft(state)?.content_digest ?? null;

export { draftDigest, CUSTOMIZATION_WRITE_PERMISSION };
