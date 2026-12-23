import { lookupRecord } from "./catalog.mjs";
import { componentLabel, damageLabel, damageTypeName } from "./labels.mjs";

/**
 * Concise, original plain-English mechanical summaries for every Crucible Rune,
 * Gesture, and Inflection (including all 13 Ember inflections).
 */

export const RUNE_DESCRIPTIONS = Object.freeze({
  control: "Psychic domination targeting Morale against Willpower; scales with Wisdom.",
  death: "Corrupting necrotic force targeting Health against Fortitude; scales with Presence.",
  earth: "Corrosive acid and stone force targeting Health against Reflex; scales with Wisdom.",
  flame: "Searing fire targeting Health against Reflex; scales with Intellect.",
  frost: "Biting cold targeting Health against Fortitude; scales with Wisdom.",
  illumination: "Radiant light targeting Health against Reflex; scales with Presence.",
  illusion: "Phantasmal psychic force targeting Morale against Willpower; scales with Intellect.",
  kinesis: "Physical telekinetic force (bludgeoning, piercing, or slashing) targeting Health against Physical defense; scales with Presence.",
  life: "Restorative vitality that heals Health by default (or deals poison against Fortitude when inverted); scales with Wisdom.",
  oblivion: "Unmaking void energy targeting Morale against Willpower; scales with Intellect.",
  soul: "Restorative spirit energy that rallies Morale by default (or deals void against Willpower when inverted); scales with Presence.",
  storm: "Crackling electricity targeting Health against Reflex; scales with Intellect."
});

export const GESTURE_DESCRIPTIONS = Object.freeze({
  arrow: "Single-target ranged projectile up to 60 ft (1 hand, 3 Action, 1 Focus).",
  aspect: "Self-targeted mantle channeling the rune's nature onto the caster (2 Action, 1 Focus).",
  aura: "Maintained 20 ft aura radiating around the caster (2 hands, 5 Action, 1 Focus).",
  blast: "Explosive 6 ft area detonation up to 60 ft away (2 hands, 5 Action, 2 Focus).",
  cone: "Sweeping cone up to 30 ft from the caster (2 hands, 5 Action, 2 Focus).",
  conjure: "Summons an elemental or arcane ally within 30 ft (2 hands, 4 Action, 1 Focus).",
  create: "Manifests a physical or arcane construct within 10 ft (2 hands, 4 Action, 1 Focus).",
  fan: "Short-range sweeping fan up to 6 ft (1 hand, 3 Action, 1 Focus).",
  influence: "Close-quarters single-target weave within 1 ft (1 hand, 3 Action, 1 Focus).",
  pulse: "Outward 10 ft shockwave centered on the caster (2 hands, 4 Action, 1 Focus).",
  ray: "Focused 30 ft linear beam from the caster (1 hand, 4 Action, 1 Focus).",
  sense: "Maintained 30 ft sensory aura detecting the rune's resonance (1 hand, 3 Action, 1 Focus).",
  step: "Swift arcane movement up to 20 ft with a minor elemental burst (0 hands, 1 Action, 1 Focus).",
  strike: "Imbues a weapon attack with the rune's power at weapon range (0 hands, weapon Action, 1 Focus).",
  surge: "Wide 10 ft surging line extending 15 ft forward (2 hands, 5 Action, 2 Focus).",
  touch: "Fast melee contact spell at 1 ft range (1 hand, 2 Action, 1 Focus).",
  ward: "Protective self-ward guarding against the rune's domain (1 hand, 2 Action, 1 Focus)."
});

