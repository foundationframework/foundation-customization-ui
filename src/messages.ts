// @ottili/foundation-customization-ui — subpath "./messages"
//
// The editor's own copy (Blueprint ch. 57), in English and German.
//
// This package ships a catalogue rather than reaching into `foundation-design/messages` for its
// own copy, and that is a decision with a cost worth naming. `foundation-design`'s catalogue is the
// platform's single message source and this file is a second one — but it is a second one over a
// *disjoint* key space, not a competing answer to the same question. Every key here is
// `customization-ui.*`; not one of them is a `foundation.*` key, and the translator below refuses
// to shadow a platform key. So the invariant a ratchet can check is exact: the key sets are
// disjoint, and a key that exists in both is a bug rather than an override.
//
// The alternative — adding forty keys to the platform catalogue — would have made this package
// depend on a file it does not own, in a lane that does not own it, and would have put the
// customization editor's copy in every product's bundle whether or not the product has an editor.
//
// `FINDING_REASONS` is the part that is not merely copy. A finding code is the contract's
// vocabulary; a reason is the sentence that says *why* the thing is refused, and an editor that
// renders `ramp_not_reseedable` with no reason has refused a request without explaining itself.
// The reasons are written once, here, against the 16 codes the
// `foundation-customization.v2` schema declares, and `findingReason()` is total over that enum —
// so a 17th code is a typecheck error rather than a blank line in the UI.

export type CustomizationUiMessageKey =
  | 'customization-ui.editor.title'
  | 'customization-ui.editor.lead'
  | 'customization-ui.section.palette'
  | 'customization-ui.section.layout'
  | 'customization-ui.section.branding'
  | 'customization-ui.section.navigation'
  | 'customization-ui.section.topbar'
  | 'customization-ui.section.preview'
  | 'customization-ui.section.findings'
  | 'customization-ui.section.contrast'
  | 'customization-ui.section.history'
  | 'customization-ui.section.transfer'
  | 'customization-ui.field.theme'
  | 'customization-ui.field.ramp'
  | 'customization-ui.field.seed'
  | 'customization-ui.field.seed.help'
  | 'customization-ui.field.measured'
  | 'customization-ui.field.appearance'
  | 'customization-ui.field.ratio'
  | 'customization-ui.field.navigationVariant'
  | 'customization-ui.field.densityDefault'
  | 'customization-ui.field.logoUrl'
  | 'customization-ui.field.faviconUrl'
  | 'customization-ui.field.supportUrl'
  | 'customization-ui.field.navigationOrder'
  | 'customization-ui.field.topbarSlots'
  | 'customization-ui.field.previewSeconds'
  | 'customization-ui.field.importFile'
  | 'customization-ui.field.diffPath'
  | 'customization-ui.field.diffChange'
  | 'customization-ui.field.diffFrom'
  | 'customization-ui.field.diffTo'
  | 'customization-ui.ramp.locked'
  | 'customization-ui.ramp.lockedCount'
  | 'customization-ui.ramp.reseedable'
  | 'customization-ui.seed.invalid'
  | 'customization-ui.seed.untouched'
  | 'customization-ui.contrast.pass'
  | 'customization-ui.contrast.failing'
  | 'customization-ui.contrast.measured'
  | 'customization-ui.contrast.unattributed'
  | 'customization-ui.transfer.lead'
  | 'customization-ui.transfer.fileHelp'
  | 'customization-ui.transfer.dismiss'
  | 'customization-ui.transfer.exported'
  | 'customization-ui.transfer.exportRefused'
  | 'customization-ui.transfer.refused'
  | 'customization-ui.transfer.planned'
  | 'customization-ui.transfer.identical'
  | 'customization-ui.transfer.diffCaption'
  | 'customization-ui.transfer.crossCompany'
  | 'customization-ui.transfer.applyReady'
  | 'customization-ui.transfer.applyGated'
  | 'customization-ui.transfer.change.added'
  | 'customization-ui.transfer.change.removed'
  | 'customization-ui.transfer.change.changed'
  | 'customization-ui.transfer.refusal.missing_permission'
  | 'customization-ui.transfer.refusal.unsupported_transfer_version'
  | 'customization-ui.transfer.refusal.foreign_contract'
  | 'customization-ui.transfer.refusal.malformed'
  | 'customization-ui.transfer.refusal.carries_secrets'
  | 'customization-ui.transfer.refusal.draft_not_storable'
  | 'customization-ui.transfer.refusal.validation_failed'
  | 'customization-ui.navigation.moveUp'
  | 'customization-ui.navigation.moveDown'
  | 'customization-ui.navigation.position'
  | 'customization-ui.navigation.protected'
  | 'customization-ui.navigation.moved'
  | 'customization-ui.navigation.empty'
  | 'customization-ui.topbar.required'
  | 'customization-ui.topbar.reason'
  | 'customization-ui.preview.start'
  | 'customization-ui.preview.active'
  | 'customization-ui.preview.expired'
  | 'customization-ui.preview.stale'
  | 'customization-ui.preview.companyMismatch'
  | 'customization-ui.preview.off'
  | 'customization-ui.action.export'
  | 'customization-ui.action.import'
  | 'customization-ui.action.applyImport'
  | 'customization-ui.action.publish'
  | 'customization-ui.action.rollback'
  | 'customization-ui.action.discard'
  | 'customization-ui.status.editing'
  | 'customization-ui.status.passing'
  | 'customization-ui.status.failing'
  | 'customization-ui.status.published'
  | 'customization-ui.status.rolledBack'
  | 'customization-ui.status.refused'
  | 'customization-ui.findings.none'
  | 'customization-ui.findings.count'
  | 'customization-ui.refusal.verdict_not_passing'
  | 'customization-ui.refusal.digest_mismatch'
  | 'customization-ui.refusal.supersedes_mismatch'
  | 'customization-ui.refusal.target_never_published'
  | 'customization-ui.refusal.target_is_current'
  | 'customization-ui.refusal.company_mismatch'
  | 'customization-ui.history.empty'
  | 'customization-ui.history.current'
  | 'customization-ui.preview.sample.name'
  | 'customization-ui.preview.sample.status'
  | 'customization-ui.preview.sample.raised'
  | 'customization-ui.swatch.choose'
  | 'customization-ui.option.default'
  | 'customization-ui.option.compact'
  | 'customization-ui.option.comfortable'
  | 'customization-ui.option.spacious'
  | 'customization-ui.option.rail'
  | 'customization-ui.option.collapsed';

