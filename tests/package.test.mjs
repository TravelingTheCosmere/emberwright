import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("package dry-run zip contains module files and the shared engine", () => {
  execFileSync(process.execPath, ["scripts/package.mjs"], { cwd: new URL("..", import.meta.url), stdio: "pipe" });
  const zipPath = new URL("../dist/emberwright.zip", import.meta.url);
  assert.equal(existsSync(zipPath), true);
  const listing = execFileSync("python3", ["-c", "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); print('\\n'.join(z.namelist()))", zipPath.pathname], {
    encoding: "utf8"
  });
  const names = new Set(listing.split("\n").filter(Boolean));
  const manifest = JSON.parse(readFileSync(new URL("../module.json", import.meta.url), "utf8"));
  const required = [
    "module.json",
    ...manifest.esmodules,
    ...manifest.styles,
    ...manifest.languages.map((entry) => entry.path),
    "templates/spellbook.hbs",
    "templates/import.hbs",
    "packages/engine/index.mjs",
    "LICENSE"
  ];
  for (const path of required) {
    assert.equal(names.has(path), true, `zip missing ${path}`);
  }
});

test("web build writes a Cloudflare Pages folder", () => {
  execFileSync(process.execPath, ["web/build.mjs"], { cwd: new URL("..", import.meta.url), stdio: "pipe" });
  assert.equal(existsSync(new URL("../web/dist/index.html", import.meta.url)), true);
  assert.equal(existsSync(new URL("../web/dist/engine/index.mjs", import.meta.url)), true);
  const app = readFileSync(new URL("../web/dist/app.mjs", import.meta.url), "utf8");
  assert.match(app, /\.\/engine\/index\.mjs/);
  assert.equal(existsSync(new URL("../web/dist/fonts/ibm-plex-sans-400.ttf", import.meta.url)), true);
});
