// @ottili/foundation-customization-ui — subpath "./model"
//
// The editor's working state: a draft, the verdict that describes it, the publication history,
// and the live preview grant. One pure reducer, no state machine of its own.
//
// Ported from `foundation-2.1 foundation-customization-ui/src/model.ts`, and the port is mostly a
// list of what could not come with it:
//
//   2.1 drove a `CustomizationDocument` (branding / theme / shell sections) through
//   `validateCustomization` from its own `@ottili/foundation-customization` package. That package
//   does not exist on this line and that document shape is not this line's contract. The
//   equivalent here is a `FoundationCustomizationCustomizationDraft` — `theme_id`, `seeds[]`,
//   `layout[]` — validated by `validateDraft` from `@ottili/foundation-design/customization`.
//   The *shape* of the port is the same: every edit re-validates, and the publish gate is derived
//   from the live verdict rather than from a flag that a stale event could leave set.
//
//   2.1's `canPublish` came from its own reducer's `CustomizationEditorState`. There is no such
//   state machine on this line, and inventing one would have been the duplication the task
//   forbids. `canPublish` here is `admitsPublication(verdict)` from the contract module — the
//   same function `publish()` itself calls, so the button and the operation cannot disagree.
//
//   2.1's publish was a `setTimeout`-free local fiction: it appended a revision string to an
//   array. Here it calls `publish()` and `rollback()`, which throw typed refusals, and a refusal
//   is rendered with its `reason_code` rather than swallowed.
//
// What is genuinely carried over is the invariant 2.1's header was most careful about, and which
// is easy to lose in a rewrite: **the draft the UI shows and the verdict the UI gates on are
// always the same draft.** `publish()` refuses a verdict whose `draft_digest` is not the draft's
// own `content_digest` (`digest_mismatch`), so every `EDIT` recomputes the digest and then
// validates *that* object. A verdict can therefore never outlive the edit it was about.

import { canonicalDigest, type JsonValue } from '@ottili/contracts-core/canonical';
import { validate, type SchemaViolation } from '@ottili/contracts-core/validate';
import {
  CUSTOMIZATION_DRAFT_SCHEMA,
  PREVIEW_MAX_SECONDS,
  previewRejection,
  type PreviewRejection,
} from '@ottili/contracts-core/foundation-customization';
import { admitsPublication } from '@ottili/foundation-contracts/design';
import type {
  FoundationCustomizationCustomizationDraft,
  FoundationCustomizationLayoutOverride,
  FoundationCustomizationPreviewRecord,
  FoundationCustomizationPublication,
  FoundationCustomizationRollback,
  FoundationCustomizationSeedOverride,
  FoundationCustomizationValidationFinding,
  FoundationCustomizationValidationVerdict,
} from '@ottili/foundation-contracts/design';
import {
  PublicationRefused,
  RollbackRefused,
  publish,
  rollback,
  validateDraft,
} from '@ottili/foundation-design/customization';

export const MODULE_ID = 'ottili.foundation.customization-ui/model' as const;

/** A layout slot the editor is allowed to write. Narrower than the contract enum, on purpose. */
export type EditableLayoutSlot =
  | 'logo_url'
  | 'favicon_url'
  | 'support_url'
  | 'navigation_order'
  | 'topbar_slots'
  | 'density_default'
  | 'navigation_variant';

export interface EditorContext {
  readonly companyId: string;
  readonly actorId: string;
  /** The revision the shell is rendering right now. A draft whose base differs is stale. */
  readonly currentRevision: string;
  /** Every navigation id the platform published for this product. A draft may reorder these. */
  readonly navigationItems: readonly string[];
  /** Injected clock. Nothing in this file reads `Date.now()` directly, so tests are not time-dependent. */
  readonly now: () => Date;
}

export type EditorPhase = 'editing' | 'published' | 'rolled_back' | 'refused';

/**
 * A running preview.
 *
 * The full `FoundationCustomizationPreviewRecord`, not a lookalike of it. An earlier draft of
 * this file carried only the three fields `previewRejection` reads, which would have meant the
 * editor held a preview the platform could never have issued: the schema also requires
 * `preview_id` and `actor_id`, and a preview without an actor is not attributable to anybody. It
 * is built to be schema-valid and validated as such in the tests.
 */
