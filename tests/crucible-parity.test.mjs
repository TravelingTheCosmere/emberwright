// Regression test: Emberwright engine vs Crucible 0.12.0 spell composition, 289 combinations.
// The Crucible side is a port of the 0.12.0 logic (models/spell-action.mjs, hooks/spellcraft.mjs,
// documents/actor.mjs, models/actor-base.mjs) that loads Crucible's own rune, gesture, and
// inflection tables from a local Crucible checkout when one is available.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { parseCharacter } from "../packages/engine/character.mjs";
import { previewSpell } from "../packages/engine/compose.mjs";
import { targetedDefense } from "../packages/engine/defense.mjs";
import { MECHANICS_GESTURES, MECHANICS_INFLECTIONS, MECHANICS_RUNES } from "../packages/engine/catalog.mjs";

const CRUCIBLE_SRC = process.env.CRUCIBLE_SRC || "/tmp/crucible-src";
const sourcePath = `${CRUCIBLE_SRC}/module/const/spellcraft.mjs`;
const hasSource = fs.existsSync(sourcePath);
if (!String.prototype.capitalize) String.prototype.capitalize = function () { return this.charAt(0).toUpperCase() + this.slice(1); };

const EMBER_INFLECTIONS = {
  emberGlyphspeak: { cost: { heroism: 1, action: -2 } },
  emberDrakonfire: { cost: { heroism: 1 }, requiresRune: "flame" },
  emberAbyss: { cost: {}, requiresRune: "oblivion" },
  emberSignara: { cost: { focus: 1 }, requiresRune: "control" },
  emberAura: { cost: { focus: 1 }, requiresRune: "storm" },
  emberAkon: { cost: { focus: 1 }, requiresRune: "kinesis" },
  emberLuxarum: { cost: { focus: 1 }, requiresRune: "illumination" },
  emberCora: { cost: { focus: 1 }, requiresRune: "earth" },
  emberPrimordis: { cost: { focus: 1 }, requiresRune: "illusion" },
  emberRagen: { cost: { focus: 1 }, requiresRune: "flame" },
  emberHeart: { cost: { focus: 1 }, requiresRune: "life" },
  emberMayis: { cost: { focus: 1 }, requiresRune: "frost" },
  emberOrbis: { cost: { focus: 1 }, requiresRune: "soul" }
};

// Port of module/const/proficiencies.mjs getRankBonus.
function rankBonus(points) {
  const ranks = [{ bonus: -4, required: 0 }, { bonus: 0, required: 2 }, { bonus: 1, required: 6 }, { bonus: 2, required: 14 }, { bonus: 3, required: 30 }];
  let rank = 0;
  for (let k = 0; k < ranks.length; k++) { if (points < ranks[k].required) break; rank = k; }
  const cur = ranks[rank], next = ranks[rank + 1];
  if (!next) return cur.bonus;
  const steps = next.bonus - cur.bonus;
  if (steps <= 1) return cur.bonus;
  return cur.bonus + Math.floor((steps * (points - cur.required)) / (next.required - cur.required));
}

const REGION = {
  cone: { shape: "cone", anchor: "self" }, fan: { shape: "cone", anchor: "self" },
  pulse: { shape: "emanation", anchor: "self" }, aura: { shape: "emanation", anchor: "self" },
  blast: { shape: "circle", anchor: "vertex" }, ray: { shape: "line", anchor: "self" },
  summon: { shape: "rectangle", anchor: "vertex" }
};

// Harness weapon for Strike: a one-handed heavy weapon.
const STRIKE_WEAPON = { damageBase: 6, range: 2, actionCost: 3, scaling: "strength" };

