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
  if (damage.restoration) {
    const word = damage.resource === "morale" ? "rallying" : "healing";
    return damage.total ? `${damage.total} ${word}` : word[0].toUpperCase() + word.slice(1);
  }
  return `${damage.total} ${damage.type || ""}`.trim();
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