export const EN: Readonly<Record<CustomizationUiMessageKey, string>> = Object.freeze({
  'customization-ui.editor.title': 'Customization',
  'customization-ui.editor.lead':
    'Draft a company palette and layout. Every edit is measured against the accessibility floor in all four appearances before it can be published.',
  'customization-ui.section.palette': 'Palette',
  'customization-ui.section.layout': 'Layout',
  'customization-ui.section.branding': 'Branding',
  'customization-ui.section.navigation': 'Navigation order',
  'customization-ui.section.topbar': 'Topbar',
  'customization-ui.section.preview': 'Live preview',
  'customization-ui.section.findings': 'Findings',
  'customization-ui.section.contrast': 'Measured contrast',
  'customization-ui.field.measured': 'Pair',
  'customization-ui.field.appearance': 'Appearance',
  'customization-ui.field.ratio': 'Measured / required',
  'customization-ui.section.history': 'Publication history',
  'customization-ui.field.theme': 'Base theme',
  'customization-ui.field.ramp': 'Palette ramp',
  'customization-ui.field.seed': 'Seed value',
  'customization-ui.field.seed.help': 'A six-digit sRGB hex, for example #1d4ed8.',
  'customization-ui.field.navigationVariant': 'Navigation variant',
  'customization-ui.field.densityDefault': 'Default density',
  'customization-ui.field.logoUrl': 'Logo URL',
  'customization-ui.field.faviconUrl': 'Favicon URL',
  'customization-ui.field.supportUrl': 'Support URL',
  'customization-ui.field.navigationOrder': 'Order',
  'customization-ui.field.topbarSlots': 'Topbar slots',
  'customization-ui.field.previewSeconds': 'Preview expires in',
  'customization-ui.ramp.locked': 'Not re-seedable',
  'customization-ui.ramp.lockedCount':
    '{count} further ramps are not re-seedable, and cannot be. Open to see which and why.',
  'customization-ui.ramp.reseedable': 'Re-seedable',
  'customization-ui.seed.invalid':
    'Not a six-digit sRGB hex, so it has not been added to the draft.',
  'customization-ui.seed.untouched': 'Inherited from the base theme',
  'customization-ui.contrast.pass': 'Measured, above the floor',
  'customization-ui.contrast.failing': 'Below the floor',
  'customization-ui.contrast.measured': 'Measured',
  'customization-ui.contrast.unattributed':
    'Two or more seeds interact; no single one of them explains this on its own.',
  'customization-ui.navigation.moveUp': 'Move {item} up',
  'customization-ui.navigation.moveDown': 'Move {item} down',
  'customization-ui.navigation.position': '{item}, position {position} of {total}',
  'customization-ui.navigation.protected': 'Protected: {reason}',
  'customization-ui.navigation.moved': '{item} moved to position {position} of {total}.',
  'customization-ui.navigation.empty':
    'The platform published no navigation for this product, so there is nothing to reorder.',
  'customization-ui.topbar.required': 'Required',
  'customization-ui.topbar.reason':
    'Cannot be removed by a customization: an absent switcher and a switcher that says "one company" are not the same thing to somebody holding two.',
  'customization-ui.preview.start': 'Start preview',
  'customization-ui.preview.active': 'Previewing this draft. {seconds}s left.',
  'customization-ui.preview.expired': 'The preview has expired.',
  'customization-ui.preview.stale': 'The draft changed after this preview started.',
  'customization-ui.preview.companyMismatch': 'The preview belongs to another company.',
  'customization-ui.preview.off': 'No preview is running.',
  'customization-ui.section.transfer': 'Export and import',
  'customization-ui.transfer.lead':
    'A customization can leave the platform as a file and come back. An import is read, checked and previewed before anything is applied — it never reaches the draft on its own.',
  'customization-ui.transfer.fileHelp':
    'Choose an exported file, then read it. Nothing is parsed until you ask for it, and a refused file stays chosen so you can see what was objected to.',
  'customization-ui.transfer.dismiss': 'Clear',
  'customization-ui.transfer.exported':
    'Exported. This draft carries {count} seed override(s) and no credential-shaped content.',
  'customization-ui.transfer.exportRefused':
    'Not exported. This draft carries credential-shaped content, and a file that leaves the platform must not.',
  'customization-ui.transfer.refused': 'That file was not imported.',
  'customization-ui.transfer.planned':
    'Preview: {count} measured pair(s) in all four appearances. This file came from company {origin}.',
  'customization-ui.transfer.identical': 'This import would change nothing.',
  'customization-ui.transfer.diffCaption':
    'What applying this import would change, one field at a time.',
  'customization-ui.transfer.crossCompany':
    'This file came from another company. It will be re-scoped to yours, and the draft that replaces yours will be recorded as yours.',
  'customization-ui.transfer.applyReady': 'Read the changes above, then apply.',
  'customization-ui.transfer.applyGated': 'Read the changes above before applying.',
  'customization-ui.transfer.change.added': 'Added',
  'customization-ui.transfer.change.removed': 'Removed',
  'customization-ui.transfer.change.changed': 'Changed',
  'customization-ui.transfer.refusal.missing_permission':
    'You do not have permission to change branding for this company, so that file was not read.',
  'customization-ui.transfer.refusal.unsupported_transfer_version':
    'That file was exported by a newer version of Ottili. This build will not guess at fields it does not know.',
  'customization-ui.transfer.refusal.foreign_contract':
    'That file was written against a different customization contract, so this build will not read it.',
  'customization-ui.transfer.refusal.malformed':
    'That is not a customization export, or it is not valid JSON.',
  'customization-ui.transfer.refusal.carries_secrets':
    'That file contains credential-shaped content. It was not imported, and nothing in it was repaired.',
  'customization-ui.transfer.refusal.draft_not_storable':
    'Importing that file would produce a draft the platform could not store, so it was not applied.',
  'customization-ui.transfer.refusal.validation_failed':
    'That customization would not pass the publish checks, so it was not imported.',
  'customization-ui.action.export': 'Export draft',
  'customization-ui.action.import': 'Read file',
  'customization-ui.action.applyImport': 'Apply import',
  'customization-ui.field.importFile': 'Exported file to import',
  'customization-ui.field.diffPath': 'Field',
  'customization-ui.field.diffChange': 'Change',
  'customization-ui.field.diffFrom': 'From',
  'customization-ui.field.diffTo': 'To',
  'customization-ui.action.publish': 'Publish',
  'customization-ui.action.rollback': 'Roll back to {revision}',
  'customization-ui.action.discard': 'Discard changes',
  'customization-ui.status.editing': 'Draft edited. Not published.',
  'customization-ui.status.passing': 'Draft passes the accessibility floor in every appearance.',
  'customization-ui.status.failing': 'Draft is blocked by {count} finding(s).',
  'customization-ui.status.published': 'Published as revision {revision}.',
  'customization-ui.status.rolledBack': 'Rolled back to revision {revision}.',
  'customization-ui.status.refused': 'Refused: {reason}',
  'customization-ui.findings.none': 'No findings. The draft may be published.',
  'customization-ui.findings.count': '{count} finding(s)',
  'customization-ui.refusal.verdict_not_passing': 'the draft did not pass validation',
  'customization-ui.refusal.digest_mismatch': 'the verdict describes a different draft',
  'customization-ui.refusal.supersedes_mismatch': 'the draft does not supersede the live revision',
  'customization-ui.refusal.target_never_published':
    'that revision was never published for this company',
  'customization-ui.refusal.target_is_current': 'that revision is already live',
  'customization-ui.refusal.company_mismatch': 'that revision belongs to another company',
  'customization-ui.history.empty': 'Nothing has been published for this company yet.',
  'customization-ui.history.current': 'Live',
  'customization-ui.preview.sample.name': 'Record',
  'customization-ui.preview.sample.status': 'Status',
  'customization-ui.preview.sample.raised': 'Raised surface',
  'customization-ui.swatch.choose': 'Choose {name}',
  'customization-ui.option.default': 'Default',
  'customization-ui.option.compact': 'Compact',
  'customization-ui.option.comfortable': 'Comfortable',
  'customization-ui.option.spacious': 'Spacious',
  'customization-ui.option.rail': 'Rail',
  'customization-ui.option.collapsed': 'Collapsed',
});