function crAbilityValue(actor, id) {
  const a = actor.system.abilities?.[id] ?? {};
  if (typeof a.value === "number") return a.value;
  const anc = actor.system.details?.ancestry?.abilities ?? {};
  let initial = 1;
  if (id === anc.primary) initial = 3;
  else if (id === anc.secondary) initial = 2;
  return initial + (a.base ?? 0) + (a.increases ?? 0) + (a.bonus ?? 0);
}
function crAbilityBonus(actor, scaling) {
  const list = Array.isArray(scaling) ? scaling : String(scaling ?? "").split(".").filter(Boolean);
  if (!list.length) return 0;
  return Math.round(list.reduce((x, k) => x + crAbilityValue(actor, k), 0) / (list.length * 2));
}
function crTrainingPoints(actor, trainingId) {
  let pts = (actor.system.details?.background?.training ?? []).filter((t) => t === trainingId).length;
  for (const it of actor.items ?? []) if (it.type === "talent" && it.system?.training === trainingId) pts += 1;
  pts += actor.system.training?.[trainingId]?.increases ?? 0;
  return pts;
}
function crSkillBonus(actor, training, intuitive) {
  if (!training.length) return 0;
  let best = -Infinity;
  for (const t of training) best = Math.max(best, rankBonus(crTrainingPoints(actor, t) + (intuitive ? 1 : 0)));
  return best;
}

const WEAPON_CATEGORIES = {
  unarmed: { scaling: "strength.dexterity", actionCost: 2, damage: 3, range: 1 },
  light1: { scaling: "dexterity", actionCost: 2, damage: 3, range: 1 },
  simple1: { scaling: "strength", actionCost: 2, damage: 4, range: 1 },
  balanced1: { scaling: "strength.dexterity", actionCost: 2, damage: 5, range: 2 },
  heavy1: { scaling: "strength", actionCost: 3, damage: 6, range: 2 },
  simple2: { scaling: "strength", actionCost: 3, damage: 6, range: 2 },
  balanced2: { scaling: "strength.dexterity", actionCost: 3, damage: 7, range: 3 },
  heavy2: { scaling: "strength", actionCost: 3, damage: 8, range: 3 },
  projectile1: { scaling: "strength.dexterity", actionCost: 2, damage: 4, range: 60 },
  projectile2: { scaling: "strength.dexterity", actionCost: 3, damage: 6, range: 120 },
  mechanical1: { scaling: "dexterity", actionCost: 2, damage: 4, range: 60 },
  mechanical2: { scaling: "dexterity", actionCost: 2, damage: 6, range: 120 },
  talisman1: { scaling: "presence", actionCost: 2, damage: 2, range: 30 },
  talisman2: { scaling: "presence", actionCost: 3, damage: 3, range: 30 }
};

// Crucible equipment: main-hand or two-hand slot first, then the strongest either-hand weapon, else unarmed.
function crucibleMainhand(actor) {
  const weapons = (actor.items ?? []).filter((i) => i.type === "weapon" && i.system?.equipped !== false && WEAPON_CATEGORIES[i.system?.category]);
  const stat = (w) => { const c = WEAPON_CATEGORIES[w.system.category]; return { damageBase: c.damage, range: c.range, actionCost: c.actionCost, scaling: c.scaling }; };
  const main = weapons.find((w) => [1, 3].includes(Number(w.system.slot ?? 0)));
  if (main) return stat(main);
  const either = weapons.filter((w) => Number(w.system.slot ?? 0) === 0).sort((a, b) => WEAPON_CATEGORIES[b.system.category].damage - WEAPON_CATEGORIES[a.system.category].damage);
  if (either.length) return stat(either[0]);
  const c = WEAPON_CATEGORIES.unarmed;
  return { damageBase: c.damage, range: c.range, actionCost: c.actionCost, scaling: c.scaling };
}

