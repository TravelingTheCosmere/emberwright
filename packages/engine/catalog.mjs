/**
 * Spellcraft mechanics lookup ported from ember-crucible-toolkit v0.2.0.
 * Live Foundry CONFIG replaces these records at runtime.
 * The UI never lists this table; it only resolves mechanics for components
 * the loaded character already knows.
 */
export const MECHANICS_RUNES = {
  control: { id: "control", resource: "morale", damageType: "psychic", defense: "willpower", scaling: "wisdom", training: "physical", restoration: false },
  death: { id: "death", resource: "health", damageType: "corruption", defense: "fortitude", scaling: "presence", training: "physical", restoration: false },
  earth: { id: "earth", resource: "health", damageType: "acid", defense: "reflex", scaling: "wisdom", training: "elemental", restoration: false },
  flame: { id: "flame", resource: "health", damageType: "fire", defense: "reflex", scaling: "intellect", training: "elemental", restoration: false },
  frost: { id: "frost", resource: "health", damageType: "cold", defense: "fortitude", scaling: "wisdom", training: "elemental", restoration: false },
  illumination: { id: "illumination", resource: "health", damageType: "radiant", defense: "reflex", scaling: "presence", training: "spiritual", restoration: false },
  illusion: { id: "illusion", resource: "morale", damageType: "psychic", defense: "willpower", scaling: "intellect", training: "spiritual", restoration: false },
  kinesis: { id: "kinesis", resource: "health", damageType: "physical", defense: "physical", scaling: "presence", training: "physical", restoration: false },
  life: { id: "life", resource: "health", damageType: "poison", defense: "fortitude", scaling: "wisdom", training: "physical", restoration: true },
  oblivion: { id: "oblivion", resource: "morale", damageType: "void", defense: "willpower", scaling: "intellect", training: "spiritual", restoration: false },
  soul: { id: "soul", resource: "morale", damageType: "void", defense: "willpower", scaling: "presence", training: "spiritual", restoration: true },
  storm: { id: "storm", resource: "health", damageType: "electricity", defense: "reflex", scaling: "intellect", training: "elemental", restoration: false }
};

export const MECHANICS_GESTURES = {
  arrow: { id: "arrow", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 60 }, scaling: "intellect", target: "single" },
  aspect: { id: "aspect", cost: { action: 2, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "self" },
  aura: { id: "aura", cost: { action: 5, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "aura" },
  blast: { id: "blast", cost: { action: 5, focus: 2, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 60 }, scaling: "intellect", target: "blast" },
  cone: { id: "cone", cost: { action: 5, focus: 2, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 30 }, scaling: "intellect", target: "cone" },
  conjure: { id: "conjure", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 30 }, scaling: "wisdom", target: "summon" },
  create: { id: "create", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 10 }, scaling: "wisdom", target: "summon" },
  fan: { id: "fan", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 6 }, scaling: "intellect", target: "fan" },
  influence: { id: "influence", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 10, bonus: 0 }, range: { maximum: 1 }, scaling: "presence", target: "single" },
  pulse: { id: "pulse", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "pulse" },
  ray: { id: "ray", cost: { action: 4, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 30 }, scaling: "wisdom", target: "ray" },
  sense: { id: "sense", cost: { action: 3, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 0 }, scaling: "presence", target: "aura" },
  step: { id: "step", cost: { action: 1, focus: 1, heroism: 0 }, damage: { base: 2, bonus: 0 }, range: { maximum: 20 }, scaling: "dexterity", target: "movement" },
  strike: { id: "strike", cost: { action: 0, focus: 1, heroism: 0 }, damage: { base: 0, bonus: 0 }, range: { maximum: 0 }, scaling: "strength", target: "single" },
  surge: { id: "surge", cost: { action: 5, focus: 2, heroism: 0 }, damage: { base: 8, bonus: 0 }, range: { maximum: 15 }, scaling: "wisdom", target: "ray" },
  touch: { id: "touch", cost: { action: 2, focus: 1, heroism: 0 }, damage: { base: 4, bonus: 0 }, range: { maximum: 1 }, scaling: "presence", target: "single" },
  ward: { id: "ward", cost: { action: 2, focus: 1, heroism: 0 }, damage: { base: 6, bonus: 0 }, range: { maximum: 0 }, scaling: "toughness", target: "self" }
};

