import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  characterLevel,
  defensePresetDc,
  defensePresets,
  outcomeOdds,
  parseCharacter,
  previewSpell,
  targetedDefense
} from "../packages/engine/index.mjs";
import { createFakeDom, createFakeStorage } from "./helpers/fake-dom.mjs";

const caster = parseCharacter(readFileSync(new URL("./fixtures/foundry-hero.json", import.meta.url), "utf8"));
const label = (selection) => targetedDefense(previewSpell(caster, selection), selection);

test("Low / Moderate / High presets scale with the character's level", () => {
  assert.deepEqual(defensePresets(1).map((p) => p.dc), [13, 14, 16]);
  assert.deepEqual(defensePresets(2).map((p) => p.dc), [13, 14, 16]);
  assert.deepEqual(defensePresets(5).map((p) => p.dc), [14, 15, 17]);
  assert.deepEqual(defensePresets(10).map((p) => p.dc), [15, 16, 18]);
  assert.deepEqual(defensePresets(18).map((p) => p.dc), [17, 18, 20]);
  for (const level of [1, 3, 7, 12]) {
    assert.equal(defensePresetDc("low", level), 13 + Math.floor((level - 1) / 4));
    assert.equal(defensePresetDc("moderate", level), 14 + Math.floor((level - 1) / 4));
    assert.equal(defensePresetDc("high", level), 16 + Math.floor((level - 1) / 4));
  }
  // Low never sits below the lowest typical level 1 hero save (13).
  assert.ok(defensePresetDc("low", 1) >= 13);
  assert.equal(defensePresetDc("custom", 3), null);
});

test("character level comes from advancement and defaults to 1", () => {
  assert.equal(characterLevel(caster), 1);
  assert.equal(characterLevel({ system: { advancement: { level: 6 } } }), 6);
  assert.equal(characterLevel({ level: 4 }), 4);
  assert.equal(characterLevel({ system: { advancement: { level: 0 } } }), 1);
  assert.equal(characterLevel(null), 1);
  const builder = parseCharacter(readFileSync(new URL("./fixtures/builder-hero.json", import.meta.url), "utf8"));
  assert.equal(characterLevel(builder), 1);
});

test("targeted Defense label names the defense each rune is tested against", () => {
  assert.equal(label({ rune: "flame", gesture: "arrow" }).label, "vs. Reflex");
  assert.equal(label({ rune: "frost", gesture: "touch" }).label, "vs. Fortitude");
  assert.equal(label({ rune: "storm", gesture: "ray" }).label, "vs. Reflex");
  assert.equal(label({ rune: "kinesis", gesture: "arrow" }).label, "vs. Physical");
  const control = { ...caster, runes: ["control", "illusion", "oblivion", "death"] };
  for (const [rune, expected] of [["control", "vs. Will"], ["illusion", "vs. Will"], ["oblivion", "vs. Will"], ["death", "vs. Fortitude"]]) {
    const preview = previewSpell(control, { rune, gesture: "arrow" });
    assert.equal(targetedDefense(preview, { rune, gesture: "arrow" }).label, expected, rune);
  }
});

test("restorative Life and Soul spells read as Ally, and offensive when Negated", () => {
  const healer = { ...caster, runes: ["life", "soul"] };
  const life = targetedDefense(previewSpell(healer, { rune: "life", gesture: "touch" }), { rune: "life", gesture: "touch" });
  assert.equal(life.kind, "restoration");
  assert.equal(life.label, "Ally");
  assert.equal(life.detail, "Healing Threshold");
  const soulSel = { rune: "soul", gesture: "touch" };
  const soulPreview = previewSpell(healer, soulSel);
  assert.equal(soulPreview.defense, "madness");
  assert.equal(targetedDefense(soulPreview, soulSel).detail, "Rallying Threshold");
  const negated = { rune: "life", gesture: "touch", inflection: "negate" };
  // Negate on a damaging gesture is a harmless cleanse against the lowest removal DC.
  assert.equal(targetedDefense(previewSpell(healer, negated), negated).label, "vs. Removal DC");
  const ward = { rune: "life", gesture: "ward" };
  assert.equal(targetedDefense(previewSpell(healer, ward), ward).label, "Self");
});

test("self, summon, and movement gestures make no defense test", () => {
  // Step rolls and deals damage along its line in Crucible, so only Aspect and Ward make no roll.
  for (const gesture of ["aspect", "ward"]) {
    const result = label({ rune: "flame", gesture });
    assert.equal(result.kind, "none", gesture);
    assert.equal(result.label, "Self", gesture);
    assert.equal(result.usesDefense, false, gesture);
  }
  assert.equal(label({ rune: "flame", gesture: "conjure" }).label, "Summon");
  assert.equal(label({ rune: "flame", gesture: "step" }).kind, "defense");
  assert.equal(targetedDefense({ ready: false }, {}).label, "—");
});

