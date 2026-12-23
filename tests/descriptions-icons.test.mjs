import test from "node:test";
import assert from "node:assert/strict";
import { MECHANICS_GESTURES, MECHANICS_INFLECTIONS, MECHANICS_RUNES } from "../packages/engine/catalog.mjs";
import {
  GESTURE_DESCRIPTIONS,
  GESTURE_ICONS,
  INFLECTION_DESCRIPTIONS,
  INFLECTION_ICONS,
  RUNE_DESCRIPTIONS,
  RUNE_ICONS,
  componentDescription,
  describeSpell,
  iconSvgMarkup,
  parseCharacter,
  previewSpell
} from "../packages/engine/index.mjs";

test("every Crucible rune, gesture, and inflection has a non-empty plain-English description", () => {
  for (const id of Object.keys(MECHANICS_RUNES)) {
    const desc = componentDescription("rune", id);
    assert.ok(desc.length >= 20, `missing or short rune description for ${id}`);
    assert.equal(desc, RUNE_DESCRIPTIONS[id]);
  }
  for (const id of Object.keys(MECHANICS_GESTURES)) {
    const desc = componentDescription("gesture", id);
    assert.ok(desc.length >= 20, `missing or short gesture description for ${id}`);
    assert.equal(desc, GESTURE_DESCRIPTIONS[id]);
  }
  for (const id of Object.keys(MECHANICS_INFLECTIONS)) {
    const desc = componentDescription("inflection", id);
    assert.ok(desc.length >= 20, `missing or short inflection description for ${id}`);
    assert.equal(desc, INFLECTION_DESCRIPTIONS[id]);
  }
  assert.equal(Object.keys(RUNE_DESCRIPTIONS).length, 12);
  assert.equal(Object.keys(GESTURE_DESCRIPTIONS).length, 17);
  assert.equal(Object.keys(INFLECTION_DESCRIPTIONS).length, 24);
});

test("every rune, gesture, and inflection has original SVG icon shapes and valid markup", () => {
  for (const id of Object.keys(MECHANICS_RUNES)) {
    assert.ok(Array.isArray(RUNE_ICONS[id]) && RUNE_ICONS[id].length > 0, `missing rune icon for ${id}`);
    const svg = iconSvgMarkup("rune", id);
    assert.match(svg, /^<svg[^>]*viewBox="0 0 24 24"[^>]*>.*<\/svg>$/);
  }
  for (const id of Object.keys(MECHANICS_GESTURES)) {
    assert.ok(Array.isArray(GESTURE_ICONS[id]) && GESTURE_ICONS[id].length > 0, `missing gesture icon for ${id}`);
  }
  for (const id of Object.keys(MECHANICS_INFLECTIONS)) {
    assert.ok(Array.isArray(INFLECTION_ICONS[id]) && INFLECTION_ICONS[id].length > 0, `missing inflection icon for ${id}`);
  }
});

test("describeSpell builds accurate plain-English summaries for offensive, restorative, and inflected spells", () => {
  const actor = parseCharacter({
    _id: "fixture-desc-01",
    name: "Fixture Arcanist",
    type: "hero",
    system: { abilities: { intellect: { base: 4 }, wisdom: { base: 3 }, presence: { base: 2 } } },
    items: [
      { _id: "r1", name: "Rune: Flame", type: "talent", system: { spellcraft: "flame" } },
      { _id: "r2", name: "Rune: Life", type: "talent", system: { spellcraft: "life" } },
      { _id: "r3", name: "Rune: Soul", type: "talent", system: { spellcraft: "soul" } },
      { _id: "g1", name: "Gesture: Arrow", type: "talent", system: { spellcraft: "arrow" } },
      { _id: "g2", name: "Gesture: Touch", type: "talent", system: { spellcraft: "touch" } },
      { _id: "i1", name: "Signborn Lineage", type: "talent", system: { spellcraft: "emberGlyphspeak" } },
      { _id: "i2", name: "Inflection: Reach", type: "talent", system: { spellcraft: "reach" } }
    ]
  });

  const glyphFlame = previewSpell(actor, { rune: "flame", gesture: "arrow", inflection: "emberGlyphspeak" });
  const glyphText = describeSpell(glyphFlame, { rune: "flame", gesture: "arrow", inflection: "emberGlyphspeak" });
  assert.match(glyphText, /60 ft/);
  assert.match(glyphText, /8 fire damage/);
  assert.match(glyphText, /Reflex/);
  assert.match(glyphText, /Glyphspeak/);
  assert.match(glyphText, /−2 Action, \+1 Heroism/);

  const lifeArrow = previewSpell(actor, { rune: "life", gesture: "arrow" });
  const lifeText = describeSpell(lifeArrow, { rune: "life", gesture: "arrow" });
  assert.match(lifeText, /60 ft/);
  assert.match(lifeText, /restoring 8 Health \(healing\)/);

  const soulTouch = previewSpell(actor, { rune: "soul", gesture: "touch" });
  const soulText = describeSpell(soulTouch, { rune: "soul", gesture: "touch" });
  assert.match(soulText, /restoring 4 Morale \(rallying\)/);
});