export const INFLECTION_DESCRIPTIONS = Object.freeze({
  compose: "Spend +1 Action to reduce Focus cost by 1 for deliberate, economical casting.",
  determine: "Spend +1 Focus to steady the weave and improve casting reliability.",
  eluding: "Spend +1 Focus to weave evasive motion into the cast.",
  extend: "Spend +1 Action and +1 Focus to prolong the spell's lasting effect.",
  negate: "No extra cost. Turns a damaging spell into a harmless cleanse that removes ongoing damage, inverts Life and Soul restoration, and turns Aspect into a touch curse.",
  pull: "Spend +1 Focus to draw affected targets toward the caster or focal point.",
  push: "Spend +1 Focus to drive affected targets away from the caster or focal point.",
  quicken: "Spend +1 Focus to shave 1 Action off the casting time.",
  reach: "Spend +1 Action and +1 Focus to extend the spell's effective range.",
  react: "Spend +2 Focus to unleash the spell as a reactive counter.",
  reshape: "Spend +2 Focus to alter the spell's area or targeting geometry.",
  emberGlyphspeak: "Signborn lineage inflection: spend +1 Heroism to cast by glyph and cut Action cost by 2.",
  emberDrakonfire: "Flame lineage inflection (+1 Heroism): marks Flame spells Deadly, lets Toughness scale the cast, and pierces fire resistance.",
  emberAbyss: "Oblivion attunement inflection (0 extra cost): on a critical hit, refunds the spell's Focus cost and grants +2 Focus (once per encounter).",
  emberSignara: "Control attunement inflection (+1 Focus): on a critical hit, grants +2 Action (once per encounter).",
  emberAura: "Storm attunement inflection (+1 Focus): resets movement spent this turn so you can reposition freely.",
  emberAkon: "Kinesis attunement inflection (+1 Focus): automatically shifts physical damage to whichever type (bludgeoning, piercing, or slashing) the target resists least.",
  emberLuxarum: "Illumination attunement inflection (+1 Focus): on a hit, leaves the target Exposed for 1 round.",
  emberCora: "Earth attunement inflection (+1 Focus): on a critical hit, leaves the target Restrained for 1 round.",
  emberPrimordis: "Illusion attunement inflection (+1 Focus): on a critical hit, turns the caster Invisible for 1 round.",
  emberRagen: "Flame attunement inflection (+1 Focus): spreads Burning to nearby foes when the spell ignites a target.",
  emberHeart: "Life attunement inflection (+1 Focus): channels dual-mode radiant/vital power, healing wounds on allies or striking Fortitude on foes.",
  emberMayis: "Frost attunement inflection (+1 Focus): channels dual-mode cold power, mending wounds on allies or biting Fortitude on foes.",
  emberOrbis: "Soul attunement inflection (+1 Focus): channels dual-mode psychic power, easing madness on allies or piercing Willpower on foes."
});

const GESTURE_PHRASES = Object.freeze({
  arrow: "Launches a single-target projectile",
  aspect: "Wraps the caster in an arcane aspect",
  aura: "Maintains a 20 ft aura around the caster",
  blast: "Detonates a 6 ft area blast",
  cone: "Sweeps a cone from the caster",
  conjure: "Conjures a summoned ally",
  create: "Manifests a created construct",
  fan: "Sweeps a close-range fan",
  influence: "Weaves a close-quarters single-target spell",
  pulse: "Emits a 10 ft shockwave around the caster",
  ray: "Fires a focused linear beam",
  sense: "Maintains a 30 ft sensory aura",
  step: "Shifts the caster with an arcane step",
  strike: "Channels arcane power through a weapon strike",
  surge: "Unleashes a 10 ft wide surging line",
  touch: "Delivers arcane force by touch",
  ward: "Raises a protective self-ward"
});

const INFLECTION_CLAUSES = Object.freeze({
  compose: "shaped with Compose (+1 Action, −1 Focus) to conserve Focus",
  determine: "steadied with Determine (+1 Focus)",
  eluding: "paired with Eluding (+1 Focus) for evasive casting",
  extend: "prolonged with Extend (+1 Action, +1 Focus)",
  negate: "inverted with Negate",
  pull: "infused with Pull (+1 Focus) to draw targets inward",
  push: "infused with Push (+1 Focus) to drive targets back",
  quicken: "accelerated with Quicken (−1 Action, +1 Focus)",
  reach: "extended with Reach (+1 Action, +1 Focus) for greater range",
  react: "held with React (+2 Focus) as a reactive cast",
  reshape: "altered with Reshape (+2 Focus) to adjust its geometry",
  emberGlyphspeak: "spoken via Glyphspeak (−2 Action, +1 Heroism)",
  emberDrakonfire: "empowered with Drakonfire (+1 Heroism) for Deadly fire that scales with Toughness and pierces resistance",
  emberAbyss: "attuned to Abyss to refund Focus and gain +2 Focus on a critical hit",
  emberSignara: "attuned to Signara (+1 Focus) to gain +2 Action on a critical hit",
  emberAura: "attuned to Aura (+1 Focus) to refresh your movement after casting",
  emberAkon: "attuned to Akon (+1 Focus) to target the foe's lowest physical resistance",
  emberLuxarum: "attuned to Luxarum (+1 Focus) to leave hit targets Exposed for 1 round",
  emberCora: "attuned to Cora (+1 Focus) to Restrain targets for 1 round on a critical hit",
  emberPrimordis: "attuned to Primordis (+1 Focus) to turn Invisible for 1 round on a critical hit",
  emberRagen: "attuned to Ragen (+1 Focus) to spread Burning to nearby foes",
  emberHeart: "attuned to Heart (+1 Focus) to mend wounds on allies or strike Fortitude on foes",
  emberMayis: "attuned to Mayis (+1 Focus) to mend wounds on allies or chill Fortitude on foes",
  emberOrbis: "attuned to Orbis (+1 Focus) to soothe madness on allies or pierce Willpower on foes"
});

