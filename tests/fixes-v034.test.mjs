import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { parseCharacter } from "../packages/engine/character.mjs";
import { knownComponents } from "../packages/engine/compose.mjs";
import { applySpellbookImport, exportSpellbookFile, planSpellbookImport } from "../packages/engine/spellbook.mjs";

const L5 = "/workspace/emberwright-preview/test-characters/level5-pyromancer.json";
const EXPORT_NO_ID = "/home/box/Downloads/fvtt-Actor-emberwright-test-cqbj3tyLZrQo7Cme.json";

test("planner export keeps the actor id from a Foundry v14 export that omits _id", { skip: !fs.existsSync(EXPORT_NO_ID) }, () => {
  const character = parseCharacter(fs.readFileSync(EXPORT_NO_ID, "utf8"));
  const file = exportSpellbookFile({ actor: { id: character.id, name: character.name }, spellbook: { name: "b", spells: [] } });
  assert.equal(file.actor.id, "cqbj3tyLZrQo7Cme");
  const match = planSpellbookImport(file, [{ id: "cqbj3tyLZrQo7Cme", name: "Someone Else" }, { id: "other", name: character.name }]);
  assert.equal(match.match.reason, "id");
  assert.equal(match.match.actor.id, "cqbj3tyLZrQo7Cme");
});

test("import flags saved spells the actor can't cast", { skip: !fs.existsSync(L5) }, async () => {
  const character = parseCharacter(fs.readFileSync(L5, "utf8"));
  const actor = { ...character, id: character.id, isOwner: true, setFlag: async (m, k, v) => { actor.written = v; } };
  const book = { format: "emberwright", version: 1, actor: { id: character.id, name: character.name }, spellbook: { name: "Book", spells: [
    { rune: "flame", gesture: "touch", inflection: "" },
    { rune: "oblivion", gesture: "cone", inflection: "reshape" },
    { rune: "earth", gesture: "arrow", inflection: "" },
    { rune: "storm", gesture: "arrow", inflection: "emberHeart" },
    { rune: "not-a-rune", gesture: "arrow", inflection: "" }
  ] } };
  const plan = planSpellbookImport(book, [actor]);
  assert.equal(plan.warnings.length, 4);
  const written = await applySpellbookImport(actor, book, { confirmed: true, user: { isGM: true, id: "gm" } });
  assert.equal(written.spells.length, 5);
  assert.deepEqual(written.warnings.map((w) => w.id), [
    "spell.oblivion.cone.reshape", "spell.earth.arrow.none", "spell.storm.arrow.emberHeart", "spell.not-a-rune.arrow.none"
  ]);
});

test("Runesmith loot is listed but not counted as a known rune", { skip: !fs.existsSync(L5) }, () => {
  const known = knownComponents(parseCharacter(fs.readFileSync(L5, "utf8")));
  assert.equal(known.runes.some((r) => r.id === "earth"), false);
  assert.equal(known.runesmith.some((r) => r.id === "earth"), true);
  assert.equal(known.gestures.some((g) => g.id === "touch"), true);
});