export const DE: Readonly<Record<CustomizationUiMessageKey, string>> = Object.freeze({
  'customization-ui.editor.title': 'Anpassung',
  'customization-ui.editor.lead':
    'Entwerfen Sie eine Firmenpalette und ein Layout. Jede Änderung wird in allen vier Erscheinungsbildern gegen die Barrierefreiheitsgrenze geprüft, bevor sie veröffentlicht werden kann.',
  'customization-ui.section.palette': 'Palette',
  'customization-ui.section.layout': 'Layout',
  'customization-ui.section.branding': 'Markierung',
  'customization-ui.section.navigation': 'Navigationsreihenfolge',
  'customization-ui.section.topbar': 'Kopfleiste',
  'customization-ui.section.preview': 'Live-Vorschau',
  'customization-ui.section.findings': 'Befunde',
  'customization-ui.section.contrast': 'Gemessener Kontrast',
  'customization-ui.field.measured': 'Paar',
  'customization-ui.field.appearance': 'Erscheinungsbild',
  'customization-ui.field.ratio': 'Gemessen / erforderlich',
  'customization-ui.section.history': 'Veröffentlichungsverlauf',
  'customization-ui.field.theme': 'Basistema',
  'customization-ui.field.ramp': 'Palettenrampe',
  'customization-ui.field.seed': 'Seed-Wert',
  'customization-ui.field.seed.help': 'Ein sRGB-Hex mit sechs Stellen, zum Beispiel #1d4ed8.',
  'customization-ui.field.navigationVariant': 'Navigationsvariante',
  'customization-ui.field.densityDefault': 'Standarddichte',
  'customization-ui.field.logoUrl': 'Logo-URL',
  'customization-ui.field.faviconUrl': 'Favicon-URL',
  'customization-ui.field.supportUrl': 'Support-URL',
  'customization-ui.field.navigationOrder': 'Reihenfolge',
  'customization-ui.field.topbarSlots': 'Kopfleisten-Platzhalter',
  'customization-ui.field.previewSeconds': 'Vorschau läuft ab in',
  'customization-ui.ramp.locked': 'Nicht neu seedbar',
  'customization-ui.ramp.lockedCount':
    '{count} weitere Rampen sind nicht neu seedbar und können es nicht sein. Öffnen, um welche und warum zu sehen.',
  'customization-ui.ramp.reseedable': 'Neu seedbar',
  'customization-ui.seed.invalid':
    'Kein sRGB-Hex mit sechs Stellen, daher nicht zum Entwurf hinzugefügt.',
  'customization-ui.seed.untouched': 'Aus dem Basistema geerbt',
  'customization-ui.contrast.pass': 'Gemessen, über der Grenze',
  'customization-ui.contrast.failing': 'Unter der Grenze',
  'customization-ui.contrast.measured': 'Gemessen',
  'customization-ui.contrast.unattributed':
    'Zwei oder mehr Seeds wirken zusammen; keiner erklärt dies für sich allein.',
  'customization-ui.navigation.moveUp': '{item} nach oben',
  'customization-ui.navigation.moveDown': '{item} nach unten',
  'customization-ui.navigation.position': '{item}, Position {position} von {total}',
  'customization-ui.navigation.protected': 'Geschützt: {reason}',
  'customization-ui.navigation.moved': '{item} auf Position {position} von {total} verschoben.',
  'customization-ui.navigation.empty':
    'Die Plattform hat für dieses Produkt keine Navigation veröffentlicht, es gibt nichts zu ordnen.',
  'customization-ui.topbar.required': 'Erforderlich',
  'customization-ui.topbar.reason':
    'Durch eine Anpassung nicht entfernbar: ein fehlender Wechsler und ein Wechsler mit der Aufschrift „ein Unternehmen“ sind für jemanden mit zwei Unternehmen nicht dasselbe.',
  'customization-ui.preview.start': 'Vorschau starten',
  'customization-ui.preview.active': 'Vorschau dieses Entwurfs. Noch {seconds}s.',
  'customization-ui.preview.expired': 'Die Vorschau ist abgelaufen.',
  'customization-ui.preview.stale': 'Der Entwurf wurde nach dem Start der Vorschau geändert.',
  'customization-ui.preview.companyMismatch': 'Die Vorschau gehört einer anderen Firma.',
  'customization-ui.preview.off': 'Es läuft keine Vorschau.',
  'customization-ui.section.transfer': 'Export und Import',
  'customization-ui.transfer.lead':
    'Eine Anpassung kann die Plattform als Datei verlassen und zurückkehren. Ein Import wird gelesen, geprüft und vor der Anwendung vorgeschaut — er gelangt nie von allein in den Entwurf.',
  'customization-ui.transfer.fileHelp':
    'Den Inhalt einer exportierten Datei hier einfügen oder eine auswählen. Eine abgelehnte Datei bleibt stehen, damit Sie sehen können, was beanstandet wurde.',
  'customization-ui.transfer.dismiss': 'Zurücksetzen',
  'customization-ui.transfer.exported':
    'Exportiert. Dieser Entwurf enthält {count} Seed-Überschreibung(en) und keine credential-ähnlichen Inhalte.',
  'customization-ui.transfer.exportRefused':
    'Nicht exportiert. Dieser Entwurf enthält credential-ähnliche Inhalte, und eine Datei, die die Plattform verlässt, darf das nicht.',
  'customization-ui.transfer.refused': 'Diese Datei wurde nicht importiert.',
  'customization-ui.transfer.planned':
    'Vorschau: {count} gemessene Paar(e) in allen vier Darstellungen. Diese Datei stammt von der Firma {origin}.',
  'customization-ui.transfer.identical': 'Dieser Import würde nichts ändern.',
  'customization-ui.transfer.diffCaption':
    'Was die Anwendung dieses Imports ändern würde, Feld für Feld.',
  'customization-ui.transfer.crossCompany':
    'Diese Datei stammt von einer anderen Firma. Sie wird auf Ihre umgestellt, und der Entwurf, der Ihren ersetzt, wird als Ihrer verzeichnet.',
  'customization-ui.transfer.applyReady':
    'Lesen Sie die Änderungen oben und wenden Sie sie dann an.',
  'customization-ui.transfer.applyGated': 'Lesen Sie die Änderungen oben, bevor Sie anwenden.',
  'customization-ui.transfer.change.added': 'Hinzugefügt',
  'customization-ui.transfer.change.removed': 'Entfernt',
  'customization-ui.transfer.change.changed': 'Geändert',
  'customization-ui.transfer.refusal.missing_permission':
    'Sie haben keine Berechtigung, die Markierung dieser Firma zu ändern, daher wurde diese Datei nicht gelesen.',
  'customization-ui.transfer.refusal.unsupported_transfer_version':
    'Diese Datei wurde von einer neueren Ottili-Version exportiert. Dieser Build rät nicht bei Feldern, die er nicht kennt.',
  'customization-ui.transfer.refusal.foreign_contract':
    'Diese Datei wurde gegen einen anderen Anpassungsvertrag geschrieben, daher liest dieser Build sie nicht.',
  'customization-ui.transfer.refusal.malformed':
    'Das ist kein Anpassungsexport oder kein gültiges JSON.',
  'customization-ui.transfer.refusal.carries_secrets':
    'Diese Datei enthält credential-ähnliche Inhalte. Sie wurde nicht importiert und nichts darin wurde repariert.',
  'customization-ui.transfer.refusal.draft_not_storable':
    'Der Import dieser Datei ergäbe einen Entwurf, den die Plattform nicht speichern könnte, daher wurde er nicht angewendet.',
  'customization-ui.transfer.refusal.validation_failed':
    'Diese Anpassung würde die Veröffentlichungsprüfungen nicht bestehen, daher wurde sie nicht importiert.',
  'customization-ui.action.export': 'Entwurf exportieren',
  'customization-ui.action.import': 'Datei lesen',
  'customization-ui.action.applyImport': 'Import anwenden',
  'customization-ui.field.importFile': 'Zu importierende Exportdatei',
  'customization-ui.field.diffPath': 'Feld',
  'customization-ui.field.diffChange': 'Änderung',
  'customization-ui.field.diffFrom': 'Von',
  'customization-ui.field.diffTo': 'Nach',
  'customization-ui.action.publish': 'Veröffentlichen',
  'customization-ui.action.rollback': 'Auf {revision} zurücksetzen',
  'customization-ui.action.discard': 'Änderungen verwerfen',
  'customization-ui.status.editing': 'Entwurf geändert. Nicht veröffentlicht.',
  'customization-ui.status.passing':
    'Der Entwurf besteht die Barrierefreiheitsgrenze in jedem Erscheinungsbild.',
  'customization-ui.status.failing': 'Der Entwurf ist durch {count} Befund(e) blockiert.',
  'customization-ui.status.published': 'Veröffentlicht als Revision {revision}.',
  'customization-ui.status.rolledBack': 'Auf Revision {revision} zurückgesetzt.',
  'customization-ui.status.refused': 'Abgelehnt: {reason}',
  'customization-ui.findings.none': 'Keine Befunde. Der Entwurf darf veröffentlicht werden.',
  'customization-ui.findings.count': '{count} Befund(e)',
  'customization-ui.refusal.verdict_not_passing': 'der Entwurf hat die Prüfung nicht bestanden',
  'customization-ui.refusal.digest_mismatch': 'der Befund beschreibt einen anderen Entwurf',
  'customization-ui.refusal.supersedes_mismatch': 'der Entwurf löst die aktive Revision nicht ab',
  'customization-ui.refusal.target_never_published':
    'diese Revision wurde für diese Firma nie veröffentlicht',
  'customization-ui.refusal.target_is_current': 'diese Revision ist bereits aktiv',
  'customization-ui.refusal.company_mismatch': 'diese Revision gehört einer anderen Firma',
  'customization-ui.history.empty': 'Für diese Firma wurde noch nichts veröffentlicht.',
  'customization-ui.history.current': 'Aktiv',
  'customization-ui.preview.sample.name': 'Datensatz',
  'customization-ui.preview.sample.status': 'Status',
  'customization-ui.preview.sample.raised': 'Erhöhte Fläche',
  'customization-ui.swatch.choose': '{name} wählen',
  'customization-ui.option.default': 'Standard',
  'customization-ui.option.compact': 'Kompakt',
  'customization-ui.option.comfortable': 'Komfortabel',
  'customization-ui.option.spacious': 'Weit',
  'customization-ui.option.rail': 'Leiste',
  'customization-ui.option.collapsed': 'Eingeklappt',
});