export type PreviewGrant = FoundationCustomizationPreviewRecord;

export interface EditorModel {
  readonly draft: FoundationCustomizationCustomizationDraft;
  readonly verdict: FoundationCustomizationValidationVerdict;
  readonly published: readonly FoundationCustomizationPublication[];
  readonly currentRevision: string;
  readonly phase: EditorPhase;
  /** `reason_code` of the refusal that ended the last publish/rollback, or null. */
  readonly refusal: PublicationRefused['reason_code'] | RollbackRefused['reason_code'] | null;
  readonly rollbackRecord: FoundationCustomizationRollback | null;
  readonly preview: PreviewGrant | null;
  /** Set when the draft itself violates the contract schema, as opposed to failing validation. */
  readonly schemaViolations: readonly string[];
}

/* --------------------------------------------------------------------------- draft identity */

/**
 * The digest a draft is published under.
 *
 * The contract's `content_digest` describes the draft, and a self-describing digest is
 * impossible, so the rule is fixed here and stated once: the digest is taken over the draft with
 * `content_digest` removed. Everything else — `draft_id`, `company_id`, `base_revision`,
 * `theme_id`, `seeds`, `layout`, `created_by`, `created_at` — is covered, so editing a seed or a
 * navigation order changes it and doing nothing does not.
 *
 * This is a package decision, not a contract one: nothing in `foundation-customization.v2` says
 * which fields the digest covers. It is stated here rather than guessed at three call sites
 * because a digest that covered a different field set at each of them would still produce a
 * `pass` and would still be wrong. It is RFC 8785 (`canonicalDigest`), so the Python side can
 * reproduce it byte for byte.
 */
export function draftDigest(
  draft: Omit<FoundationCustomizationCustomizationDraft, 'content_digest'>,
): string {
  const { content_digest: _omit, ...body } = draft as FoundationCustomizationCustomizationDraft;
  return canonicalDigest(body as unknown as JsonValue);
}

/* ------------------------------------------------------------------------------- the model */

/**
 * Contract violations of the draft itself, as rendered strings.
 *
 * `validateDraft` answers "may this be published"; this answers "is this a customization draft
 * at all". They are different questions and only the second one catches a malformed value: the
 * `seeds[].seed_srgb` pattern in the schema is a three-character string the validator never looks
 * at, and `draftFindings`'s `layout` switch ends in `default: break`, so a slot outside the enum
 * is silently ignored by validation and caught only here. Publishing is refused while this is
 * non-empty, so a draft that could not be stored is also a draft that cannot be published.
 */
const schemaViolationsOf = (draft: unknown): readonly string[] =>
  validate(CUSTOMIZATION_DRAFT_SCHEMA, draft).map(
    (v: SchemaViolation) => `${v.path} ${v.keyword}: ${v.message}`,
  );

/**
 * Re-run the validator over a draft.
 *
 * `currentRevision` is the model's own belief about what is live, not `context.currentRevision`.
 * That distinction is the whole reason a second publish is possible at all: the prop is read once,
 * at mount, and a `PUBLISH` moves the live revision without the host re-rendering. Validating
 * against the stale prop would make every finding after the first publish be
 * `base_revision_stale`, and the editor would look broken after doing exactly the right thing.
 */
const revalidate = (
  draft: FoundationCustomizationCustomizationDraft,
  context: EditorContext,
  currentRevision: string,
): Pick<EditorModel, 'verdict' | 'schemaViolations'> => {
  // The draft handed to the validator is the same object the digest was taken over, so
  // `verdict.draft_digest === draft.content_digest` holds by construction rather than by care.
  const verdict = validateDraft({
    draft,
    currentRevision,
    navigationItems: context.navigationItems,
    now: context.now(),
  });
  return Object.freeze({ verdict, schemaViolations: schemaViolationsOf(draft) });
};

