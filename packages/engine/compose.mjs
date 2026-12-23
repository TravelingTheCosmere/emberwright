import { scalingAbilityBonus, skillBonus } from "./abilities.mjs";
import { lookupRecord, spellRecords, spellcraftKind } from "./catalog.mjs";

function asArray(items) {
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (typeof items[Symbol.iterator] === "function") return [...items];
  if (typeof items === "object") return Object.values(items);
  return [];
}

function mapKeys(collection) {
  if (!collection) return [];
  if (typeof collection.keys === "function") return [...collection.keys()];
  if (Array.isArray(collection)) return collection.map((entry) => entry?.id ?? entry).filter(Boolean);
  if (typeof collection === "object") return Object.keys(collection);
  return [];
}

function componentKind(item) {
  const mark = String(item?.system?.spellcraft || item?.system?.rune || "").trim();
  if (!mark) return null;
  const keywords = item?.system?.keywords;
  const text = `${item?.name || ""} ${Array.isArray(keywords) ? keywords.join(" ") : keywords ?? ""}`;
  return { kind: spellcraftKind(mark, text), id: mark };
}

export function isRunesmithItem(item) {
  if (!item) return false;
  const text = `${item.type ?? ""} ${item.name ?? ""} ${item.system?.category ?? ""}`;
  return /runesmith/i.test(text) || item.type === "rune" || Boolean(item.flags?.ember?.runesmith);
}

function remember(known, kind, id, item) {
  if (!id) return;
  if (kind === "rune") known.runes.add(id);
  if (kind === "gesture") known.gestures.add(id);
  if (kind === "inflection") known.inflections.add(id);
}

/**
 * Move any known ID that a source list filed under the wrong kind (for example
 * an Ember inflection saved in a rune list) into the kind the registry assigns.
 */
function rebucket(known, names) {
  const groups = { rune: "runes", gesture: "gestures", inflection: "inflections" };
  for (const [kind, group] of Object.entries(groups)) {
    for (const id of [...known[group]]) {
      const actual = spellcraftKind(id);
      if (!actual || actual === kind) continue;
      known[group].delete(id);
      known[groups[actual]].add(id);
      const label = names[group].get(id);
      names[group].delete(id);
      if (label && !names[groups[actual]].has(id)) names[groups[actual]].set(id, label);
    }
  }
}

