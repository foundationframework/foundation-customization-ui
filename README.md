# @ottili/foundation-customization-ui

The tenant customization editor: a company re-seeds its palette and its layout, sees the result
measured, and publishes or rolls it back — through the platform's own operations, not a local
flag.

## What it is, and what it is not

It is the _visible_ surface over logic that already exists and is not restated here:

| Concern                               | Owner                                                | Used as                                                                                                                 |
| ------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| What a draft may say                  | `@ottili/contracts-core/foundation-customization`    | `CUSTOMIZATION_DRAFT_SCHEMA`, `PREVIEW_MAX_SECONDS`, `previewRejection`, the protected-navigation and topbar-slot lists |
| Whether a draft may be published      | `@ottili/foundation-design/customization`            | `validateDraft`, `publish`, `rollback`, and their typed refusals                                                        |
| The palette and its measurements      | `@ottili/foundation-design`                          | `PLATFORM_TOKENS`, `THEMES`, `resolveSeeded`, `auditContrast`                                                           |
| Whose preferences the preview honours | `@ottili/foundation-core/customization`              | `effectiveAppearance`                                                                                                   |
| How it looks                          | `@ottili/foundation-ui`, this package's `styles.css` | tokens and layout                                                                                                       |

The package has **no rules of its own**. Every refusal it shows was decided by one of the four
rows above; if this package and the platform ever disagree, the platform is right and this is a
bug.

## The three promises

1. **No free CSS and no free script input, anywhere.** There is no `textarea`, no
   `contentEditable`, no `<script>`, no inline event-handler attribute and no `javascript:` URL in
   anything it renders. Every input is one of: a native control over a closed vocabulary, a
   six-digit sRGB literal matched against the contract's own pattern, or an https URL the platform
   then judges. A value that is not a legal seed never becomes a seed — it stays in the field and
   is reported inline.
2. **Forbidden overrides are shown with their reasons.** The thirteen ramps a customization may
   not re-seed are listed, with the semantic role each one carries. A required topbar slot renders
   checked and cannot be unchecked. A protected navigation entry is annotated in the list, before
   you move it, with the reason from the contract. Every one of the 16 finding codes in
   `foundation-customization.v2` has a reason in the catalogue.
3. **A preview is a contract object with a lifetime.** `PREVIEW_MAX_SECONDS` comes from the
   contract module and is not restated here. A preview that has expired, that belongs to another
   company, or whose draft has since been edited renders **nothing** — not a pane with a warning
   on it.

## Usage

```tsx
import { CustomizationEditor } from '@ottili/foundation-customization-ui/editor';
import { EN } from '@ottili/foundation-customization-ui/messages';
import '@ottili/foundation-ui/styles.css';
import '@ottili/foundation-customization-ui/styles.css';

<CustomizationEditor
  companyId={company.id} // the authenticated scope; the editor never derives one
  actorId={actor.id}
  currentRevision={published.revision}
  navigationItems={surface.navigationItems}
  accessibility={{ preferences, customization }}
  history={published.history}
  translate={(key, values) => localize(EN, key, values)}
/>;
```

`publish()` and `rollback()` are synchronous and in-process. A host that stores them over the wire
takes the returned publication or rollback record and sends it; the editor deliberately has no
transport of its own, because a second, unpublished copy of the publication rule is exactly the
duplication the blueprint forbids.

## Subpaths

| Subpath        | What is in it                                                  |
| -------------- | -------------------------------------------------------------- |
| `.`            | the named exports below, no wildcard                           |
| `./editor`     | `CustomizationEditor`                                          |
| `./model`      | the reducer, `draftDigest`, `previewState`, `canPublish`       |
| `./palette`    | the ramps, the swatches, `measurePalette`, `attributeContrast` |
| `./preview`    | `PreviewPane`, `usePreviewClock`                               |
| `./messages`   | `EN`, `DE`, `FINDING_REASONS`                                  |
| `./styles.css` | this package's tokens-only stylesheet                          |

## The contrast panel is a measurement, not an alarm

`validateDraft` reports a contrast _failure_. The palette panel reports the _measurements_,
passing ones included, from the same `auditContrast` over the same four appearances.

That is not a second rule, and it is not decoration: `rampFromSeed` keeps every contrast pair
above its own minimum by construction, so **the floor is not reachable by re-seeding a tenant
palette** — 4096 sampled brand seeds and 64 brand+accent pairs produced no
`contrast_below_floor` at all. A failure-only panel would therefore be almost always empty, which
is the wrong default for the control whose entire purpose is answering "is my brand colour
legible?". The measurements are shown; the failures, when a future token graph makes them
reachable, are shown too and refuse publication.

## Accessibility

Native controls throughout. A swatch is a real `<input type="radio">` in a `<fieldset>`, so the
group semantics, the arrow keys, the single tab stop and the checked state come from the browser
rather than from re-implemented `role="listbox"` handlers. Navigation order is moved with two
labelled buttons per row and never with drag. Changes are announced in a polite live region. The
stylesheet is Foundation tokens only, and the test suite asserts both that every class it renders
has a rule and that every `var(--ottili-…)` it reads is a property the platform defines.
