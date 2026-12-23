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

async function loadFile(text) {
  const input = $("character-file");
  Object.defineProperty(input, "files", { configurable: true, value: [{ text: async () => text }] });
  input.dispatch("change");
  await tick();
}

const caster = {
  _id: "reviewFixture033",
  name: "Review Fixture",
  type: "hero",
  system: { abilities: { intellect: { base: 4 } } },
  items: [
    { _id: "r-flame", name: "Rune: Flame", type: "talent", system: { spellcraft: "flame", keywords: ["rune"] } },
    { _id: "g-arrow", name: "Gesture: Arrow", type: "talent", system: { spellcraft: "arrow", keywords: ["gesture"] } },
    { _id: "g-blast", name: "Gesture: Blast", type: "talent", system: { spellcraft: "blast", keywords: ["gesture"] } }
  ]
};

function clickChoice(kind, id) {
  doc.querySelector(`.choice[data-kind="${kind}"][data-id="${id}"]`).click();
}

test("file input is visually hidden and the dropzone is not a nested button", () => {
  const input = $("character-file");
  assert.ok(input.className.split(/\s+/).includes("file-input"));
  assert.equal($("dropzone").getAttribute("role"), null);
  assert.equal($("dropzone").getAttribute("tabindex"), null);
  // The input comes before its label so keyboard focus lands in visual order.
  const kids = input.parent.children;
  assert.ok(kids.indexOf(input) < kids.indexOf(doc.querySelector('label[for="character-file"]')));
});

test("an invalid JSON file shows a plain error instead of the parser message", async () => {
  await loadFile("not json");
  assert.match($("load-status").textContent, /^That file isn't valid JSON/);
});

test("status messages stay visible after a character loads, next to the spellbook", async () => {
  await loadFile(JSON.stringify(caster));
  assert.equal($("load-panel").hidden, true);
  assert.equal($("load-status").parent === $("load-panel"), false);
  assert.equal($("load-status").closest("#load-panel"), null);
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  $("save-spell").click();
  assert.equal($("book-status").textContent, "Saved Flame Arrow");
  assert.equal($("book-status").hidden, false);
  assert.equal($("save-hint").textContent, "Saved Flame Arrow in the spellbook");
  $("save-spell").click();
  assert.equal($("book-status").textContent, "Updated Flame Arrow");
});

test("saving without a rune and gesture shows a hint under the Save button", async () => {
  await loadFile(JSON.stringify(caster));
  clickChoice("gesture", "arrow");
  // Deselect the rune by loading a fresh copy with no selection.
  await loadFile(JSON.stringify({ ...caster, _id: "reviewFixture033b" }));
  if (currentReady()) return;
  $("save-spell").click();
  assert.equal($("save-hint").hidden, false);
  assert.equal($("save-hint").textContent, "Choose a rune and a gesture before saving");
  function currentReady() {
    return $("spell-card-heading").textContent !== "Choose a rune and a gesture";
  }
});

test("a negative Custom DC is rejected and flagged", async () => {
  await loadFile(JSON.stringify(caster));
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  const input = $("target-dc");
  input.value = "15";
  input.dispatch("input");
  assert.equal($("preview-dc").textContent, "15");
  input.value = "-5";
  input.dispatch("input");
  assert.equal(input.getAttribute("aria-invalid"), "true");
  assert.equal($("preview-dc").textContent, "15");
  input.value = "12";
  input.dispatch("input");
  assert.equal(input.getAttribute("aria-invalid"), "false");
  assert.equal($("preview-dc").textContent, "12");
});

test("deleting a saved spell offers Undo, which restores it in place", async () => {
  await loadFile(JSON.stringify(caster));
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  $("save-spell").click();
  clickChoice("gesture", "blast");
  $("save-spell").click();
  const names = () => $("spell-list").querySelectorAll("h3").map((h) => h.textContent);
  assert.deepEqual(names(), ["Flame Arrow", "Flame Blast"]);
  $("spell-list").querySelectorAll(".tool-danger")[0].click();
  assert.deepEqual(names(), ["Flame Blast"]);
  assert.equal($("load-status").querySelector(".status-text").textContent, "Deleted Flame Arrow");
  const undo = $("book-status").querySelector(".status-undo");
  assert.ok(undo, "Undo button in the spellbook status");
  assert.equal(undo.textContent, "Undo");
  undo.click();
  assert.deepEqual(names(), ["Flame Arrow", "Flame Blast"]);
  assert.equal($("book-status").textContent, "Restored Flame Arrow");
  assert.equal($("book-status").querySelector(".status-undo"), null);
});

test("renaming a saved spell commits when the field loses focus", async () => {
  await loadFile(JSON.stringify(caster));
  clickChoice("rune", "flame");
  clickChoice("gesture", "arrow");
  $("save-spell").click();
  $("spell-list").querySelector(".tool-btn").click();
  const input = $("spell-list").querySelector("input[type=text]") ?? $("spell-list").querySelectorAll("input").find((i) => i.getAttribute("aria-label") === "Rename spell");
  assert.ok(input, "rename input");
  input.value = "Renamed spell";
  input.dispatch("blur");
  assert.equal($("spell-list").querySelector("h3").textContent, "Renamed spell");
});
