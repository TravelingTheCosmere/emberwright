import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { castComposedSpell } from "../packages/engine/cast.mjs";
import { parseCharacter } from "../packages/engine/character.mjs";
import { knownComponents, previewSpell, spellId } from "../packages/engine/compose.mjs";

const foundryHero = JSON.parse(readFileSync(new URL("./fixtures/foundry-hero.json", import.meta.url), "utf8"));
const builderHero = JSON.parse(readFileSync(new URL("./fixtures/builder-hero.json", import.meta.url), "utf8"));

const caster = {
  id: "hero-1",
  isOwner: true,
  system: {
    abilities: {
      intellect: { value: 4 },
      presence: { value: 2 },
      wisdom: { value: 3 }
    }
  },
  grimoire: {
    runes: new Map([["flame", { id: "flame" }]]),
    gestures: new Map([["touch", { id: "touch" }], ["arrow", { id: "arrow" }]]),
    inflections: new Map([["reach", { id: "reach" }]])
  },
  items: [
    { id: "rune-1", name: "Runesmith Flame", type: "loot", system: { spellcraft: "flame" }, flags: { ember: { runesmith: true } } }
  ]
};

test("spell ids follow Crucible spell.rune.gesture.inflection", () => {
  assert.equal(spellId({ rune: "flame", gesture: "touch" }), "spell.flame.touch.none");
  assert.equal(spellId({ rune: "flame", gesture: "arrow", inflection: "reach" }), "spell.flame.arrow.reach");
});

test("composer preview adds gesture and inflection cost, reach range, and target DC", () => {
  const preview = previewSpell(caster, { rune: "flame", gesture: "touch", inflection: "reach" }, {
    target: { system: { defenses: { reflex: { total: 16 } } } }
  });
  assert.equal(preview.ready, true);
  assert.equal(preview.cost.action, 3);
  assert.equal(preview.cost.focus, 2);
  assert.equal(preview.range, 2);
  assert.equal(preview.damage.base, 4);
  assert.equal(preview.damage.type, "fire");
  assert.equal(preview.defense, "reflex");
  assert.equal(preview.dc, 16);
  // Crucible: average of Intellect 4 and Presence 2, halved = round(6 / 4) = 2, plus the
  // intuitive elemental training bonus for 1 point = -2, total 0.
  assert.equal(preview.attackBonus, 0);
  const noTarget = previewSpell(caster, { rune: "flame", gesture: "touch", inflection: "reach" });
  assert.equal(noTarget.dc, null);
  assert.equal(noTarget.defense, "reflex");
});

test("known components read the grimoire, owned spellcraft items, and runesmith runes", () => {
  const known = knownComponents(caster);
  assert.equal(known.runes.some((rune) => rune.id === "flame"), true);
  assert.equal(known.gestures.some((gesture) => gesture.id === "touch"), true);
  assert.equal(known.inflections.some((inflection) => inflection.id === "reach"), true);
  assert.equal(known.runesmith[0].id, "flame");
});

test("casting uses CrucibleSpellAction.fromId", async () => {
  const calls = [];
  globalThis.crucible = {
    api: {
      models: {
        CrucibleSpellAction: {
          fromId(id, context) {
            calls.push({ id, actor: context.actor.id });
            return { use: async () => calls.push("used") };
          }
        }
      }
    }
  };
  assert.equal(await castComposedSpell(caster, { rune: "flame", gesture: "touch" }), true);
  assert.deepEqual(calls, [{ id: "spell.flame.touch.none", actor: "hero-1" }, "used"]);
  delete globalThis.crucible;
});

test("Foundry actor JSON lists only that character's spellcraft", () => {
  const character = parseCharacter(foundryHero);
  const known = knownComponents(character);
  assert.deepEqual(known.runes.map((entry) => entry.id), ["flame"]);
  assert.deepEqual(known.gestures.map((entry) => entry.id).sort(), ["arrow", "touch"]);
  assert.deepEqual(known.inflections.map((entry) => entry.id), ["reach"]);
  assert.equal(known.runesmith[0].name, "Runesmith Flame");
  assert.equal(known.runes[0].name, "Flame");
  assert.equal(known.gestures.some((entry) => entry.name === "Touch"), true);
  assert.equal(known.runes.some((entry) => entry.id === "frost"), false);
});

test("Ember Character Builder JSON lists only that character's spellcraft", () => {
  const character = parseCharacter(builderHero);
  const known = knownComponents(character);
  assert.deepEqual(known.runes.map((entry) => entry.id), ["frost"]);
  // Crucible grants Touch to anyone who knows a rune.
  assert.deepEqual(known.gestures.map((entry) => entry.id).sort(), ["ray", "touch"]);
  assert.deepEqual(known.inflections.map((entry) => entry.id), ["extend"]);
  assert.equal(known.runes[0].name, "Frost");
  assert.equal(known.gestures[0].name, "Ray");
  const preview = previewSpell(character, { rune: "frost", gesture: "ray", inflection: "extend" });
  assert.equal(preview.ready, true);
  assert.equal(preview.cost.action, 5);
  assert.equal(preview.cost.focus, 2);
  assert.equal(preview.damage.type, "cold");
});

test("parser rejects a missing character and does not invent components", () => {
  assert.throws(() => parseCharacter({ type: "adversary", name: "Foe", system: { abilities: {} } }));
  const empty = parseCharacter({
    name: "Empty Hero",
    type: "hero",
    system: { abilities: { intellect: { base: 1 } } },
    items: []
  });
  const known = knownComponents(empty);
  assert.deepEqual(known.runes, []);
  assert.deepEqual(known.gestures, []);
  assert.deepEqual(known.inflections, []);
});
