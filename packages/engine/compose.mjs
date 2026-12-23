import { abilityBonus } from "./abilities.mjs";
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
  if (item && isRunesmithItem(item) && kind === "rune") {
    known.runesmith.push({
      id,
      itemId: item.id ?? item._id ?? "",
      name: item.name ?? id
    });
  }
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

  for (const item of asArray(actor?.items)) {
    const found = componentKind(item);
    if (!found) continue;
    remember(known, found.kind, found.id, item);
    if (item?.name && !isRunesmithItem(item)) names[`${found.kind}s`]?.set(found.id, item.name);
    else if (item?.name && !names[`${found.kind}s`]?.has(found.id)) names[`${found.kind}s`]?.set(found.id, item.name);
  }

  rebucket(known, names);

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

export function previewSpell(actor, selection = {}, { target = null } = {}) {
  const records = {
    rune: selection.rune ? lookupRecord("runes", selection.rune) : null,
    gesture: selection.gesture ? lookupRecord("gestures", selection.gesture) : null,
    inflection: selection.inflection ? lookupRecord("inflections", selection.inflection) : null
  };
  if (!records.rune || !records.gesture) {
    return { ready: false, id: "", name: "", cost: null, range: null, damage: null, dc: null };
  }

  const live = livePreview(actor, selection, target);
  if (live) return live;

  const cost = {
    action: (records.gesture.cost?.action || 0) + (records.inflection?.cost?.action || 0),
    focus: (records.gesture.cost?.focus || 0) + (records.inflection?.cost?.focus || 0),
    heroism: (records.gesture.cost?.heroism || 0) + (records.inflection?.cost?.heroism || 0)
  };
  let range = records.gesture.range?.maximum || 0;
  if (records.inflection?.id === "reach" && range) range *= 2;
  const damageBase = records.gesture.damage?.base || 0;
  const damageBonus = records.gesture.damage?.bonus || 0;
  // Crucible: a composed spell on a restorative rune (Life, Soul) restores by default.
  // The Negate inflection turns restoration off (Life hook), leaving the rune's damage type.
  const restoration = Boolean(records.rune.restoration) && records.inflection?.id !== "negate";
  const defense = restoration
    ? (records.rune.resource === "morale" ? "madness" : "wounds")
    : records.rune.defense;
  const attackBonus = abilityBonus(actor, records.rune.scaling) + abilityBonus(actor, records.gesture.scaling);
  const chosenDc = explicitDc(target);
  return {
    ready: true,
    id: spellId(selection),
    name: [records.inflection, records.rune, records.gesture]
      .filter(Boolean)
      .map((record) => record.label || titleCaseId(record.id))
      .join(" "),
    cost,
    range,
    damage: {
      base: damageBase,
      bonus: damageBonus,
      total: damageBase + damageBonus,
      type: records.rune.damageType || "",
      restoration,
      resource: records.rune.resource || "health"
    },
    attackBonus,
    defense,
    dc: chosenDc ?? targetDefense(target, defense),
    scaling: [records.rune.scaling, records.gesture.scaling].filter(Boolean)
  };
}

function livePreview(actor, selection, target) {
  const Spell = globalThis.crucible?.api?.models?.CrucibleSpellAction
    ?? globalThis.game?.system?.api?.models?.CrucibleSpellAction;
  if (!Spell?.fromId || !actor) return null;
  try {
    const spell = Spell.fromId(spellId(selection), { actor });
    spell.prepare?.();
    const defense = spell.usage?.defenseType || spell.rune?.defense;
    const restoration = Boolean(spell.usage?.restoration);
    return {
      ready: true,
      id: spell.id || spellId(selection),
      name: spell.name || spellId(selection),
      cost: {
        action: Number(spell.cost?.action) || 0,
        focus: Number(spell.cost?.focus) || 0,
        heroism: Number(spell.cost?.heroism) || 0
      },
      range: Number(spell.range?.maximum) || 0,
      damage: {
        base: Number(spell.damage?.base) || 0,
        bonus: Number(spell.damage?.bonus) || 0,
        total: (Number(spell.damage?.base) || 0) + (Number(spell.damage?.bonus) || 0),
        type: spell.damage?.type || "",
        restoration,
        resource: spell.rune?.resource || "health"
      },
      defense,
      dc: Number.isFinite(Number(spell.usage?.dc)) ? Number(spell.usage.dc) : targetDefense(target, defense),
      scaling: Array.isArray(spell.scaling) ? spell.scaling : []
    };
  } catch {
    return null;
  }
}