/** A fresh draft from the live revision, carrying no overrides at all. */
export function startDraft(
  context: EditorContext,
  draftId: string,
): FoundationCustomizationCustomizationDraft {
  const body = {
    draft_id: draftId,
    company_id: context.companyId,
    base_revision: context.currentRevision,
    theme_id: 'ottili',
    seeds: [],
    layout: [],
    created_by: context.actorId,
    created_at: context.now().toISOString(),
  };
  return Object.freeze({ ...body, content_digest: draftDigest(body) });
}

export function initialEditorModel(
  context: EditorContext,
  options: {
    readonly draftId?: string;
    readonly history?: readonly FoundationCustomizationPublication[];
  } = {},
): EditorModel {
  const draft = startDraft(context, options.draftId ?? 'DRF0000000000000000000000');
  return Object.freeze({
    draft,
    ...revalidate(draft, context, context.currentRevision),
    published: Object.freeze([...(options.history ?? [])]),
    currentRevision: context.currentRevision,
    phase: 'editing',
    refusal: null,
    rollbackRecord: null,
    preview: null,
  });
}

/**
 * Replace the draft with one the host supplied, and re-run both checks over it.
 *
 * Not an event, because "this is the draft" is not a user action: it is a host restoring a saved
 * one or picking up a collaborator's. The verdict and the schema result are recomputed exactly as
 * an `EDIT` would recompute them, so a loaded draft is never rendered on a claim about a document
 * the editor did not read. `recomputeDigest` is deliberately *not* applied: the digest is part of
 * the contract of the draft as stored, and rewriting it would make the editor's verdict cover a
 * document nobody published rather than the one that was handed to it.
 */
export function revalidateDraft(
  model: EditorModel,
  draft: FoundationCustomizationCustomizationDraft,
  context: EditorContext,
): EditorModel {
  return Object.freeze({
    ...model,
    draft,
    ...revalidate(draft, context, model.currentRevision),
    phase: 'editing',
    refusal: null,
  });
}

/* ---------------------------------------------------------------------------- the events */

export type EditorEvent =
  | { readonly type: 'THEME'; readonly themeId: string }
  | { readonly type: 'SEED'; readonly ramp: string; readonly seedSrgb: string }
  | { readonly type: 'CLEAR_SEED'; readonly ramp: string }
  | { readonly type: 'LAYOUT'; readonly slot: EditableLayoutSlot; readonly value: string }
  | { readonly type: 'CLEAR_LAYOUT'; readonly slot: EditableLayoutSlot }
  | { readonly type: 'PUBLISH'; readonly revision: string }
  | {
      readonly type: 'ROLLBACK';
      readonly toRevision: string;
      /** The contract's closed enum, not a free string: five reasons, no others. */
      readonly reason: FoundationCustomizationRollback['reason'];
      readonly rollbackId: string;
    }
  | { readonly type: 'DISCARD' }
  | { readonly type: 'START_PREVIEW' }
  | { readonly type: 'STOP_PREVIEW' }
  | { readonly type: 'CLEAR_REFUSAL' };

/** The one place a draft is rebuilt, so the digest is never stale on any path. */
function recommit(
  draft: FoundationCustomizationCustomizationDraft,
  change: {
    readonly theme_id?: string;
    readonly base_revision?: string;
    readonly seeds?: readonly FoundationCustomizationSeedOverride[];
    readonly layout?: readonly FoundationCustomizationLayoutOverride[];
  },
): FoundationCustomizationCustomizationDraft {
  const body = {
    draft_id: draft.draft_id,
    company_id: draft.company_id,
    base_revision: change.base_revision ?? draft.base_revision,
    theme_id: change.theme_id ?? draft.theme_id,
    seeds: change.seeds ?? draft.seeds,
    layout: change.layout ?? draft.layout,
    created_by: draft.created_by,
    created_at: draft.created_at,
  };
  return Object.freeze({ ...body, content_digest: draftDigest(body) });
}

const upsertLayout = (
  layout: readonly FoundationCustomizationLayoutOverride[],
  slot: EditableLayoutSlot,
  value: string,
): readonly FoundationCustomizationLayoutOverride[] => {
  const without = layout.filter((entry) => entry.slot !== slot);
  return Object.freeze([...without, Object.freeze({ slot, value })]);
};

