import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SPELLCRAFT_KINDS, spellRecords, spellcraftKind } from "../packages/engine/catalog.mjs";
import { parseCharacter } from "../packages/engine/character.mjs";
import { knownComponents, previewSpell } from "../packages/engine/compose.mjs";

const EMBER_INFLECTIONS = [
  "emberGlyphspeak", "emberDrakonfire", "emberAbyss", "emberSignara", "emberAura",
  "emberAkon", "emberLuxarum", "emberCora", "emberPrimordis", "emberRagen",
  "emberHeart", "emberMayis", "emberOrbis"
];

function fixtureActor(items, extra = {}) {
  return {
    _id: "heroFixture00001",
    name: "Fixture Caster",
    type: "hero",
    system: {
      abilities: {
        intellect: { base: 4, increases: 0, bonus: 0 },
        presence: { base: 2, increases: 0, bonus: 0 }
      }
    },
    items,
    flags: {},
    ...extra
  };
}

const lineageActor = fixtureActor([
  { _id: "item-lineage", name: "Lineage Feature", type: "talent", system: { spellcraft: "emberGlyphspeak", keywords: [] } },
  { _id: "item-rune", name: "Rune: Flame", type: "talent", system: { spellcraft: "flame", keywords: ["playstyle.spellcraft", "spell.rune"] } },
  { _id: "item-arrow", name: "Gesture: Arrow", type: "talent", system: { spellcraft: "arrow", keywords: ["playstyle.spellcraft", "spell.gesture"] } }
]);

test("registry maps every Ember spellcraft ID to inflection", () => {
  for (const id of EMBER_INFLECTIONS) {
    assert.equal(SPELLCRAFT_KINDS[id], "inflection", id);
    assert.equal(spellcraftKind(id), "inflection", id);
  }
  assert.equal(Object.values(SPELLCRAFT_KINDS).filter((kind) => kind === "rune").length, 12);
  assert.equal(Object.values(SPELLCRAFT_KINDS).filter((kind) => kind === "gesture").length, 17);
  assert.equal(Object.values(SPELLCRAFT_KINDS).filter((kind) => kind === "inflection").length, 24);
  assert.equal(spellcraftKind("flame"), "rune");
  assert.equal(spellcraftKind("arrow"), "gesture");
  assert.equal(spellcraftKind("reach"), "inflection");
  assert.equal(spellcraftKind(""), null);
  assert.equal(spellcraftKind("customThing"), null);
  assert.equal(spellcraftKind("customThing", "Gesture: Custom"), "gesture");
});

test("Ember inflections carry their Ember costs", () => {
  const inflections = spellRecords("inflections");
  assert.deepEqual(inflections.emberGlyphspeak.cost, { action: -2, focus: 0, heroism: 1 });
  assert.equal(inflections.emberGlyphspeak.label, "Glyphspeak");
  assert.deepEqual(inflections.emberDrakonfire.cost, { action: 0, focus: 0, heroism: 1 });
  assert.deepEqual(inflections.emberAbyss.cost, { action: 0, focus: 0, heroism: 0 });
  for (const id of EMBER_INFLECTIONS.filter((entry) => !["emberGlyphspeak", "emberDrakonfire", "emberAbyss"].includes(entry))) {
    assert.deepEqual(inflections[id].cost, { action: 0, focus: 1, heroism: 0 }, id);
  }
  assert.equal(spellRecords("runes").emberGlyphspeak, undefined);
});

test("a lineage talent granting emberGlyphspeak is an inflection, not a rune", () => {
  const character = parseCharacter(lineageActor);
  assert.deepEqual(character.runes, ["flame"]);
  assert.deepEqual(character.gestures, ["arrow"]);
  assert.deepEqual(character.inflections, ["emberGlyphspeak"]);
  const known = knownComponents(character);
  assert.deepEqual(known.runes.map((entry) => entry.id), ["flame"]);
  assert.deepEqual(known.gestures.map((entry) => entry.id), ["arrow"]);
  assert.deepEqual(known.inflections.map((entry) => entry.id), ["emberGlyphspeak"]);
  assert.equal(known.inflections[0].name, "Glyphspeak");
});

test("every Ember inflection ID classifies as an inflection whatever the item is called", () => {
  for (const id of EMBER_INFLECTIONS) {
    const character = parseCharacter(fixtureActor([
      { _id: "item-x", name: "Ancestry Trait", type: "talent", system: { spellcraft: id } }
    ]));
    const known = knownComponents(character);
    assert.deepEqual(known.runes, [], id);
    assert.deepEqual(known.inflections.map((entry) => entry.id), [id], id);
  }
});

test("IDs saved under the wrong list are moved to the kind the registry assigns", () => {
  const known = knownComponents({ name: "Fixture Caster", runes: ["flame", "emberDrakonfire"], gestures: ["arrow"], inflections: [] });
  assert.deepEqual(known.runes.map((entry) => entry.id), ["flame"]);
  assert.deepEqual(known.inflections.map((entry) => entry.id), ["emberDrakonfire"]);
  assert.equal(known.inflections[0].name, "Drakonfire");
});

test("Flame + Arrow + Glyphspeak applies the Glyphspeak cost", () => {
  const character = parseCharacter(lineageActor);
  const plain = previewSpell(character, { rune: "flame", gesture: "arrow" });
  assert.deepEqual(plain.cost, { action: 3, focus: 1, heroism: 0 });
  const spoken = previewSpell(character, { rune: "flame", gesture: "arrow", inflection: "emberGlyphspeak" });
  assert.equal(spoken.ready, true);
  assert.equal(spoken.id, "spell.flame.arrow.emberGlyphspeak");
  assert.equal(spoken.name, "Glyphspeak Flame Arrow");
  assert.deepEqual(spoken.cost, { action: 1, focus: 1, heroism: 1 });
  assert.equal(spoken.dc, null);
  assert.equal(spoken.defense, "reflex");
});

const app = readFileSync(new URL("../web/app.mjs", import.meta.url), "utf8");
const css = readFileSync(new URL("../web/styles.css", import.meta.url), "utf8");

test("blank Target DC shows an em dash instead of the defense type", () => {
  assert.equal(/preview\.defense/.test(app), false);
  assert.match(app, /els\.previewDc\.textContent = preview\.dc != null \? String\(preview\.dc\) : "\u2014";/);
  assert.match(app, /`DC \$\{preview\.dc \?\? "\u2014"\}`/);
});

test("the None inflection chip only appears when the character knows an inflection", () => {
  assert.match(app, /kind === "inflection" && entries\.length > 0 \? \[\{ id: "", name: "None" \}, \.\.\.entries\] : entries/);
});

test("web buttons and inputs are at least 44px tall", () => {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  for (const [, selector, body] of rules) {
    const match = body.match(/(?:^|\s)min-height:\s*(\d+)px/);
    if (!match) continue;
    if (!/button|\.btn|input|select|\.choice|text-link/.test(selector)) continue;
    assert.ok(Number(match[1]) >= 44, `${selector.trim()} min-height ${match[1]}px`);
  }
  assert.equal(/min-height:\s*(3\d|4[0-3])px/.test(css.replace(/\.status[^}]*\}/g, "")), false);
});