const DEFENSE_LABEL = Object.freeze({
  reflex: "Reflex",
  fortitude: "Fortitude",
  willpower: "Willpower",
  physical: "Physical defense"
});

export function componentDescription(kind, id) {
  const key = String(id || "").trim();
  if (!key) return "";
  if (kind === "rune") return RUNE_DESCRIPTIONS[key] ?? "";
  if (kind === "gesture") return GESTURE_DESCRIPTIONS[key] ?? "";
  if (kind === "inflection") return INFLECTION_DESCRIPTIONS[key] ?? "";
  return "";
}

/** True when a composed spell deals damage (not restoration and more than 0). */
function dealsDamage(preview) {
  const dmg = preview?.damage;
  return Boolean(preview?.ready && dmg && !dmg.restoration && Number(dmg.total) > 0);
}

/**
 * Gesture helper text for the Compose step, adjusted for the current spell:
 * - Reach extends the gesture, so the gesture's own range figure is replaced
 *   with the spell's effective range. Other distances (area sizes, widths) are left alone.
 * - Reach also grows Aura, Pulse, and Sense sizes by half.
 */
export function gestureDescription(id, preview = null, selection = {}) {
  const key = String(id || "").trim();
  let text = GESTURE_DESCRIPTIONS[key] ?? "";
  if (!text) return "";
  const inflectionId = selection.inflection || preview?.inflection?.id || "";
  if (inflectionId !== "reach") return text;
  const gesture = lookupRecord("gestures", key);
  const baseRange = Number(gesture?.range?.maximum) || 0;
  const replaceFigure = (from, to) => {
    const figure = `${from} ft`;
    for (let at = text.indexOf(figure); at !== -1; at = text.indexOf(figure, at + 1)) {
      const before = text[at - 1] ?? "";
      const after = text[at + figure.length] ?? "";
      if (/[\d.]/.test(before) || /\w/.test(after)) continue;
      text = `${text.slice(0, at)}${to} ft with Reach${text.slice(at + figure.length)}`;
      return true;
    }
    return false;
  };
  if (baseRange > 0) {
    const effective = preview?.ready && Number.isFinite(Number(preview.range)) && (selection.gesture || key) === key
      ? Number(preview.range)
      : null;
    if (effective && effective !== baseRange) replaceFigure(baseRange, effective);
    return text;
  }
  const baseSize = { aura: 20, pulse: 10, sense: 30 }[key];
  if (baseSize) replaceFigure(baseSize, Math.floor(baseSize * 1.5));
  return text;
}

/**
 * Assemble a natural, plain-English table summary for a composed spell.
 */
function reachSentence(preview, gestureId, inflectionId) {
  if (inflectionId !== "reach") return "";
  return " Extended with Reach (+1 Action, +1 Focus).";
}

/**
 * Assemble a natural, plain-English table summary for a composed spell.
 */