export const CATALOGUES = Object.freeze({ en: EN, de: DE }) as Readonly<
  Record<'en' | 'de', Readonly<Record<CustomizationUiMessageKey, string>>>
>;

/** The 16 finding codes the `foundation-customization.v2` schema declares, and nothing else. */
export type FindingCode =
  | 'ramp_not_reseedable'
  | 'ramp_unknown'
  | 'seed_unparseable'
  | 'contrast_below_floor'
  | 'focus_ring_indistinguishable'
  | 'layout_slot_unknown'
  | 'layout_value_rejected'
  | 'navigation_item_introduced'
  | 'navigation_item_hidden'
  | 'navigation_item_duplicated'
  | 'required_topbar_slot_removed'
  | 'topbar_slot_unknown'
  | 'base_revision_stale'
  | 'theme_unknown'
  | 'url_scheme_rejected'
  | 'message_key_unknown';

/**
 * Why each refusal happens, in the editor's own words.
 *
 * `Record` over a union rather than `satisfies` on a wider type, so a finding code added to the
 * contract without a line here fails the build instead of rendering an empty reason. The reasons
 * are deliberately *not* the finding `detail`s: the detail names the offending value ("ramp
 * neutral carries role neutral"), and the reason names the rule ("this ramp carries a semantic
 * role, so a tenant re-seeding it would be choosing status colours, not branding").
 */
