import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { describeSpell, gestureDescription, parseCharacter, previewSpell } from "../packages/engine/index.mjs";
import { createFakeDom, createFakeStorage } from "./helpers/fake-dom.mjs";

const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
const doc = createFakeDom(html);
const storage = createFakeStorage();
globalThis.document = doc;
globalThis.localStorage = storage;
await import("../web/app.mjs");

const $ = (id) => doc.getElementById(id);
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));

async function loadCharacter(character) {
  const input = $("character-file");
  Object.defineProperty(input, "files", {
    configurable: true,
    value: [{ text: async () => JSON.stringify(character) }]
  });
  input.dispatch("change");
  await tick();
}

function clickChoice(kind, id) {
  const button = doc.querySelector(`.choice[data-kind="${kind}"][data-id="${id}"]`);
  assert.ok(button, `choice ${kind}:${id}`);
  button.click();
}

function clickPreset(id) {
  const button = doc.querySelector(`.preset[data-preset="${id}"]`);
  assert.ok(button, `preset ${id}`);
  button.click();
}

function checkedPreset() {
  return doc.querySelectorAll('.preset[aria-checked="true"]').map((b) => b.getAttribute("data-preset"));
}

function typeCustomDc(value) {
  const input = $("target-dc");
  input.value = String(value);
  input.dispatch("input");
}

const talent = (id, kind, spellcraft) => ({ _id: id, name: spellcraft, type: "talent", system: { spellcraft, keywords: [kind] } });

const caster = {
  _id: "qaFixtureCaster1",
  name: "QA Fixture Caster",
  type: "hero",
  system: { abilities: { intellect: { base: 4 }, wisdom: { base: 3 }, presence: { base: 2 } } },
  items: [
    talent("q-flame", "rune", "flame"),
    talent("q-life", "rune", "life"),
    talent("q-storm", "rune", "storm"),
    talent("q-arrow", "gesture", "arrow"),
    talent("q-blast", "gesture", "blast"),
    talent("q-surge", "gesture", "surge"),
    talent("q-ward", "gesture", "ward"),
    talent("q-reach", "inflection", "reach"),
    talent("q-negate", "inflection", "negate")
  ]
};

test("#2 choosing a preset or None clears a previously typed Custom DC", async () => {
  await loadCharacter(caster);
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  for (const preset of ["low", "moderate", "high", "none"]) {
    typeCustomDc(15);
    assert.equal($("target-dc").value, "15");
    assert.deepEqual(checkedPreset(), ["custom"]);
    clickPreset(preset);
    assert.equal($("target-dc").value, "", `Custom DC cleared after ${preset}`);
    assert.deepEqual(checkedPreset(), [preset]);
    if (preset !== "none") {
      assert.equal($("odds-panel").hidden, false);
      assert.match($("odds-heading").textContent, new RegExp(`^${preset[0].toUpperCase()}${preset.slice(1)} defense`));
    }
  }
  // Typing again still switches back to Custom.
  typeCustomDc(18);
  assert.deepEqual(checkedPreset(), ["custom"]);
  assert.equal($("target-dc").value, "18");
});

test("#2 saved characters from before v0.3.2 drop a stale Custom DC next to a preset", async () => {
  await loadCharacter(caster);
  const index = JSON.parse(storage.getItem("emberwright.characters"));
  const storageKey = `emberwright.character.${index[0].key}`;
  const saved = JSON.parse(storage.getItem(storageKey));
  storage.setItem(storageKey, JSON.stringify({ ...saved, targetDc: "15", targetPreset: "moderate" }));
  const select = $("character-select");
  select.value = index[0].key;
  select.dispatch("change");
  assert.deepEqual(checkedPreset(), ["moderate"]);
  assert.equal($("target-dc").value, "");
});