export const MECHANICS_INFLECTIONS = {
  compose: { id: "compose", cost: { action: 1, focus: -1, heroism: 0 } },
  determine: { id: "determine", cost: { action: 0, focus: 1, heroism: 0 } },
  eluding: { id: "eluding", cost: { action: 0, focus: 1, heroism: 0 } },
  extend: { id: "extend", cost: { action: 1, focus: 1, heroism: 0 } },
  negate: { id: "negate", cost: { action: 0, focus: 0, heroism: 0 } },
  pull: { id: "pull", cost: { action: 0, focus: 1, heroism: 0 } },
  push: { id: "push", cost: { action: 0, focus: 1, heroism: 0 } },
  quicken: { id: "quicken", cost: { action: -1, focus: 1, heroism: 0 } },
  reach: { id: "reach", cost: { action: 1, focus: 1, heroism: 0 } },
  react: { id: "react", cost: { action: 0, focus: 2, heroism: 0 } },
  reshape: { id: "reshape", cost: { action: 0, focus: 2, heroism: 0 } },

  // Ember-specific inflections registered by the Ember module (ember 0.6.5).
  // emberGlyphspeak and emberDrakonfire come from lineage talents; the attunement
  // inflections are granted to the grimoire at attunement rank 4 or higher.
  emberGlyphspeak: { id: "emberGlyphspeak", label: "Glyphspeak", cost: { action: -2, focus: 0, heroism: 1 } },
  emberDrakonfire: { id: "emberDrakonfire", label: "Drakonfire", cost: { action: 0, focus: 0, heroism: 1 }, requiresRune: "flame" },
  emberAbyss: { id: "emberAbyss", label: "Abyss", cost: { action: 0, focus: 0, heroism: 0 }, requiresRune: "oblivion" },
  emberSignara: { id: "emberSignara", label: "Signara", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "control" },
  emberAura: { id: "emberAura", label: "Aura", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "storm" },
  emberAkon: { id: "emberAkon", label: "Akon", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "kinesis" },
  emberLuxarum: { id: "emberLuxarum", label: "Luxarum", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "illumination" },
  emberCora: { id: "emberCora", label: "Cora", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "earth" },
  emberPrimordis: { id: "emberPrimordis", label: "Primordis", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "illusion" },
  emberRagen: { id: "emberRagen", label: "Ragen", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "flame" },
  emberHeart: { id: "emberHeart", label: "Heart", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "life" },
  emberMayis: { id: "emberMayis", label: "Mayis", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "frost" },
  emberOrbis: { id: "emberOrbis", label: "Orbis", cost: { action: 0, focus: 1, heroism: 0 }, requiresRune: "soul" }
};

/**
 * Authoritative spellcraft ID registry: every rune, gesture, and inflection ID
 * (Crucible core plus Ember additions) mapped to its component kind.
 * IDs are unique across the three kinds, so an ID names its kind unambiguously.
 */
export const SPELLCRAFT_KINDS = Object.freeze(Object.fromEntries([
  ...Object.keys(MECHANICS_RUNES).map((id) => [id, "rune"]),
  ...Object.keys(MECHANICS_GESTURES).map((id) => [id, "gesture"]),
  ...Object.keys(MECHANICS_INFLECTIONS).map((id) => [id, "inflection"])
]));

function kindOf(id) {
  if (Object.hasOwn(MECHANICS_RUNES, id)) return "rune";
  if (Object.hasOwn(MECHANICS_GESTURES, id)) return "gesture";
  if (Object.hasOwn(MECHANICS_INFLECTIONS, id)) return "inflection";
  return null;
}

function inLive(id, group) {
  const live = liveRecords(group);
  return Boolean(live && typeof live === "object" && Object.hasOwn(live, id));
}

/**
 * Resolve which kind of spellcraft component an ID names.
 * Uses the authoritative registry first (Crucible core plus Ember additions),
 * then live Foundry records for anything registered at runtime, and only falls
 * back to the item's name or keywords for IDs nobody recognizes.
 * Returns null when the ID is empty.
 */
export function spellcraftKind(id, hintText = undefined) {
  const mark = String(id || "").trim();
  if (!mark) return null;
  const known = kindOf(mark);
  if (known) return known;
  if (inLive(mark, "gestures")) return "gesture";
  if (inLive(mark, "inflections")) return "inflection";
  if (inLive(mark, "runes")) return "rune";
  if (hintText === undefined) return null;
  const text = String(hintText || "");
  if (/gesture/i.test(text)) return "gesture";
  if (/inflection/i.test(text)) return "inflection";
  return "rune";
}

/**
 * Live spellcraft records from the running Crucible system, so rule values
 * inside Foundry always come from the installed SYSTEM.SPELL tables.
 */
function liveRecords(kind) {
  const key = kind.toUpperCase();
  return globalThis.CONFIG?.CRUCIBLE?.SPELL?.[key]
    ?? globalThis.SYSTEM?.SPELL?.[key]
    ?? globalThis.crucible?.CONST?.SPELL?.[key]
    ?? globalThis.crucible?.api?.CONST?.SPELL?.[key]
    ?? null;
}

/** True when Crucible's own spellcraft tables are available (inside Foundry). */
export function hasLiveSpellcraft() {
  return Boolean(liveRecords("runes") && liveRecords("gestures"));
}

function normalizeCost(cost = {}) {
  return {
    action: Number(cost.action) || 0,
    focus: Number(cost.focus) || 0,
    heroism: Number(cost.heroism) || 0
  };
}

function fallbackFor(kind) {
  if (kind === "runes") return MECHANICS_RUNES;
  if (kind === "gestures") return MECHANICS_GESTURES;
  return MECHANICS_INFLECTIONS;
}

export function spellRecords(kind) {
  const live = liveRecords(kind);
  const fallback = fallbackFor(kind);
  const source = live && typeof live === "object" ? { ...fallback, ...live } : fallback;
  const out = {};
  for (const [id, entry] of Object.entries(source)) {
    if (!entry || typeof entry !== "object") continue;
    // Keep each kind's table to its own components, even if a live record is misfiled.
    const registered = spellcraftKind(id);
    if (registered && registered !== kind.slice(0, -1)) continue;
    out[id] = {
      ...fallback[id],
      ...entry,
      id: entry.id || id,
      cost: normalizeCost(entry.cost ?? fallback[id]?.cost),
      damage: {
        base: Number(entry.damage?.base ?? fallback[id]?.damage?.base) || 0,
        bonus: Number(entry.damage?.bonus ?? fallback[id]?.damage?.bonus) || 0
      },
      range: {
        maximum: Number(entry.range?.maximum ?? fallback[id]?.range?.maximum) || 0
      }
    };
  }
  return out;
}

export function lookupRecord(kind, id) {
  if (!id) return null;
  return spellRecords(kind)[id] ?? { id, name: id };
}
