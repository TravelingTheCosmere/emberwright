import { lookupRecord } from "./catalog.mjs";

function titleCaseId(id) {
  return String(id || "")
    .replace(/^ember(?=[A-Z])/, "")
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const KIND_PLURAL = { rune: "runes", gesture: "gestures", inflection: "inflections" };

/**
 * Human-readable label for a rune, gesture, or inflection ID.
 * Prefers the name the loaded character gives it, then the record's label or
 * localized name, and finally a cleaned-up ID (never a raw `ember...` ID).
 */
export function componentLabel(kind, id, known = null) {
  const mark = String(id || "").trim();
  if (!mark) return "";
  const group = KIND_PLURAL[kind] ?? kind;
  const entry = known?.[group]?.find?.((item) => item.id === mark);
  if (entry?.name && entry.name !== mark) return entry.name;
  const record = lookupRecord(group, mark);
  if (record?.label) return record.label;
  if (record?.name && record.name !== mark && !/^SPELL\./.test(record.name)) return record.name;
  return titleCaseId(mark);
}

/**
 * Subline under a spell title, e.g. "Flame · Arrow · Glyphspeak".
 */
export function spellPartsLabel(selection = {}, known = null) {
  return [
    selection.rune ? componentLabel("rune", selection.rune, known) : "",
    selection.gesture ? componentLabel("gesture", selection.gesture, known) : "",
    selection.inflection ? componentLabel("inflection", selection.inflection, known) : "no inflection"
  ].filter(Boolean).join(" · ");
}

/**
 * Text for a spell's damage figure. Restorative runes (Life, Soul) restore by
 * default in Crucible, so they read as healing (Health) or rallying (Morale);
 * the offensive type is named only when the spell is actually cast offensively.
 */
export function damageLabel(damage) {
  if (!damage) return "—";
  if (damage.cleanse) return "Cleanse";
  if (damage.restoration) {
    const word = damage.resource === "morale" ? "rallying" : "healing";
    return damage.total ? `${damage.total} ${word}` : word[0].toUpperCase() + word.slice(1);
  }
  return `${damage.total} ${damage.type || ""}`.trim();
}

const TYPE_NAMES = {
  psychic: "Psychic", corruption: "Corruption", acid: "Acid", fire: "Fire", cold: "Cold",
  radiant: "Radiant", physical: "Physical", poison: "Poison", void: "Void", electricity: "Electricity",
  bludgeoning: "Bludgeoning", piercing: "Piercing", slashing: "Slashing"
};

export function damageTypeName(type) {
  const key = String(type || "");
  return TYPE_NAMES[key] || (key ? key[0].toUpperCase() + key.slice(1) : "");
}

/**
 * Effect text for a composed spell preview, covering spells that do not deal
 * damage when cast: Ward resistance, Aura damage each turn, Negate cleanse,
 * Aspect buffs and curses, Sense, and summons.
 */
export function effectLabel(preview) {
  if (!preview?.ready) return "—";
  const dmg = preview.damage || {};
  switch (preview.effect) {
    case "resistance":
      return `+${preview.resistance?.amount ?? dmg.base} ${damageTypeName(preview.resistance?.type || dmg.type)} resistance`.replace(/\s+/g, " ");
    case "aura": {
      const tick = preview.auraTick || {};
      if (tick.restoration) return `${tick.amount} ${dmg.resource === "morale" ? "rallying" : "healing"} per turn`;
      return `${tick.amount} ${dmg.type || ""} per turn`.replace(/\s+/g, " ");
    }
    case "cleanse":
      return "Cleanse";
    case "curse":
      return "Curse";
    case "aspect":
      return "Self buff";
    case "sense":
      return "Sense";
    case "summon":
      return "Summon";
    case "weapon":
      return "Weapon damage";
    default:
      return damageLabel(dmg);
  }
}

/** Heading for the effect figure: Damage, Healing, Rallying, Resistance, and so on. */
export function effectHeading(preview) {
  if (!preview?.ready) return "Damage";
  switch (preview.effect) {
    case "resistance": return "Resistance";
    case "aura": return preview.auraTick?.restoration ? "Aura" : "Aura";
    case "cleanse": return "Effect";
    case "curse": return "Effect";
    case "aspect": return "Effect";
    case "sense": return "Effect";
    case "summon": return "Effect";
    default:
      if (preview.damage?.restoration) return preview.damage.resource === "morale" ? "Rallying" : "Healing";
      return "Damage";
  }
}

/**
 * Cost summary for saved-spell rows, e.g. "1 action · 1 focus · 1 heroism".
 * Heroism appears only when the spell costs Heroism.
 */
export function costSummary(cost, { style = "lower" } = {}) {
  if (!cost) return "";
  const cap = (word) => (style === "title" ? word[0].toUpperCase() + word.slice(1) : word);
  const piece = (word, value) => (style === "title" ? `${cap(word)} ${value}` : `${value} ${word}`);
  const parts = [piece("action", cost.action), piece("focus", cost.focus)];
  if (Number(cost.heroism) > 0) parts.push(piece("heroism", cost.heroism));
  return parts.join(" · ");
}
