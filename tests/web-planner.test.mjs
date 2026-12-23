import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createFakeDom, createFakeStorage } from "./helpers/fake-dom.mjs";

const html = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
const doc = createFakeDom(html);
globalThis.document = doc;
globalThis.localStorage = createFakeStorage();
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

function typeName(value) {
  const input = $("spell-name");
  input.value = value;
  input.dispatch("input");
}

const casterA = {
  _id: "heroFixtureAAAA1",
  name: "Fixture Caster A",
  type: "hero",
  system: { abilities: { intellect: { base: 4 } } },
  items: [
    { _id: "a-lineage", name: "Lineage Feature", type: "talent", system: { spellcraft: "emberGlyphspeak" } },
    { _id: "a-rune", name: "Rune: Flame", type: "talent", system: { spellcraft: "flame" } },
    { _id: "a-arrow", name: "Gesture: Arrow", type: "talent", system: { spellcraft: "arrow" } }
  ]
};

const casterB = {
  _id: "heroFixtureBBBB1",
  name: "Fixture Caster B",
  type: "hero",
  system: { abilities: { wisdom: { base: 3 } } },
  items: [
    { _id: "b-rune", name: "Rune: Life", type: "talent", system: { spellcraft: "life" } },
    { _id: "b-arrow", name: "Gesture: Arrow", type: "talent", system: { spellcraft: "arrow" } }
  ]
};

test("spell card subline uses clean labels and shows Heroism when the inflection costs it", () => {
  return (async () => {
    await loadCharacter(casterA);
    assert.equal($("character-name").textContent, "Fixture Caster A");
    clickChoice("rune", "flame");
    clickChoice("gesture", "arrow");
    assert.equal($("preview-parts").textContent, "Flame · Arrow · no inflection");
    assert.equal($("preview-heroism-cell").hidden, true);
    clickChoice("inflection", "emberGlyphspeak");
    assert.equal($("spell-card-heading").textContent, "Glyphspeak Flame Arrow");
    assert.equal($("preview-parts").textContent, "Flame · Arrow · Glyphspeak");
    assert.equal($("preview-parts").textContent.includes("ember"), false);
    assert.equal($("preview-heroism-cell").hidden, false);
    assert.equal($("preview-heroism").textContent, "1");
    assert.equal($("preview-action").textContent, "1");
    assert.equal($("spell-name").value, "Glyphspeak Flame Arrow");

    // Save it, then save a plain spell, and compare the two.
    typeName("Fixture Go-To");
    doc.getElementById("save-spell").click();
    clickChoice("inflection", "");
    doc.getElementById("save-spell").click();
    const rows = [...$("spell-list").querySelectorAll(".spell-meta")].map((row) => row.textContent);
    assert.equal(rows.some((row) => row.includes("1 heroism")), true, rows.join(" | "));
    assert.equal(rows.filter((row) => row.includes("heroism")).length, 1, rows.join(" | "));
    for (const box of $("spell-list").querySelectorAll("input[type=checkbox]")) {
      box.checked = true;
      box.dispatch("change");
    }
    const compare = $("compare-board").textContent;
    assert.equal($("compare-board").hidden, false);
    assert.match(compare, /Heroism 1/);
  })();
});

test("switching characters resets the Spell name input", async () => {
  await loadCharacter(casterA);
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  typeName("Fixture Custom Name");
  assert.equal($("spell-card-heading").textContent, "Fixture Custom Name");

  // New character with no rune and gesture chosen: the old name must not linger.
  $("change-character").click();
  await loadCharacter(casterB);
  assert.equal($("character-name").textContent, "Fixture Caster B");
  assert.equal($("spell-name").value, "");
  assert.equal($("spell-card-heading").textContent, "Choose a rune and a gesture");

  // Picking the new character's components gives its own default name.
  clickChoice("rune", "life");
  clickChoice("gesture", "arrow");
  assert.equal($("spell-name").value, "Life Arrow");
  assert.equal($("spell-card-heading").textContent, "Life Arrow");
  assert.equal($("preview-damage").textContent, "8 healing");
  assert.equal($("preview-damage-label").textContent, "Healing");

  // Switching back to a saved character that already has a selection restores its default name.
  typeName("Another Custom Name");
  $("saved-characters").hidden = false;
  const select = $("character-select");
  const optionA = [...select.options].find((option) => option.textContent === "Fixture Caster A");
  select.value = optionA.value;
  select.dispatch("change");
  assert.equal($("character-name").textContent, "Fixture Caster A");
  assert.equal($("spell-name").value, "Flame Arrow");
});
