import { spellcraftKind } from "./catalog.mjs";

function asObject(raw) {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) throw new Error("Choose a character JSON file first.");
    return JSON.parse(trimmed);
  }
  if (raw && typeof raw === "object") return raw;
  throw new Error("Invalid JSON: expected an object.");
}

function unique(ids) {
  return [...new Set((ids ?? []).map((id) => String(id || "").trim()).filter(Boolean))];
}

function collectSpellcraft(items) {
  const runes = [];
  const gestures = [];
  const inflections = [];
  for (const item of items) {
    const mark = String(item?.system?.spellcraft || item?.system?.rune || "").trim();
    if (!mark) continue;
    const keywords = item.system?.keywords ?? [];
    const keywordText = Array.isArray(keywords) ? keywords.join(" ") : String(keywords);
    // Classify by the spellcraft ID registry, not by "gesture"/"inflection" in
    // the item name: Ember lineage talents grant inflections under other names.
    const kind = spellcraftKind(mark, String(item.name ?? "") + " " + keywordText);
    if (kind === "gesture") gestures.push(mark);
    else if (kind === "inflection") inflections.push(mark);
    else runes.push(mark);
  }
  return {
    runes: unique(runes),
    gestures: unique(gestures),
    inflections: unique(inflections)
  };
}

/**
 * Foundry v14 actor exports can omit _id and record the source actor in
 * _stats.exportSource.uuid ("Actor.<id>"). Keep the id so spellbook exports
 * can be matched back to the actor by id.
 */
function foundryActorId(data) {
  if (data._id) return String(data._id);
  if (data.id) return String(data.id);
  const uuid = String(data._stats?.exportSource?.uuid || "");
  const match = uuid.match(/^Actor\.([A-Za-z0-9]{16})$/);
  return match ? match[1] : "";
}

function parseFoundryActor(data) {
  if (data.type && data.type !== "hero") {
    throw new Error(`Unsupported actor type "${data.type}". Expected type "hero".`);
  }
  const items = Array.isArray(data.items) ? data.items : [];
  const talents = items.filter((item) => item.type === "talent");
  const spellcraft = collectSpellcraft(talents.length ? talents : items);
  const grimoire = data.grimoire ?? data.system?.grimoire ?? {};
  return {
    source: "foundry-actor",
    id: foundryActorId(data),
    name: data.name || "Unnamed Hero",
    type: data.type || "hero",
    system: data.system ?? {},
    items,
    flags: data.flags ?? {},
    grimoire,
    runes: unique([...(spellcraft.runes), ...Object.keys(grimoire.runes ?? {}), ...(data.runes ?? [])]),
    gestures: unique([...(spellcraft.gestures), ...Object.keys(grimoire.gestures ?? {}), ...(data.gestures ?? [])]),
    inflections: unique([...(spellcraft.inflections), ...Object.keys(grimoire.inflections ?? {}), ...(data.inflections ?? [])])
  };
}

function parseBuilderHero(data) {
  const talents = (data.talentIds ?? []).map((id) => ({
    _id: id,
    name: id,
    type: "talent",
    system: {},
    flags: {}
  }));
  return {
    source: "builder-hero",
    id: data.id || data._id || "",
    name: data.name || "Unnamed Hero",
    type: "hero",
    system: {
      abilities: data.abilities ?? {},
      advancement: { level: Number(data.level ?? 1) || 1, milestones: Number(data.milestones ?? 0) || 0 },
      training: data.training ?? {},
      resources: data.resources ?? {},
      details: {
        ancestry: { identifier: data.ancestryId || "", name: data.customAncestryName || data.ancestryId || "" },
        background: { identifier: data.coreBackgroundId || "", name: data.customBackgroundName || data.coreBackgroundId || "" }
      }
    },
    items: talents,
    ancestryId: data.ancestryId || "",
    flags: {
      ember: {
        culture: data.cultureId || "",
        path: data.pathId || "",
        attunement: data.attunementId || ""
      }
    },
    grimoire: {},
    runes: unique(data.runes),
    gestures: unique(data.gestures),
    inflections: unique(data.inflections)
  };
}

function unwrap(data) {
  if (Array.isArray(data)) {
    if (data.length === 1) return unwrap(data[0]);
    throw new Error("This file contains more than one character. Export a single hero.");
  }
  if (data.actor && typeof data.actor === "object") return unwrap(data.actor);
  if (Array.isArray(data.heroes)) {
    const active = data.heroes.find((hero) => hero?.id && hero.id === data.activeId) ?? (data.heroes.length === 1 ? data.heroes[0] : null);
    if (!active) throw new Error("This roster contains more than one hero. Export a single character.");
    return unwrap(active);
  }
  return data;
}

/**
 * Parse a Foundry hero actor JSON export or an Ember Character Builder JSON file.
 * Everything the planner lists comes from this character, never from a preset roster.
 */
export function parseCharacter(raw) {
  const data = unwrap(asObject(raw));
  if (data.system?.abilities || data.type === "hero" || Array.isArray(data.items)) {
    return parseFoundryActor(data);
  }
  if (data.abilities && (data.ancestryId !== undefined || data.talentIds || data.backgroundMode || data.runes || data.gestures)) {
    return parseBuilderHero(data);
  }
  throw new Error("Unrecognized Ember / Crucible hero JSON.");
}

export function characterKey(character) {
  return character?.id || character?.name || "unnamed";
}
