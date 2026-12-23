import { lookupRecord, spellcraftKind } from "./catalog.mjs";
import { knownComponents } from "./compose.mjs";

function ids(list) {
  return new Set((list ?? []).map((entry) => (typeof entry === "string" ? entry : entry?.id)).filter(Boolean));
}

/**
 * Why a saved spell can't be cast by this actor, or "" when it can.
 * Mirrors Crucible's composed-spell checks: every component must be in the
 * actor's grimoire, and Ember rune-locked inflections must match their rune.
 */
export function spellProblem(spell, known) {
  const rune = String(spell?.rune || "").trim();
  const gesture = String(spell?.gesture || "").trim();
  const inflection = String(spell?.inflection || "").trim();
  if (spellcraftKind(rune) !== "rune") return `"${rune}" is not a known rune`;
  if (spellcraftKind(gesture) !== "gesture") return `"${gesture}" is not a known gesture`;
  if (inflection && spellcraftKind(inflection) !== "inflection") return `"${inflection}" is not a known inflection`;
  const missing = [];
  if (!known.runes.has(rune)) missing.push(`the ${lookupRecord("runes", rune)?.label || rune} rune`);
  if (!known.gestures.has(gesture)) missing.push(`the ${lookupRecord("gestures", gesture)?.label || gesture} gesture`);
  if (inflection && !known.inflections.has(inflection)) missing.push(`the ${lookupRecord("inflections", inflection)?.label || inflection} inflection`);
  if (missing.length) return `this character doesn't know ${missing.join(" or ")}`;
  const requiresRune = inflection ? lookupRecord("inflections", inflection)?.requiresRune : "";
  if (requiresRune && requiresRune !== rune) {
    return `${lookupRecord("inflections", inflection)?.label || inflection} only works with the ${lookupRecord("runes", requiresRune)?.label || requiresRune} rune`;
  }
  return "";
}

/**
 * Check saved spells against an actor. Returns one entry per spell with a
 * `problem` string (empty when the actor can cast it).
 */
export function checkSpellsForActor(actor, spells) {
  const components = knownComponents(actor);
  const known = {
    runes: ids(components.runes),
    gestures: ids(components.gestures),
    inflections: ids(components.inflections)
  };
  return (spells ?? []).map((spell) => ({ spell, problem: spellProblem(spell, known) }));
}