export const FINDING_REASONS: Readonly<Record<FindingCode, string>> = Object.freeze({
  ramp_not_reseedable:
    'This ramp carries a semantic colour role. A tenant may re-brand; it may not choose what success, warning or danger look like.',
  ramp_unknown: 'No such ramp is published by the design catalogue.',
  seed_unparseable: 'A seed is one six-digit sRGB literal, and nothing else.',
  contrast_below_floor:
    'The resolved palette was measured against its contrast partner in every appearance, and one pair fell under the required ratio.',
  focus_ring_indistinguishable:
    'A focus ring that cannot be told from the surface it sits on is not a focus ring.',
  layout_slot_unknown:
    'The layout slot vocabulary is closed. An open one would store a component state list and refuse it a draft later.',
  layout_value_rejected: 'That value is not one the shell can render.',
  navigation_item_introduced:
    'A customization may reorder what the platform published. It may not contribute a route, because a route with no owner has no permission model.',
  navigation_item_hidden:
    'Naming fewer entries than the platform published is a removal, and removal is what a customization may not do.',
  navigation_item_duplicated:
    'The order is what the shell draws. A repeated entry pushes the next one down without naming what it displaced.',
  required_topbar_slot_removed:
    'The switcher, the account menu and notifications are what a person needs to know which tenant they are in. An absent switcher and a switcher that says "one company" are not the same thing to somebody holding two.',
  topbar_slot_unknown: 'No shell slot has that name.',
  base_revision_stale:
    "This draft was started from a revision that is no longer live, so publishing it would silently overwrite somebody else's work.",
  theme_unknown: 'That theme is not published.',
  url_scheme_rejected:
    "A customization URL may be an https URL only. A data: URL is an arbitrary payload rendered inside the product's own origin.",
  message_key_unknown: 'That message key is not in the catalogue.',
});

/** The reason for a finding code. Total over `FindingCode` by construction. */
export function findingReason(code: FindingCode): string {
  return FINDING_REASONS[code];
}