function makeCrucibleCompose(RUNES, GESTURES, INFLECTIONS) {
  return function crucibleCompose(actor, sel) {
    const weapon = crucibleMainhand(actor);
    const rune = RUNES[sel.rune];
    const gesture = GESTURES[sel.gesture];
    const infl = sel.inflection ? INFLECTIONS[sel.inflection] : null;
    if (!rune || !gesture) return { ready: false };
    if (infl?.requiresRune && infl.requiresRune !== rune.id) return { ready: false, illegal: `requires ${infl.requiresRune}` };

    const cost = { action: gesture.cost?.action ?? 0, focus: gesture.cost?.focus ?? 0, heroism: gesture.cost?.heroism ?? 0 };
    if (infl) { cost.action += infl.cost?.action ?? 0; cost.focus += infl.cost?.focus ?? 0; cost.heroism += infl.cost?.heroism ?? 0; }

    let damageBase = gesture.damage?.base ?? 0;
    let restoration = Boolean(rune.restoration);
    if ((rune.id === "life" || rune.id === "soul") && infl?.id === "negate") restoration = false;
    let target = { ...(gesture.target ?? {}) };
    let range = gesture.range?.maximum ?? 0;
    let hasDice = true;
    let cleanse = false;
    let scaling = [rune.scaling, gesture.scaling];

    if (gesture.id === "strike") {
      cost.action += weapon.actionCost;
      damageBase = weapon.damageBase;
      range = (gesture.range?.maximum ?? 0) + weapon.range;
      scaling = weapon.scaling.split(".");
    }
    if (gesture.id === "aspect") {
      if (infl?.id === "negate") { target = { type: "single" }; range = 1; }
      else hasDice = false;
    }
    if (gesture.id === "aura") { hasDice = false; damageBase = 0; }
    if (gesture.id === "sense") hasDice = false;
    if (gesture.id === "conjure" || gesture.id === "create") hasDice = false;
    if (gesture.id === "ward") hasDice = false;
    if (infl?.id === "negate") {
      const cleanses = (gesture.damage?.base ?? 0) > 0 && gesture.target?.type !== "aura";
      if (cleanses) { restoration = true; cleanse = true; }
    }
    let areaSize = gesture.target?.size ?? null;
    if (infl?.id === "reach") {
      const region = REGION[target.type];
      if (region?.anchor === "self") {
        if (target.size && region.shape !== "line") areaSize = Math.floor(target.size * 1.5);
        else if (range) range = Math.floor(range * 1.5);
      } else if (range) range *= 2;
    }
    let defense;
    if (restoration) defense = { health: "wounds", wounds: "wounds", morale: "madness", madness: "madness" }[rune.resource];
    else defense = rune.defense;

    let ability = crAbilityBonus(actor, scaling);
    if (sel.inflection === "emberDrakonfire" && rune.id === "flame") ability = Math.max(ability, crAbilityBonus(actor, ["toughness"]));
    const skill = crSkillBonus(actor, [rune.training], true);
    return { ready: true, cost, range, areaSize, damageBase, restoration, cleanse, hasDice, defense, ability, skill, attackBonus: ability + skill };
  };
}

function mkActor({ name, level, primary, secondary, abilities, talents, background = [] }) {
  const items = talents.map(([n, sc, tr], i) => ({ _id: `t${i}`, name: n, type: "talent", system: { spellcraft: sc ?? "", training: tr ?? "" } }));
  items.push({ _id: "w1", name: "Test Blade", type: "weapon", system: { category: "heavy1", equipped: true, slot: 1, properties: [] } });
  const ab = {};
  for (const [k, v] of Object.entries(abilities)) ab[k] = { base: v[0], increases: v[1] ?? 0, bonus: 0 };
  return { _id: name, name, type: "hero", system: { abilities: ab, advancement: { level }, details: { ancestry: { abilities: { primary, secondary } }, background: { training: background } }, training: {} }, items };
}

const actors = {
  L1: mkActor({ name: "L1", level: 1, primary: "intellect", secondary: "dexterity",
    abilities: { strength: [1], dexterity: [1], toughness: [2], intellect: [2], wisdom: [0], presence: [3] },
    talents: [["Rune: Flame", "flame", "elemental"], ["Gesture: Arrow", "arrow", "glyphweaving"]], background: ["elemental"] }),
  L5: mkActor({ name: "L5", level: 5, primary: "wisdom", secondary: "presence",
    abilities: { strength: [2], dexterity: [1], toughness: [2, 1], intellect: [3, 1], wisdom: [3, 2], presence: [2, 1] },
    talents: [["Rune: Life", "life", "physical"]], background: ["physical", "physical"] }),
  L10: mkActor({ name: "L10", level: 10, primary: "presence", secondary: "toughness",
    abilities: { strength: [3, 2], dexterity: [2], toughness: [3, 2], intellect: [2, 1], wisdom: [2, 1], presence: [4, 3] },
    talents: [["Rune: Kinesis", "kinesis", "physical"]], background: [] })
};

function realActor(path) {
  if (!fs.existsSync(path)) return null;
  const raw = JSON.parse(fs.readFileSync(path, "utf8"));
  return raw;
}