const upsertSeed = (
  seeds: readonly FoundationCustomizationSeedOverride[],
  ramp: string,
  seedSrgb: string,
): readonly FoundationCustomizationSeedOverride[] => {
  const without = seeds.filter((entry) => entry.ramp !== ramp);
  return Object.freeze([...without, Object.freeze({ ramp, seed_srgb: seedSrgb })]);
};

/**
 * The reduction.
 *
 * Every branch that touches the draft ends in `recommit` + `revalidate`, and every branch that
 * can be refused leaves the model in `refused` with a `reason_code` rather than throwing. A
 * reducer that threw would make a refusal a crash; the whole point of the typed refusals in
 * `foundation-design` is that a caller *renders* them.
 */
export function reduceEditor(
  model: EditorModel,
  event: EditorEvent,
  context: EditorContext,
): EditorModel {
  switch (event.type) {
    case 'THEME': {
      const draft = recommit(model.draft, { theme_id: event.themeId });
      return freeze({
        ...model,
        draft,
        ...revalidate(draft, context, model.currentRevision),
        phase: 'editing',
      });
    }
    case 'SEED': {
      const draft = recommit(model.draft, {
        seeds: upsertSeed(model.draft.seeds, event.ramp, event.seedSrgb),
      });
      return freeze({
        ...model,
        draft,
        ...revalidate(draft, context, model.currentRevision),
        phase: 'editing',
      });
    }
    case 'CLEAR_SEED': {
      const draft = recommit(model.draft, {
        seeds: model.draft.seeds.filter((entry) => entry.ramp !== event.ramp),
      });
      return freeze({
        ...model,
        draft,
        ...revalidate(draft, context, model.currentRevision),
        phase: 'editing',
      });
    }
    case 'LAYOUT': {
      const draft = recommit(model.draft, {
        layout: upsertLayout(model.draft.layout, event.slot, event.value),
      });
      return freeze({
        ...model,
        draft,
        ...revalidate(draft, context, model.currentRevision),
        phase: 'editing',
      });
    }
    case 'CLEAR_LAYOUT': {
      const draft = recommit(model.draft, {
        layout: model.draft.layout.filter((entry) => entry.slot !== event.slot),
      });
      return freeze({
        ...model,
        draft,
        ...revalidate(draft, context, model.currentRevision),
        phase: 'editing',
      });
    }
    case 'START_PREVIEW': {
      const issued = context.now();
      return freeze({
        ...model,
        preview: Object.freeze({
          preview_id: `${model.draft.draft_id}P`,
          draft_id: model.draft.draft_id,
          company_id: context.companyId,
          actor_id: context.actorId,
          issued_at: issued.toISOString(),
          expires_at: new Date(issued.getTime() + PREVIEW_MAX_SECONDS * 1000).toISOString(),
          // The digest, not the id: editing a draft while its preview is open must invalidate
          // the preview, and an id survives an edit while a digest does not.
          draft_digest: model.draft.content_digest,
        }),
      });
    }
    case 'STOP_PREVIEW':
      return freeze({ ...model, preview: null });
    case 'CLEAR_REFUSAL':
      return freeze({ ...model, refusal: null, phase: 'editing' });
    case 'DISCARD': {
      const draft = recommit(model.draft, { theme_id: 'ottili', seeds: [], layout: [] });
      return freeze({
        ...model,
        draft,
        ...revalidate(draft, context, model.currentRevision),
        phase: 'editing',
        refusal: null,
        preview: null,
      });
    }
    case 'PUBLISH': {
      // The operation, not a local fiction. `publish()` throws on the three ways a publication
      // could be a lie, and each of them becomes a rendered reason_code rather than a swallowed
      // rejection or a revision string appended to an array.
      try {
        const publication = publish({
          draft: model.draft,
          verdict: model.verdict,
          revision: event.revision,
          supersedes: model.draft.base_revision,
          currentRevision: model.currentRevision,
          actorId: context.actorId,
          now: context.now(),
        });
        // Rebase the draft onto what was just published. Without this the draft still claims to
        // supersede the pre-publication revision, so the *second* publish is refused with
        // `supersedes_mismatch` — correct, and useless: an editor that can only ever publish once
        // is a bug that looks like a refusal. `publish()` compares `supersedes` against what is
        // live, so the rebased draft is the one that is actually true.
        const rebased = recommit(model.draft, { base_revision: publication.revision });
        return freeze({
          ...model,
          draft: rebased,
          ...revalidate(rebased, context, publication.revision),
          published: Object.freeze([...model.published, publication]),
          currentRevision: publication.revision,
          phase: 'published',
          refusal: null,
          rollbackRecord: null,
        });
      } catch (error) {
        if (!(error instanceof PublicationRefused)) throw error;
        return freeze({ ...model, phase: 'refused', refusal: error.reason_code });
      }
    }
    case 'ROLLBACK': {
      try {
        const record = rollback({
          companyId: context.companyId,
          publications: model.published,
          toRevision: event.toRevision,
          currentRevision: model.currentRevision,
          reason: event.reason,
          rollbackId: event.rollbackId,
          actorId: context.actorId,
          now: context.now(),
        });
        return freeze({
          ...model,
          currentRevision: record.to_revision,
          phase: 'rolled_back',
          refusal: null,
          rollbackRecord: record,
        });
      } catch (error) {
        if (!(error instanceof RollbackRefused)) throw error;
        return freeze({ ...model, phase: 'refused', refusal: error.reason_code });
      }
    }
    default:
      return model;
  }
}

