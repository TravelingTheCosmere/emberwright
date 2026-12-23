import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const manifest = JSON.parse(readFileSync(new URL("../module.json", import.meta.url), "utf8"));
const lang = JSON.parse(readFileSync(new URL("../lang/en.json", import.meta.url), "utf8"));
const license = readFileSync(new URL("../LICENSE", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const web = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");

test("module.json has the Foundry v14 Emberwright identity", () => {
  assert.equal(manifest.id, "emberwright");
  assert.equal(manifest.title, "Emberwright");
  assert.equal(manifest.version, "0.3.0");
  assert.equal(manifest.compatibility.minimum, "14.371");
  assert.equal(manifest.compatibility.verified, "14");
  assert.equal(manifest.relationships.systems[0].id, "crucible");
  assert.equal(manifest.relationships.systems[0].compatibility.minimum, "0.12.0");
  assert.equal(manifest.manifest, "https://github.com/TravelingTheCosmere/emberwright/releases/latest/download/module.json");
  assert.equal(manifest.download, "https://github.com/TravelingTheCosmere/emberwright/releases/latest/download/emberwright.zip");
});

test("Greywolf Games is credited without a personal name", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const enginePkg = JSON.parse(readFileSync(new URL("../packages/engine/package.json", import.meta.url), "utf8"));
  assert.equal(manifest.authors[0].name, "Greywolf Games");
  assert.equal(manifest.authors[0].url, "https://greywolfgames.net");
  assert.equal(pkg.author, "Greywolf Games");
  assert.equal(enginePkg.author, "Greywolf Games");
  assert.match(license, /Copyright \(c\) 2026 Greywolf Games/);
  assert.match(readme, /Greywolf Games/);
  assert.match(web, /Greywolf Games/);
  assert.equal(/Steve/.test(`${license}\n${readme}\n${web}\n${JSON.stringify(manifest)}\n${JSON.stringify(pkg)}`), false);
});

test("module scripts use Foundry v14 APIs", () => {
  const files = [
    "../scripts/main.mjs",
    "../scripts/io.mjs",
    "../scripts/spellbook-app.mjs",
    "../scripts/macros.mjs"
  ];
  const source = files.map((file) => readFileSync(new URL(file, import.meta.url), "utf8")).join("\n");
  assert.match(source, /foundry\.applications\.api/);
  assert.match(source, /DialogV2\.confirm/);
  assert.match(source, /getHeaderControlsHeroSheet/);
  assert.match(source, /getHeaderControlsActorSheetV2/);
  assert.equal(/bringToTop|getHeaderControlsActorSheet[^V]|compatibility\.minimum.: .13/.test(source), false);
  assert.equal(/v13/.test(readme), false);
});

test("web page starts empty and does not ship a rune list or sample hero", () => {
  assert.match(web, /Load a character file to see the runes, gestures, and inflections that hero knows/);
  assert.equal(/data-id="flame"|Sample Hero|Fixture Caster/.test(web), false);
  assert.equal(typeof lang.EMBERWRIGHT.Spellbook.Cast, "string");
});

test("web build stamps the footer with Beta and the package version", () => {
  execFileSync(process.execPath, ["web/build.mjs"], { cwd: new URL("..", import.meta.url), stdio: "pipe" });
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const dist = readFileSync(new URL("../web/dist/index.html", import.meta.url), "utf8");
  const version = JSON.parse(readFileSync(new URL("../web/dist/version.json", import.meta.url), "utf8"));
  assert.equal(version.version, pkg.version);
  assert.equal(version.label, `Beta ${pkg.version}`);
  assert.match(dist, new RegExp(`Beta ${pkg.version.replaceAll(".", "\\.")}`));
  assert.match(dist, /Greywolf Games/);
});