function buildCombos(RUNES, GESTURES, INFLECTIONS) {
  const combos = [];
  let i = 0;
  const actorKeys = Object.keys(actors);
  for (const r of Object.keys(RUNES)) for (const g of Object.keys(GESTURES)) combos.push({ rune: r, gesture: g, inflection: "", actor: actorKeys[i++ % 3] });
  const pairs = [["flame", "arrow"], ["life", "touch"], ["soul", "ray"], ["storm", "blast"], ["kinesis", "cone"], ["frost", "fan"], ["death", "aspect"], ["oblivion", "pulse"], ["control", "influence"], ["earth", "surge"], ["illumination", "aura"], ["illusion", "ward"], ["life", "strike"], ["flame", "step"], ["storm", "conjure"], ["soul", "sense"], ["frost", "create"]];
  ["", ...Object.keys(INFLECTIONS)].filter(Boolean).forEach((inf, k) => {
    for (let j = 0; j < 3; j++) {
      const [r, g] = pairs[(k * 3 + j) % pairs.length];
      combos.push({ rune: r, gesture: g, inflection: inf, actor: actorKeys[(k + j) % 3] });
    }
  });
  for (const [inf, spec] of Object.entries(EMBER_INFLECTIONS)) if (spec.requiresRune) combos.push({ rune: spec.requiresRune, gesture: "arrow", inflection: inf, actor: "L5" });
  combos.push({ rune: "flame", gesture: "arrow", inflection: "emberDrakonfire", actor: "L10" });
  return combos;
}

async function tables() {
  if (hasSource) {
    const cr = await import(pathToFileURL(sourcePath).href);
    return { RUNES: cr.RUNES, GESTURES: cr.GESTURES, INFLECTIONS: { ...cr.INFLECTIONS, ...EMBER_INFLECTIONS }, fromSource: true };
  }
  // Without a local Crucible checkout, compare against the engine's own committed tables.
  const gestures = Object.fromEntries(Object.entries(MECHANICS_GESTURES).map(([id, g]) => [id, { ...g, target: { type: g.target } }]));
  return { RUNES: MECHANICS_RUNES, GESTURES: gestures, INFLECTIONS: MECHANICS_INFLECTIONS, fromSource: false };
}

function compare(actorRaw, sel, p, ref) {
  const td = targetedDefense(p, sel);
  const diffs = [];
  if (!ref.ready) {
    if (p.legal !== false) diffs.push(["legality", "shown as castable", ref.illegal]);
    return diffs;
  }
  if (!p.ready) return [["ready", false, true]];
  for (const k of ["action", "focus", "heroism"]) if ((p.cost?.[k] ?? 0) !== ref.cost[k]) diffs.push([`cost.${k}`, p.cost?.[k], ref.cost[k]]);
  if ((p.range ?? 0) !== ref.range) diffs.push(["range", p.range, ref.range]);
  if (ref.areaSize != null && (p.areaSize ?? null) !== ref.areaSize) diffs.push(["areaSize", p.areaSize, ref.areaSize]);
  if ((p.damage?.base ?? 0) !== ref.damageBase) diffs.push(["damage.base", p.damage?.base, ref.damageBase]);
  if (Boolean(p.damage?.restoration) !== ref.restoration) diffs.push(["restoration", Boolean(p.damage?.restoration), ref.restoration]);
  if (Boolean(p.damage?.cleanse) !== ref.cleanse) diffs.push(["cleanse", Boolean(p.damage?.cleanse), ref.cleanse]);
  if (p.effect === "resistance" && p.resistance?.amount !== 6) diffs.push(["ward resistance", p.resistance?.amount, 6]);
  const ewDef = td.usesDefense ? td.id : "none";
  const refDef = !ref.hasDice ? "none" : (ref.cleanse ? "cleanse-DC" : ref.defense);
  if (ewDef !== refDef) diffs.push(["defense/roll", `${td.kind}:${ewDef}`, refDef]);
  if ((p.attackBonus ?? 0) !== ref.attackBonus) diffs.push(["attackBonus", p.attackBonus, `${ref.attackBonus} (ability ${ref.ability} + skill ${ref.skill})`]);
  return diffs;
}

