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
  reshape: { id: "reshape", cost: { action: 0, focus: 1, heroism: 0 } }
};

function liveRecords(kind) {
  return globalThis.CONFIG?.CRUCIBLE?.SPELL?.[kind.toUpperCase()]
    ?? globalThis.crucible?.api?.CONST?.SPELL?.[kind.toUpperCase()]
    ?? null;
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
  const source = live && typeof live === "object" ? live : fallback;
  const out = {};
  for (const [id, entry] of Object.entries(source)) {
    if (!entry || typeof entry !== "object") continue;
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
