# Changelog

All notable changes to Emberwright are listed here. Versions follow semantic versioning while the project is in beta.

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