export function describeSpell(preview, selection = {}, known = null) {
  if (!preview?.ready) return "";
  const gestureId = selection.gesture || preview.gesture?.id || "";
  const runeId = selection.rune || preview.rune?.id || "";
  const inflectionId = selection.inflection || preview.inflection?.id || "";
  const runeLabel = runeId ? componentLabel("rune", runeId, known) : "";
  const dmg = preview.damage || {};
  const resource = dmg.resource === "morale" ? "Morale" : "Health";
  const saveKey = lookupRecord("runes", runeId)?.defense || "";
  const saveText = DEFENSE_LABEL[saveKey] ? ` against ${DEFENSE_LABEL[saveKey]}` : "";
  const reachNote = inflectionId === "reach" ? " with Reach" : "";

  if (preview.legal === false) {
    const needed = componentLabel("rune", preview.requiresRune, known);
    return `This combination can't be cast: ${componentLabel("inflection", inflectionId, known)} only works with the ${needed} rune.`;
  }

  let sentence = "";
  switch (preview.effect) {
    case "resistance": {
      const amount = preview.resistance?.amount ?? dmg.base;
      sentence = `Raises a protective self-ward, granting +${amount} ${damageTypeName(dmg.type)} resistance for 1 round.`;
      break;
    }
    case "aura": {
      const size = preview.areaSize ?? 20;
      const tick = preview.auraTick || {};
      if (tick.restoration) {
        const mode = dmg.resource === "morale" ? "rallying" : "healing";
        sentence = `Maintains a ${size} ft aura around the caster${reachNote}, restoring ${tick.amount} ${resource} (${mode}) each turn to allies inside.`;
      } else if (inflectionId === "negate" && (runeId === "life" || runeId === "soul")) {
        sentence = `Maintains a ${size} ft aura around the caster${reachNote}, dealing ${tick.amount} ${dmg.type} damage to ${resource}${saveText} each turn to enemies inside.`;
      } else {
        sentence = `Maintains a ${size} ft aura around the caster${reachNote}, dealing ${tick.amount} ${dmg.type} damage to ${resource}${saveText} each turn to enemies inside.`;
      }
      break;
    }
    case "cleanse": {
      const delivery = GESTURE_PHRASES[gestureId] ?? `Casts ${componentLabel("gesture", gestureId, known)}`;
      const rangeClause = preview.range ? ` up to ${preview.range} ft` : "";
      sentence = `${delivery}${rangeClause}, cleansing ongoing ${dmg.type} damage instead of dealing damage. The check is rolled against the lowest removal DC.`;
      break;
    }
    case "curse":
      sentence = `Lays a touch curse within ${preview.range || 1} ft, lowering the target's ${damageTypeName(dmg.type)} resistance by 2 for 6 rounds on a hit${saveText}.`;
      break;
    case "aspect":
      sentence = `Wraps the caster in an arcane aspect, granting +2 ${damageTypeName(dmg.type)} resistance and +2 ${damageTypeName(dmg.type)} damage for 6 rounds.`;
      break;
    case "sense":
      sentence = `Maintains a ${preview.areaSize ?? 30} ft sensory aura${reachNote} infused with ${runeLabel}. No roll is made.`;
      break;
    case "summon": {
      const delivery = GESTURE_PHRASES[gestureId] ?? "Summons an ally";
      sentence = `${delivery} within ${preview.range} ft${reachNote} infused with ${runeLabel}.`;
      break;
    }
    default: {
      let delivery = GESTURE_PHRASES[gestureId] ?? `Casts ${componentLabel("gesture", gestureId, known)}`;
      if (gestureId === "strike") delivery = preview.weapon?.name && !preview.weapon.unarmed
        ? `Strikes with ${preview.weapon.name}`
        : "Strikes with the main-hand weapon";
      const rangeClause = preview.range ? ` up to ${preview.range} ft` : "";
      let effectClause = "";
      if (dmg.restoration) {
        const mode = dmg.resource === "morale" ? "rallying" : "healing";
        effectClause = dmg.total ? `, restoring ${dmg.total} ${resource} (${mode})` : `, restoring ${resource} (${mode})`;
      } else if (preview.effect === "weapon" && !dmg.total) {
        effectClause = `, dealing the weapon's damage to ${resource}${saveText}`;
      } else if (Number(dmg.total) > 0) {
        effectClause = `, dealing ${damageLabel(dmg)} damage to ${resource}${saveText}`;
      } else if (runeId) {
        effectClause = ` infused with ${runeLabel}`;
      }
      sentence = `${delivery}${rangeClause}${effectClause}.`;
    }
  }

  if (inflectionId && inflectionId !== "reach") {
    const clause = INFLECTION_CLAUSES[inflectionId];
    if (clause) sentence += ` ${clause[0].toUpperCase() + clause.slice(1)}.`;
    else sentence += ` Modified by ${componentLabel("inflection", inflectionId, known)}.`;
  } else if (inflectionId === "reach" && !sentence.includes("with Reach")) {
    sentence += reachSentence(preview, gestureId, inflectionId);
  }
  return sentence;
}