test("#3 clicking the active defense preset keeps it selected", async () => {
  await loadCharacter(caster);
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  for (const preset of ["low", "moderate", "high"]) {
    clickPreset(preset);
    assert.deepEqual(checkedPreset(), [preset]);
    const dcBefore = $("preview-dc")?.textContent;
    clickPreset(preset);
    assert.deepEqual(checkedPreset(), [preset], `${preset} stays selected on a second click`);
    assert.equal($("odds-panel").hidden, false, `${preset} odds stay visible`);
    if (dcBefore !== undefined) assert.equal($("preview-dc").textContent, dcBefore);
  }
  clickPreset("none");
  assert.deepEqual(checkedPreset(), ["none"]);
  assert.equal($("odds-panel").hidden, true);
  clickPreset("moderate");
  clickPreset("none");
  assert.deepEqual(checkedPreset(), ["none"]);
});

test("#4 a damaging or Negate Life Ward is never described as protective", () => {
  const actor = parseCharacter(caster);
  const describe = (selection) => describeSpell(previewSpell(actor, selection), selection);

  const negateLifeWard = { rune: "life", gesture: "ward", inflection: "negate" };
  const text = describe(negateLifeWard);
  // v0.3.4: Negate turns a damaging Ward into a harmless cleanse, so it stays protective.
  assert.match(text, /^Raises a protective self-ward, cleansing/);
  assert.equal(/, dealing/.test(text), false, text);

  // v0.3.4: Ward grants resistance and never deals damage.
  for (const selection of [{ rune: "flame", gesture: "ward" }, { rune: "storm", gesture: "ward" }, { rune: "flame", gesture: "ward", inflection: "reach" }]) {
    const wardText = describe(selection);
    assert.match(wardText, /^Raises a protective self-ward, granting \+6 /, wardText);
    assert.equal(/dealing/.test(wardText), false, wardText);
  }

  // A restorative Life Ward still reads as protective.
  const healing = describe({ rune: "life", gesture: "ward" });
  assert.match(healing, /^Raises a protective self-ward/);
  assert.match(healing, /granting \+6 Poison resistance for 1 round/);

  // The Ward chip helper text follows the same rule.
  const preview = previewSpell(actor, negateLifeWard);
  const helper = gestureDescription("ward", preview, negateLifeWard);
  assert.match(helper, /ward/i, helper);
  assert.match(helper, /1 hand, 2 Action, 1 Focus/);
  const healingSel = { rune: "life", gesture: "ward" };
  assert.match(gestureDescription("ward", previewSpell(actor, healingSel), healingSel), /^Protective self-ward/);
});

test("#5 Gesture helper text shows the effective range while Reach is active", async () => {
  const actor = parseCharacter(caster);
  const reachArrow = { rune: "flame", gesture: "arrow", inflection: "reach" };
  assert.equal(previewSpell(actor, reachArrow).range, 120);
  assert.match(gestureDescription("arrow", previewSpell(actor, reachArrow), reachArrow), /up to 120 ft with Reach \(/);
  const plainArrow = { rune: "flame", gesture: "arrow", inflection: "" };
  assert.match(gestureDescription("arrow", previewSpell(actor, plainArrow), plainArrow), /up to 60 ft/);
  // Surge: only the 15 ft length doubles, not the 10 ft width.
  const surge = { rune: "flame", gesture: "surge", inflection: "reach" };
  assert.match(gestureDescription("surge", previewSpell(actor, surge), surge), /Wide 10 ft surging line extending 22 ft with Reach forward/);
  // Ward has no range, so Reach leaves its text unchanged.
  const ward = { rune: "flame", gesture: "ward", inflection: "reach" };
  assert.equal(/with Reach/.test(gestureDescription("ward", previewSpell(actor, ward), ward)), false);

  await loadCharacter(caster);
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  assert.match($("gesture-desc").textContent, /up to 60 ft/);
  clickChoice("inflection", "reach");
  assert.equal($("preview-range").textContent, "120 ft");
  assert.match($("gesture-desc").textContent, /up to 120 ft/);
  clickChoice("gesture", "blast");
  assert.match($("gesture-desc").textContent, /up to 120 ft with Reach away/);
  clickChoice("inflection", "");
  assert.match($("gesture-desc").textContent, /up to 60 ft away/);
});
