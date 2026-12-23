# Changelog

All notable changes to Emberwright are listed here. Versions follow semantic versioning while the project is in beta.

## 0.4.1

Documentation and Foundry submission polish. No change to spell math or module behavior.

- Added the [Emberwright User Guide](docs/USER-GUIDE.md), covering the web planner, spellbook export and import, and the native Foundry integrations from v0.4.0, with new generic screenshots in `docs/images/`.
- Linked the user guide from the README and replaced the README screenshots, which still showed the Beta 0.3.3 footer, with current captures, including the Hero sheet Spellbook section.
- `module.json` now pins `download` to this release's zip (`releases/download/v0.4.1/emberwright.zip`). `manifest` stays on the stable `releases/latest/download/module.json` URL.

## 0.4.0

Native Crucible UI integrations for saved spells, styled to blend cleanly with Crucible's own sheets and dialogs.

- **Cast Window integration:** adds a native **Saved Spells** strip above the component pickers in Crucible's Cast Spell dialog (clicking a spell populates Rune, Gesture, and Inflection through Crucible's own selects) and a compact **Live Readout** below the pickers showing Cost, Range, Effect (Damage, Healing, Rallying, Resistance, or Cleanse), Target/Defense, and 3d8 hit/crit/miss odds against the character's level Moderate defense preset. Crucible's Cast Spell button and roll flow are unchanged.
- **Hero Sheet Spellbook section:** adds an idempotent native **Spellbook** section on the Hero sheet's Spells tab between Metamagic Inflections and Iconic Spells, with runtime rune icons, compact tags (and a `Can't cast` tag when uncastable), a plain **Cast** button, and `emberwright.spell` drag handles compatible with Foundry's hotbar and Command Dock.
- **Client settings toggles:** adds `castWindowIntegration` and `sheetSpellbookIntegration` client settings (both enabled by default) so players can turn either integration off.
- **Public API:** exposes `getSavedSpells`, `getSpellSummary`, `getCastReadout`, `resolveRuneIconPath`, `buildSpellDragData`, and dual-signature `castSavedSpell(actor, spellId)` on `game.modules.get("emberwright").api` for Command Dock and other add-ons.

## 0.3.4

Fixes found by checking every spell combination against Crucible 0.12.0.

- Attack bonuses now follow Crucible: the average of the rune and gesture scaling abilities, halved, plus the rune's training bonus counted as intuitive. Foundry exports now include the ancestry's starting ability values (3 primary, 2 secondary, 1 otherwise), and training is rebuilt from the background and talents because exports store no training totals.
- Negate on a damaging gesture (except Aura) is shown as a harmless cleanse against the lowest removal DC, instead of damage.
- Reach now extends Cone, Fan, Ray, and Surge by half again (for example Ray 30 ft becomes 45 ft, not 60 ft), and grows Aura, Pulse, and Sense by half. Other spells still double their range.
- Reshape costs +2 Focus.
- Step now shows its attack and damage. Aura shows its damage per turn and no roll on the cast. Strike uses the main-hand weapon's Action cost, damage, range, and scaling. Sense shows no roll. Aspect with Negate is a touch curse. Ward shows the resistance it grants (+6 to the rune's damage type for 1 round) instead of damage, so Earth Ward reads "+6 Acid resistance".
- Touch is listed for any character who knows a rune, as Crucible grants it. Runesmith items are listed but no longer counted as known runes.
- Importing a spellbook checks each spell against the actor. Spells the actor can't cast are still saved, but the import dialog lists them and the spellbook marks them "Can't cast" with the reason.
- The web planner keeps the actor id when a Foundry v14 export leaves out `_id`, so importing matches by id first and by name only as a fallback.
- The Reach helper text no longer shows doubled brackets: "up to 120 ft with Reach (1 hand, 3 Action, 1 Focus)".
- Defense presets are now Low 13, Moderate 14, High 16 at level 1, rising by 1 every 4 levels, based on real hero and adversary save ranges.
- Ember rune-locked inflections on the wrong rune are marked as unable to be cast.
- Inside Foundry, spellcraft values are read from Crucible's own SYSTEM.SPELL tables. A regression test compares 289 combinations with Crucible 0.12.0.
- Added a troubleshooting note for "A viewed Scene is required to acquire targets for this action".

## 0.3.3

- The browser's plain "Choose File" control no longer shows under the drop zone buttons. The file input is still reachable with Tab, and focus shows on the "Choose character file" button.
- The drop zone is no longer exposed as a button that contains other buttons. Keyboard users open the file picker from the "Choose character file" button.
- Status messages (loaded, saved, deleted, compare limit) were written inside the load panel, which is hidden once a character is loaded. They now appear next to the spellbook, and saving also confirms under the Save button.
- Saving a spell that is already in the book says "Updated" instead of "Saved".
- Saving without a rune and a gesture shows a hint under the Spell name field.
- Deleting a saved spell offers Undo.
- Renaming a saved spell keeps the new name when you click or tab away, not only on Enter.
- A negative or fractional Custom DC is ignored and the field is marked invalid.
- A file that is not valid JSON shows a plain error instead of the raw parser message.
- Form fields use 16px text on screens up to 860px wide, so iOS Safari does not zoom in when a field is focused.
- Rewrote the header line and the page title, and renamed the second landing step to "Compare combinations".
- Added this changelog, a contributing guide, and issue templates.

## 0.3.2

- Defense presets stay selected when clicked again. None clears the target.
- Choosing a preset or None clears a typed Custom DC.
- A Ward that deals damage, such as Negate Life Ward, is no longer described as protective.
- Gesture helper text shows the doubled range while Reach is active.

## 0.3.1

- Design pass: sentence-case labels, one ember accent, 8px and 12px corners, styled focus states, press feedback, and reduced-motion support.
- Raised the contrast of muted labels to meet WCAG AA.

## 0.3.0

- Added original SVG icons for runes, gestures, and inflections.
- Added live spell descriptions.
- Added Low, Moderate, and High target defense presets scaled to character level, with the targeted defense shown on the Spell Entry card.

## 0.2.3

- Switching characters resets the Spell name field.
- Cleaner labels under the spell title, and Heroism cost shown when an inflection costs it.
- Life rune restoration reads as healing.