export async function runParity(extraActors = {}) {
  const { RUNES, GESTURES, INFLECTIONS, fromSource } = await tables();
  const crucibleCompose = makeCrucibleCompose(RUNES, GESTURES, INFLECTIONS);
  const combos = buildCombos(RUNES, GESTURES, INFLECTIONS);
  const pool = { ...actors, ...extraActors };
  const keys = Object.keys(pool);
  const rows = [];
  combos.forEach((c, index) => {
    // Cycle every actor in the pool through the combinations.
    const actorKey = keys.length > 3 ? keys[index % keys.length] : c.actor;
    const raw = pool[actorKey];
    const parsed = parseCharacter(JSON.stringify(raw));
    const sel = { rune: c.rune, gesture: c.gesture, inflection: c.inflection };
    const p = previewSpell(parsed, sel);
    const ref = crucibleCompose(raw, sel);
    rows.push({ ...c, actor: actorKey, diffs: compare(raw, sel, p, ref) });
  });
  return { fromSource, combinations: rows.length, identical: rows.filter((r) => !r.diffs.length).length, rows };
}

const REAL = {
  realL1: "/home/box/Downloads/fvtt-Actor-emberwright-test-cqbj3tyLZrQo7Cme.json",
  realL5: "/workspace/emberwright-preview/test-characters/level5-pyromancer.json",
  realL10: "/workspace/emberwright-preview/test-characters/level10-archmage.json"
};

test("289 combinations match Crucible 0.12.0 on every compared field", async () => {
  const result = await runParity();
  const failures = result.rows.filter((r) => r.diffs.length)
    .map((r) => `${r.actor} ${r.rune}.${r.gesture}.${r.inflection || "none"}: ${r.diffs.map((d) => `${d[0]} ew=${JSON.stringify(d[1])} cr=${JSON.stringify(d[2])}`).join("; ")}`);
  assert.equal(result.combinations, 289);
  assert.deepEqual(failures, []);
  assert.equal(result.identical, 289);
});

test("289 combinations match Crucible 0.12.0 on real Foundry hero exports", { skip: !Object.values(REAL).every((p) => fs.existsSync(p)) }, async () => {
  const extra = {};
  for (const [key, path] of Object.entries(REAL)) extra[key] = realActor(path);
  const result = await runParity(extra);
  const failures = result.rows.filter((r) => r.diffs.length)
    .map((r) => `${r.actor} ${r.rune}.${r.gesture}.${r.inflection || "none"}: ${r.diffs.map((d) => `${d[0]} ew=${JSON.stringify(d[1])} cr=${JSON.stringify(d[2])}`).join("; ")}`);
  assert.deepEqual(failures, []);
});

test("engine spellcraft tables match the Crucible 0.12.0 source", { skip: !hasSource }, async () => {
  const cr = await import(pathToFileURL(sourcePath).href);
  const diffs = [];
  for (const [id, rune] of Object.entries(cr.RUNES)) {
    const e = MECHANICS_RUNES[id];
    for (const k of ["resource", "damageType", "defense", "scaling", "training"]) if (e?.[k] !== rune[k]) diffs.push(`rune ${id}.${k}`);
    if (Boolean(e?.restoration) !== Boolean(rune.restoration)) diffs.push(`rune ${id}.restoration`);
  }
  for (const [id, g] of Object.entries(cr.GESTURES)) {
    const e = MECHANICS_GESTURES[id];
    for (const k of ["action", "focus"]) if ((e?.cost?.[k] ?? 0) !== (g.cost?.[k] ?? 0)) diffs.push(`gesture ${id}.cost.${k}`);
    if ((e?.damage?.base ?? 0) !== (g.damage?.base ?? 0)) diffs.push(`gesture ${id}.damage.base`);
    if ((e?.range?.maximum ?? 0) !== (g.range?.maximum ?? 0)) diffs.push(`gesture ${id}.range`);
    if (e?.scaling !== g.scaling) diffs.push(`gesture ${id}.scaling`);
    if (e?.target !== g.target?.type) diffs.push(`gesture ${id}.target`);
  }
  for (const [id, inf] of Object.entries(cr.INFLECTIONS)) {
    const e = MECHANICS_INFLECTIONS[id];
    for (const k of ["action", "focus", "heroism"]) if ((e?.cost?.[k] ?? 0) !== (inf.cost?.[k] ?? 0)) diffs.push(`inflection ${id}.cost.${k}`);
  }
  assert.deepEqual(diffs, []);
});
