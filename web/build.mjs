import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const web = join(root, "web");
const dist = join(web, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const file of ["index.html", "styles.css"]) {
  cpSync(join(web, file), join(dist, file));
}
const app = readFileSync(join(web, "app.mjs"), "utf8").replace("../packages/engine/index.mjs", "./engine/index.mjs");
writeFileSync(join(dist, "app.mjs"), app);
cpSync(join(root, "packages", "engine"), join(dist, "engine"), { recursive: true });
writeFileSync(join(dist, "_headers"), "/*\n  Cache-Control: public, max-age=0, must-revalidate\n");
writeFileSync(join(dist, "robots.txt"), "User-agent: *\nAllow: /\n");
console.log(`built ${dist}`);