test("outcome odds follow the 3d8 rules: exceed the defense, critical beyond 6", () => {
  const even = outcomeOdds({ bonus: 0, dc: 13, defense: "reflex" });
  // 3d8 totals: mean 13.5. Exceeding 13 is a hit.
  let hits = 0;
  let crit = 0;
  let critMiss = 0;
  for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) for (let c = 1; c <= 8; c++) {
    const t = a + b + c;
    if (t > 13) hits++;
    if (t > 19) crit++;
    if (13 - t >= 6) critMiss++;
  }
  assert.equal(even.hit + even.criticalHit, Math.round((hits / 512) * 1000) / 10);
  assert.equal(even.criticalHit, Math.round((crit / 512) * 1000) / 10);
  assert.equal(even.criticalMiss, Math.round((critMiss / 512) * 1000) / 10);
  assert.equal(even.graze, 0);
  const total = even.criticalHit + even.hit + even.miss + even.criticalMiss;
  assert.ok(Math.abs(total - 100) < 0.3, String(total));

  const tie = outcomeOdds({ bonus: 0, dc: 24 });
  assert.equal(tie.hit + tie.criticalHit, 0, "a tie is a failure");

  const physical = outcomeOdds({ bonus: 0, dc: 13, defense: "physical" });
  assert.equal(physical.graze, even.miss);
  assert.equal(physical.miss, 0);

  assert.equal(outcomeOdds({ bonus: 0, dc: null }), null);
  assert.equal(outcomeOdds({ bonus: 0, dc: "" }), null);
  const easier = outcomeOdds({ bonus: 4, dc: 13 });
  assert.ok(easier.hit + easier.criticalHit > even.hit + even.criticalHit);
});

// Web planner: presets drive the Spell Entry card.
const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
const doc = createFakeDom(html);
globalThis.document = doc;
globalThis.localStorage = createFakeStorage();
await import("../web/app.mjs");
const $ = (id) => doc.getElementById(id);
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));

test("web presets show level-scaled DCs and update the Spell Entry defense and odds", async () => {
  const input = $("character-file");
  const level5 = {
    ...JSON.parse(readFileSync(new URL("./fixtures/foundry-hero.json", import.meta.url), "utf8")),
    system: {
      advancement: { level: 5 },
      abilities: { intellect: { base: 4 }, wisdom: { base: 3 }, presence: { base: 2 } }
    },
    items: [
      { _id: "r1", name: "Rune: Flame", type: "talent", system: { spellcraft: "flame" } },
      { _id: "r2", name: "Rune: Life", type: "talent", system: { spellcraft: "life" } },
      { _id: "g1", name: "Gesture: Arrow", type: "talent", system: { spellcraft: "arrow" } },
      { _id: "g2", name: "Gesture: Touch", type: "talent", system: { spellcraft: "touch" } }
    ]
  };
  Object.defineProperty(input, "files", { configurable: true, value: [{ text: async () => JSON.stringify(level5) }] });
  input.dispatch("change");
  await tick();

  const presets = doc.querySelectorAll(".preset");
  assert.deepEqual(presets.map((b) => b.textContent), ["Low14", "Moderate15", "High17", "Custom", "None"]);

  doc.querySelector('.choice[data-kind="rune"][data-id="flame"]').click();
  doc.querySelector('.choice[data-kind="gesture"][data-id="arrow"]').click();
  assert.equal($("preview-defense").textContent, "vs. Reflex");
  assert.equal($("preview-dc").textContent, "—");
  assert.equal($("odds-panel").hidden, true);

  doc.querySelector('.preset[data-preset="moderate"]').click();
  assert.equal($("preview-dc").textContent, "15");
  assert.equal($("odds-panel").hidden, false);
  assert.match($("odds-heading").textContent, /Moderate defense 15 vs\. Reflex/);
  assert.equal($("odds-list").children.length, 4);
  assert.equal(doc.querySelector('.preset[data-preset="moderate"]').getAttribute("aria-checked"), "true");

  const dc = $("target-dc");
  dc.value = "21";
  dc.dispatch("input");
  assert.equal($("preview-dc").textContent, "21");
  assert.match($("odds-heading").textContent, /Custom defense 21/);

  doc.querySelector('.choice[data-kind="rune"][data-id="life"]').click();
  doc.querySelector('.choice[data-kind="gesture"][data-id="touch"]').click();
  assert.equal($("preview-defense").textContent, "Ally · Healing Threshold");
  assert.match($("odds-heading").textContent, /Healing Threshold 21 · 3d8/);
  assert.deepEqual($("odds-list").children.map((c) => c.children[0].textContent), ["Critical", "Restores", "Falls short", "Critical miss"]);

  doc.querySelector('.preset[data-preset="none"]').click();
  assert.equal($("odds-panel").hidden, true);
  assert.equal($("preview-dc").textContent, "—");
});
