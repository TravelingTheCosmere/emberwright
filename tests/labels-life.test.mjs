import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { MECHANICS_RUNES } from "../packages/engine/catalog.mjs";
import { knownComponents, previewSpell } from "../packages/engine/compose.mjs";
import { componentLabel, costSummary, damageLabel, spellPartsLabel } from "../packages/engine/labels.mjs";

const lifeCaster = {
  name: "Fixture Life Caster",
  runes: ["life", "soul", "flame"],
  gestures: ["arrow", "touch"],
  inflections: ["negate", "emberGlyphspeak", "emberDrakonfire"]
};

test("spellcraft sublines show clean labels, never raw ember IDs", () => {
  const known = knownComponents(lifeCaster);
  assert.equal(spellPartsLabel({ rune: "flame", gesture: "arrow", inflection: "emberGlyphspeak" }, known), "Flame · Arrow · Glyphspeak");
  assert.equal(spellPartsLabel({ rune: "flame", gesture: "arrow", inflection: "emberDrakonfire" }), "Flame · Arrow · Drakonfire");
  assert.equal(spellPartsLabel({ rune: "life", gesture: "arrow", inflection: "" }), "Life · Arrow · no inflection");
  assert.equal(componentLabel("inflection", "emberHeart"), "Heart");
  assert.equal(componentLabel("inflection", "reach"), "Reach");
  // Unknown Ember-style IDs still drop the prefix.
  assert.equal(componentLabel("inflection", "emberSomethingNew"), "Something New");
  const app = readFileSync(new URL("../web/app.mjs", import.meta.url), "utf8");
  assert.match(app, /els\.previewParts\.textContent = spellPartsLabel\(state\.selection, state\.known\);/);
  assert.equal(/state\.selection\.inflection \|\| "no inflection"/.test(app), false);
});

test("Heroism cost is summarized only when a spell costs Heroism", () => {
  const spoken = previewSpell(lifeCaster, { rune: "flame", gesture: "arrow", inflection: "emberGlyphspeak" });
  const drakon = previewSpell(lifeCaster, { rune: "flame", gesture: "arrow", inflection: "emberDrakonfire" });
  const plain = previewSpell(lifeCaster, { rune: "flame", gesture: "arrow" });
  assert.equal(costSummary(spoken.cost), "1 action · 1 focus · 1 heroism");
  assert.equal(costSummary(drakon.cost, { style: "title" }), "Action 3 · Focus 1 · Heroism 1");
  assert.equal(costSummary(plain.cost), "3 action · 1 focus");
  const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
  assert.match(html, /id="preview-heroism-cell" hidden><dt>Heroism<\/dt>/);
  const book = readFileSync(new URL("../templates/spellbook.hbs", import.meta.url), "utf8");
  assert.match(book, /\{\{this\.cost\}\}/);
});

test("Life rune restores Health by default in Crucible, so Life + Arrow reads as healing", () => {
  // Crucible 0.12 spellcraft: Life has restoration: true and damageType "poison";
  // poison is only dealt when the caster picks it (Blightcaller) or uses Negate.
  assert.equal(MECHANICS_RUNES.life.restoration, true);
  assert.equal(MECHANICS_RUNES.life.damageType, "poison");
  const life = previewSpell(lifeCaster, { rune: "life", gesture: "arrow" });
  assert.equal(life.damage.total, 8);
  assert.equal(life.damage.restoration, true);
  assert.equal(damageLabel(life.damage), "8 healing");
  assert.equal(life.defense, "wounds");

  const blight = previewSpell(lifeCaster, { rune: "life", gesture: "arrow", inflection: "negate" });
  // Negate on a damaging gesture becomes a harmless cleanse in Crucible 0.12.
  assert.equal(blight.damage.cleanse, true);
  assert.equal(damageLabel(blight.damage), "Cleanse");

  const soul = previewSpell(lifeCaster, { rune: "soul", gesture: "arrow" });
  assert.equal(soul.damage.restoration, true);
  assert.equal(damageLabel(soul.damage), "8 rallying");

  const flame = previewSpell(lifeCaster, { rune: "flame", gesture: "arrow" });
  assert.equal(flame.damage.restoration, false);
  assert.equal(damageLabel(flame.damage), "8 fire");
});