function titleCaseId(id) {
  return String(id || "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function displayName(kind, id, itemName) {
  const raw = String(itemName || "").trim();
  const label = String(kind || "").replace(/s$/, "");
  const stripped = raw.replace(new RegExp(`^${label}\\s*:\\s*`, "i"), "").trim();
  const record = lookupRecord(kind, id);
  if (record?.label && (!stripped || !stripped.toLowerCase().includes(record.label.toLowerCase()))) return record.label;
  if (stripped && !/^runesmith\b/i.test(stripped)) return stripped;
  return titleCaseId(id);
}

function decorate(kind, ids, names) {
  return [...ids].map((id) => {
    const record = lookupRecord(kind, id) ?? { id };
    return {
      ...record,
      id,
      name: displayName(kind, id, names.get(id) || record.name)
    };
  });
}

function explicitDc(target) {
  if (target == null || target === "") return null;
  if (typeof target === "object") {
    if (target.dc == null || target.dc === "") return targetDefense(target, null);
    const value = Number(target.dc);
    return Number.isFinite(value) ? value : null;
  }
  const value = Number(target);
  return Number.isFinite(value) ? value : null;
}

/**
 * List only the runes, gestures, and inflections this character knows.
 * Sources: grimoire, owned spellcraft items, builder id lists, runesmith items.
 */
/**
 * List only the runes, gestures, and inflections this character knows.
 * Sources: the actor's grimoire, spellcraft granted by talents, and builder id lists.
 * Crucible grants spellcraft only through talents (actor-base #prepareTalents), so
 * Runesmith loot items are listed separately but never counted as known runes.
 * Crucible also grants the Touch gesture to anyone who knows at least one rune
 * (#finalizeGrimoire).
 */
export function knownComponents(actor) {
  const known = { runes: new Set(), gestures: new Set(), inflections: new Set(), runesmith: [] };
  const names = { runes: new Map(), gestures: new Map(), inflections: new Map() };
  const grimoire = actor?.grimoire ?? actor?.system?.grimoire ?? {};
  for (const id of mapKeys(grimoire.runes ?? grimoire.runeIds)) known.runes.add(id);
  for (const id of mapKeys(grimoire.gestures ?? grimoire.gestureIds)) known.gestures.add(id);
  for (const id of mapKeys(grimoire.inflections ?? grimoire.inflectionIds)) known.inflections.add(id);

  for (const id of actor?.runes ?? []) known.runes.add(id);
  for (const id of actor?.gestures ?? []) known.gestures.add(id);
  for (const id of actor?.inflections ?? []) known.inflections.add(id);

  const items = asArray(actor?.items);
  const hasTalents = items.some((item) => item?.type === "talent");
  for (const item of items) {
    const found = componentKind(item);
    if (!found) continue;
    if (isRunesmithItem(item) && item?.type !== "talent") {
      if (found.kind === "rune") {
        known.runesmith.push({ id: found.id, itemId: item.id ?? item._id ?? "", name: item.name ?? found.id });
      }
      continue;
    }
    // Exports: only talents grant spellcraft. Live actors already expose the grimoire.
    if (hasTalents && item?.type !== "talent") continue;
    remember(known, found.kind, found.id, item);
    if (item?.name) names[`${found.kind}s`]?.set(found.id, item.name);
  }

  rebucket(known, names);
  if (known.runes.size) known.gestures.add("touch");

  return {
    runes: decorate("runes", known.runes, names.runes),
    gestures: decorate("gestures", known.gestures, names.gestures),
    inflections: decorate("inflections", known.inflections, names.inflections),
    runesmith: known.runesmith
  };
}

export function spellId({ rune, gesture, inflection } = {}) {
  if (!rune || !gesture) return "";
  return ["spell", rune, gesture, inflection || "none"].join(".");
}

function targetDefense(target, defense) {
  if (!defense) return null;
  const total = Number(target?.system?.defenses?.[defense]?.total);
  return Number.isFinite(total) ? total : null;
}

// Target types whose region is anchored to the caster (Crucible SYSTEM.ACTION.TARGET_TYPES).
const SELF_ANCHORED_REGIONS = {
  cone: "cone",
  fan: "cone",
  pulse: "emanation",
  aura: "emanation",
  ray: "line"
};

// Weapon categories used to read a hero's main-hand weapon from an export.
const WEAPON_CATEGORIES = {
  unarmed: { hands: 1, scaling: "strength.dexterity", actionCost: 2, damage: 3, range: 1 },
  light1: { hands: 1, scaling: "dexterity", actionCost: 2, damage: 3, range: 1 },
  simple1: { hands: 1, scaling: "strength", actionCost: 2, damage: 4, range: 1 },
  balanced1: { hands: 1, scaling: "strength.dexterity", actionCost: 2, damage: 5, range: 2 },
  heavy1: { hands: 1, scaling: "strength", actionCost: 3, damage: 6, range: 2 },
  simple2: { hands: 2, scaling: "strength", actionCost: 3, damage: 6, range: 2 },
  balanced2: { hands: 2, scaling: "strength.dexterity", actionCost: 3, damage: 7, range: 3 },
  heavy2: { hands: 2, scaling: "strength", actionCost: 3, damage: 8, range: 3 },
  projectile1: { hands: 1, scaling: "strength.dexterity", actionCost: 2, damage: 4, range: 60 },
  projectile2: { hands: 2, scaling: "strength.dexterity", actionCost: 3, damage: 6, range: 120 },
  mechanical1: { hands: 1, scaling: "dexterity", actionCost: 2, damage: 4, range: 60 },
  mechanical2: { hands: 2, scaling: "dexterity", actionCost: 2, damage: 6, range: 120 },
  talisman1: { hands: 1, scaling: "presence", actionCost: 2, damage: 2, range: 30 },
  talisman2: { hands: 2, scaling: "presence", actionCost: 3, damage: 3, range: 30 }
};
const SLOTS = { EITHER: 0, MAINHAND: 1, OFFHAND: 2, TWOHAND: 3 };

function weaponStats(item) {
  const sys = item?.system ?? {};
  const live = globalThis.SYSTEM?.WEAPON?.CATEGORIES?.[sys.category] ?? globalThis.CONFIG?.CRUCIBLE?.WEAPON?.CATEGORIES?.[sys.category];
  const category = live ?? WEAPON_CATEGORIES[sys.category];
  if (!category) return null;
  const props = new Set(Array.isArray(sys.properties) ? sys.properties : (sys.properties ? [...sys.properties] : []));
  let damage = Number(sys.damage?.base ?? category.damage) || 0;
  if (sys.damage?.base == null) {
    if (props.has("oversized")) damage += category.hands;
    if (props.has("blocking") || props.has("engaging")) damage -= category.hands;
    if (props.has("reach")) damage -= category.hands;
  }
  let range = Number(sys.range);
  if (!Number.isFinite(range)) {
    range = category.range;
    if (props.has("reach")) range = Math.ceil(range * 1.5);
    if (props.has("ambush")) range = Math.ceil(range * 0.5);
  }
  return {
    name: item.name || "",
    damageBase: damage,
    range,
    actionCost: Number(sys.actionCost ?? category.actionCost) || 0,
    scaling: String(sys.scaling || category.scaling || "strength"),
    natural: props.has("natural")
  };
}

/**
 * The actor's main-hand weapon, following Crucible's slot assignment loosely:
 * an equipped main-hand or two-hand weapon, otherwise the strongest equipped
 * either-hand weapon, otherwise an unarmed strike.
 */
export function mainhandWeapon(actor) {
  const liveMain = actor?.equipment?.weapons?.mainhand;
  if (liveMain?.system) {
    const stats = weaponStats(liveMain);
    if (stats) return stats;
  }
  const weapons = asArray(actor?.items).filter((item) => item?.type === "weapon" && item.system?.equipped !== false);
  const usable = weapons.map((item) => ({ item, stats: weaponStats(item) })).filter((entry) => entry.stats);
  if (!usable.length) {
    if (!Array.isArray(actor?.items)) return null; // Unknown loadout (for example a builder export).
    return { ...weaponStats({ name: "Unarmed", system: { category: "unarmed" } }), unarmed: true };
  }
  const slotOf = (item) => Number(item.system?.slot ?? SLOTS.EITHER);
  const main = usable.find((entry) => [SLOTS.MAINHAND, SLOTS.TWOHAND].includes(slotOf(entry.item)) && !entry.stats.natural);
  if (main) return main.stats;
  const either = usable.filter((entry) => slotOf(entry.item) === SLOTS.EITHER && !entry.stats.natural)
    .sort((a, b) => b.stats.damageBase - a.stats.damageBase);
  if (either.length) return either[0].stats;
  const natural = usable.filter((entry) => entry.stats.natural).sort((a, b) => b.stats.damageBase - a.stats.damageBase);
  if (natural.length) return natural[0].stats;
  return { ...weaponStats({ name: "Unarmed", system: { category: "unarmed" } }), unarmed: true };
}

function targetTypeOf(gesture) {
  const target = gesture?.target;
  if (!target) return "";
  return typeof target === "string" ? target : String(target.type || "");
}

function targetSizeOf(gesture) {
  const size = typeof gesture?.target === "object" ? Number(gesture.target.size) : NaN;
  if (Number.isFinite(size)) return size;
  const fallback = { aura: 20, sense: 30, pulse: 10, blast: 6, ray: 1, surge: 10 };
  return fallback[gesture?.id] ?? null;
}

export function previewSpell(actor, selection = {}, { target = null } = {}) {
  const records = {
    rune: selection.rune ? lookupRecord("runes", selection.rune) : null,
    gesture: selection.gesture ? lookupRecord("gestures", selection.gesture) : null,
    inflection: selection.inflection ? lookupRecord("inflections", selection.inflection) : null
  };
  if (!records.rune || !records.gesture) {
    return { ready: false, id: "", name: "", cost: null, range: null, damage: null, dc: null };
  }
  const { rune, gesture, inflection } = records;
  const runeId = rune.id || selection.rune;
  const gestureId = gesture.id || selection.gesture;
  const inflectionId = inflection ? (inflection.id || selection.inflection) : "";
  const requiresRune = inflection?.requiresRune || "";
  const legal = !requiresRune || requiresRune === runeId;

  const cost = {
    action: (gesture.cost?.action || 0) + (inflection?.cost?.action || 0),
    focus: (gesture.cost?.focus || 0) + (inflection?.cost?.focus || 0),
    heroism: (gesture.cost?.heroism || 0) + (inflection?.cost?.heroism || 0)
  };

  let targetType = targetTypeOf(gesture);
  let range = gesture.range?.maximum || 0;
  let areaSize = targetSizeOf(gesture);
  let damageBase = gesture.damage?.base || 0;
  const damageBonus = gesture.damage?.bonus || 0;
  let hasDice = true;
  let harmless = false;
  let cleanse = false;
  let effect = "damage";
  let weapon = null;

  // Restoration: Life and Soul restore unless Negate inverts them.
  let restoration = Boolean(rune.restoration) && inflectionId !== "negate";

  // Strike uses the main-hand weapon's cost, damage, range, and scaling.
  let scaling = [rune.scaling, gesture.scaling].filter(Boolean);
  if (gestureId === "strike") {
    weapon = mainhandWeapon(actor);
    if (weapon) {
      cost.action += weapon.actionCost;
      damageBase = weapon.damageBase;
      range = (gesture.range?.maximum || 0) + weapon.range;
      scaling = weapon.scaling.split(".").filter(Boolean);
    }
  }

  // Aspect: a self buff with no roll, or with Negate a touch curse.
  if (gestureId === "aspect") {
    if (inflectionId === "negate") {
      targetType = "single";
      range = 1;
      harmless = true;
      effect = "curse";
    } else {
      hasDice = false;
      effect = "aspect";
    }
  }
  // Aura: the cast itself is harmless and has no roll; the aura acts each turn.
  let auraTick = null;
  if (gestureId === "aura") {
    hasDice = false;
    auraTick = { amount: damageBase, restoration };
    damageBase = 0;
    effect = "aura";
  }
  if (gestureId === "sense") {
    hasDice = false;
    effect = "sense";
  }
  if (gestureId === "conjure" || gestureId === "create") {
    hasDice = false;
    effect = "summon";
  }
  // Ward: grants resistance to the rune's damage type for 1 round; no roll, no damage.
  let resistance = null;
  if (gestureId === "ward") {
    hasDice = false;
    resistance = { amount: damageBase, type: rune.damageType || "", rounds: 1 };
    effect = "resistance";
  }

  // Negate turns a damaging spell (except Aura) into a harmless cleanse.
  if (inflectionId === "negate") {
    const cleanses = (gesture.damage?.base || 0) > 0 && targetTypeOf(gesture) !== "aura";
    if (cleanses) {
      restoration = true;
      harmless = true;
      cleanse = true;
      effect = "cleanse";
    }
  }
  if (effect === "damage" && restoration) effect = "restoration";
  if (effect === "damage" && gestureId === "strike" && !weapon) effect = "weapon";

  // Reach: caster-anchored regions grow by half; every other spell doubles its range.
  if (inflectionId === "reach") {
    const shape = SELF_ANCHORED_REGIONS[targetType];
    if (shape) {
      if (areaSize && shape !== "line") areaSize = Math.floor(areaSize * 1.5);
      else if (range) range = Math.floor(range * 1.5);
    } else if (range) range *= 2;
  }

  let defense;
  if (cleanse) defense = "cleanse";
  else if (restoration) defense = { health: "wounds", wounds: "wounds", morale: "madness", madness: "madness" }[rune.resource];
  else defense = rune.defense;

  // Drakonfire lets a Flame spell scale with Toughness when that is better.
  let ability = scalingAbilityBonus(actor, scaling);
  if (inflectionId === "emberDrakonfire" && runeId === "flame") {
    ability = Math.max(ability, scalingAbilityBonus(actor, ["toughness"]));
  }
  const skill = skillBonus(actor, [rune.training], { intuitive: true });
  const attackBonus = ability + skill;

  const chosenDc = explicitDc(target);
  const dealsDamage = effect === "damage" && !harmless;
  return {
    ready: true,
    id: spellId(selection),
    name: [inflection, rune, gesture]
      .filter(Boolean)
      .map((record) => record.label || titleCaseId(record.id))
      .join(" "),
    cost,
    range,
    areaSize,
    damage: {
      base: damageBase,
      bonus: damageBonus,
      total: damageBase + damageBonus,
      type: rune.damageType || "",
      restoration,
      cleanse,
      harmless,
      dealsDamage,
      resource: rune.resource || "health"
    },
    effect,
    hasDice,
    resistance,
    auraTick,
    weapon: gestureId === "strike" ? (weapon ? { name: weapon.name, unarmed: Boolean(weapon.unarmed) } : null) : undefined,
    legal,
    requiresRune: requiresRune || undefined,
    attackBonus,
    attackParts: { ability, skill },
    defense,
    targetType,
    dc: chosenDc ?? (defense && defense !== "cleanse" ? targetDefense(target, defense) : null),
    scaling
  };
}