function freeze<M extends EditorModel>(model: M): M {
  return Object.freeze(model);
}

/* ------------------------------------------------------------------------------ selectors */

export type PublishRefusalReason = PublicationRefused['reason_code'];
export type RollbackRefusalReason = RollbackRefused['reason_code'];

/**
 * Whether the publish button is enabled.
 *
 * `admitsPublication` rather than a local flag, for the reason in the module header: it is the
 * predicate `publish()` itself applies, so a button that is enabled and an operation that would
 * be refused cannot come apart. A verdict over zero measured pairs passes for the same reason an
 * empty test suite does, and this is the call that refuses it.
 */
export function canPublish(model: EditorModel): boolean {
  return model.schemaViolations.length === 0 && admitsPublication(model.verdict);
}

export type PreviewState = {
  readonly active: boolean;
  readonly rejection: PreviewRejection | null;
  readonly remainingSeconds: number;
};

/**
 * Whether the preview may still be rendered, and for how much longer.
 *
 * The three refusals come from the contract module, not from arithmetic in this file: expiry,
 * a preview belonging to another company, and a draft edited after the preview started. The
 * company argument is passed in by the caller rather than read from the grant, so a caller that
 * trusts a client-supplied company id passes that id here and is refused — the grant is what is
 * checked *against* it, never what supplies it.
 */
export function previewState(model: EditorModel, now: Date, company: string): PreviewState {
  if (model.preview === null) {
    return Object.freeze({ active: false, rejection: null, remainingSeconds: 0 });
  }
  const rejection = previewRejection(model.preview, now, company, model.draft.content_digest);
  const remaining = Math.max(
    0,
    Math.ceil((Date.parse(model.preview.expires_at) - now.getTime()) / 1000),
  );
  return Object.freeze({
    active: rejection === null,
    rejection,
    remainingSeconds: remaining,
  });
}

/** The live revision this model is editing against, i.e. what a publish would supersede. */
export const liveRevision = (model: EditorModel): string => model.currentRevision;

/** Findings grouped by code, preserving the contract's order within a code. */
export function findingsByCode(
  verdict: FoundationCustomizationValidationVerdict,
): ReadonlyMap<string, readonly FoundationCustomizationValidationFinding[]> {
  const grouped = new Map<string, FoundationCustomizationValidationFinding[]>();
  for (const finding of verdict.findings) {
    const bucket = grouped.get(finding.code);
    if (bucket === undefined) grouped.set(finding.code, [finding]);
    else bucket.push(finding);
  }
  return grouped;
}

/** The `layout` entry for a slot, or null. The editor reads the draft through this, never by index. */
export function layoutValue(model: EditorModel, slot: EditableLayoutSlot): string | null {
  return model.draft.layout.find((entry) => entry.slot === slot)?.value ?? null;
}
