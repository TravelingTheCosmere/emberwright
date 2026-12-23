import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const manifest = JSON.parse(readFileSync(new URL("../module.json", import.meta.url), "utf8"));
const lang = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url), "utf8"));
const license = readFileSync(new URL("../LICENSE", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const web = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");

test("module.json has the Foundry v13 Emberwright identity", () => {
  assert.equal(manifest.id, "emberwright");
  assert.equal(manifest.title, "Emberwright");
  assert.equal(manifest.compatibility.minimum, "13");
  assert.equal(manifest.relationships.systems[0].id, "crucible");
  assert.equal(manifest.manifest, "https://github.com/TravelingTheCosmere/emberwright/releases/latest/download/module.json");
  assert.equal(manifest.download, "https://github.com/TravelingTheCosmere/emberwright/releases/latest/download/emberwright.zip");
});

test("Greywolf Games is credited without a personal name", () => {
  assert.equal(manifest.authors[0].name, "Greywolf Games");
  assert.equal(manifest.authors[0].url, "https://greywolfgames.net");
  assert.match(license, /Copyright \(c\) 2026 Greywolf Games/);
  assert.match(readme, /Greywolf Games/);
  assert.match(web, /Greywolf Games/);
  assert.equal(/Steve/.test(`${license}\n${readme}\n${web}\n${JSON.stringify(manifest)}`), false);
});

test("web page starts empty and does not ship a rune list or sample hero", () => {
  assert.match(web, /No character loaded/);
  assert.equal(/data-id="flame"|Sample Hero|Fixture Caster/.test(web), false);
  assert.equal(typeof lang.EMBERWRIGHT.Spellbook.Cast, "string");
});
