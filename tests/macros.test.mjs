import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSpellDrag, spellMacroCommand } from "../scripts/macros.mjs";

test("saved spells can be dragged onto the macro bar", () => {
  const payload = parseSpellDrag({
    type: "emberwright.spell",
    actorId: "heroFoundry00001",
    spellId: "spell.flame.touch.none",
    name: "flame touch"
  });
  assert.equal(payload.spellId, "spell.flame.touch.none");
  const command = spellMacroCommand(payload);
  assert.match(command, /castSavedSpell/);
  assert.match(command, /heroFoundry00001/);
});
