import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");
const stage = join(dist, "emberwright");
const zipPath = join(dist, "emberwright.zip");

rmSync(dist, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });

const include = [
  "module.json",
  "LICENSE",
  "README.md",
  "CHANGELOG.md",
  "styles",
  "templates",
  "lang",
  "scripts",
  "packages"
];

for (const entry of include) {
  const from = join(root, entry);
  if (!existsSync(from)) throw new Error(`Missing package path: ${entry}`);
  cpSync(from, join(stage, entry), { recursive: true });
}

const packed = spawnSync("python3", ["-c", `
import os, zipfile
stage = ${JSON.stringify(stage)}
zip_path = ${JSON.stringify(zipPath)}
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for folder, _, files in os.walk(stage):
        for name in files:
            full = os.path.join(folder, name)
            rel = os.path.relpath(full, stage)
            zf.write(full, rel)
`], { encoding: "utf8" });

if (packed.status !== 0) {
  console.error(packed.stderr);
  process.exit(packed.status ?? 1);
}

cpSync(join(root, "module.json"), join(dist, "module.json"));
console.log(`packed ${zipPath}`);
