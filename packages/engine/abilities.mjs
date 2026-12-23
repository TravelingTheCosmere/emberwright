function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const ANCESTRY_PRIMARY_START = 3;
const ANCESTRY_SECONDARY_START = 2;
const ANCESTRY_DEFAULT_START = 1;

// Ember Character Builder exports name the ancestry but do not embed its starting abilities.
// Primary / secondary ability for each Ember ancestry (Ember 0.6.5 crucible-character pack).
const BUILDER_ANCESTRY_ABILITIES = {
  emberaltyra: ["presence", "toughness"],
  emberashka: ["dexterity", "wisdom"],
  embercorak: ["toughness", "strength"],
  emberdrakon: ["toughness", "intellect"],
  emberfej: ["dexterity", "presence"],
  emberhulgrun: ["wisdom", "toughness"],
  emberhuman: ["wisdom", "dexterity"],
  human: ["wisdom", "dexterity"],
  emberketh: ["presence", "dexterity"],
  emberkiska: ["dexterity", "intellect"],
  emberkivahr: ["strength", "wisdom"],
  embernirae: ["presence", "dexterity"],
  embersignborn: ["intellect", "dexterity"],
  embersignborn0: ["intellect", "dexterity"],
  embersignborn00: ["intellect", "dexterity"],
  embersignborn000: ["intellect", "dexterity"],
  embersignborn0000: ["intellect", "dexterity"],
  emberthornling: ["toughness", "wisdom"],
  embervrjnhar: ["strength", "wisdom"],
  emberwirrun: ["intellect", "strength"],
  emberzeph: ["intellect", "presence"]
};

/** Ancestry primary/secondary abilities for an actor or parsed character, when known. */
export function ancestryAbilities(actor) {
  const embedded = actor?.system?.details?.ancestry?.abilities;
  if (embedded && (embedded.primary || embedded.secondary)) {
    return { primary: embedded.primary || "", secondary: embedded.secondary || "" };
  }
  const builderId = String(actor?.ancestryId || "").toLowerCase();
  const pair = BUILDER_ANCESTRY_ABILITIES[builderId];
  return pair ? { primary: pair[0], secondary: pair[1] } : { primary: "", secondary: "" };
}

/**
 * Crucible ability totals: value when prepared, otherwise
 * initial + base + increases + bonus. Exports do not store initial, so it comes
 * from the ancestry: 3 for the primary ability, 2 for the secondary, 1 otherwise.
 */
export function abilityTotal(ability, ancestryInitial = ANCESTRY_DEFAULT_START) {
  if (!ability || typeof ability !== "object") return num(ability);
  if (typeof ability.value === "number") return ability.value;
  const initial = typeof ability.initial === "number"
    ? ability.initial
    : (typeof ability.start === "number" ? ability.start : ancestryInitial);
  return initial + num(ability.base) + num(ability.increases) + num(ability.bonus);
}

export function actorAbilityValue(actor, abilityId) {
  const ability = actor?.system?.abilities?.[abilityId];
  if (ability && typeof ability === "object" && typeof ability.value === "number") return ability.value;
  const { primary, secondary } = ancestryAbilities(actor);
  const initial = abilityId === primary
    ? ANCESTRY_PRIMARY_START
    : abilityId === secondary ? ANCESTRY_SECONDARY_START : ANCESTRY_DEFAULT_START;
  if (ability == null) return initial;
  return abilityTotal(ability, initial);
}

/** CrucibleActor#getAbilityBonus uses Math.round(ability.value / 2). */
export function abilityBonusFromValue(value) {
  return Math.round(num(value) / 2);
}

/**
 * CrucibleActor#getAbilityBonus: average of the scaling abilities, divided by 2:
 * round(sum / (count * 2)).
 */
export function scalingAbilityBonus(actor, scaling) {
  const list = (Array.isArray(scaling) ? scaling : String(scaling ?? "").split("."))
    .map((id) => String(id || "").trim())
    .filter(Boolean);
  if (!list.length) return 0;
  const sum = list.reduce((total, id) => total + actorAbilityValue(actor, id), 0);
  return Math.round(sum / (list.length * 2));
}

export function abilityBonus(actor, abilityId) {
  if (!abilityId) return 0;
  if (typeof actor?.getAbilityBonus === "function") {
    try {
      return Number(actor.getAbilityBonus(abilityId)) || 0;
    } catch {
      // Fall through to the half-value formula.
    }
  }
  return scalingAbilityBonus(actor, abilityId);
}

const RANKS = [
  { bonus: -4, required: 0 },
  { bonus: 0, required: 2 },
  { bonus: 1, required: 6 },
  { bonus: 2, required: 14 },
  { bonus: 3, required: 30 }
];

/** Crucible SYSTEM.PROFICIENCY.getRankBonus. */
export function rankBonus(points) {
  let rank = 0;
  for (let k = 0; k < RANKS.length; k += 1) {
    if (points < RANKS[k].required) break;
    rank = k;
  }
  const current = RANKS[rank];
  const next = RANKS[rank + 1];
  if (!next) return current.bonus;
  const steps = next.bonus - current.bonus;
  if (steps <= 1) return current.bonus;
  return current.bonus + Math.floor((steps * (points - current.required)) / (next.required - current.required));
}

/**
 * Training points in one training. Prepared actors carry `points`; exports store
 * only purchased increases, so rebuild from background training and talents.
 */
export function trainingPoints(actor, trainingId) {
  if (!trainingId) return 0;
  const live = actor?.training?.[trainingId] ?? actor?.system?.training?.[trainingId];
  if (live && typeof live.points === "number") return live.points;
  let points = 0;
  const background = actor?.system?.details?.background?.training;
  if (Array.isArray(background)) points += background.filter((id) => id === trainingId).length;
  else if (background && typeof background === "object") points += Object.keys(background).filter((id) => id === trainingId).length;
  const items = Array.isArray(actor?.items) ? actor.items : (Array.isArray(actor?.items?.contents) ? actor.items.contents : []);
  for (const item of items) {
    if (item?.type === "talent" && item.system?.training === trainingId) points += 1;
  }
  points += num(live?.increases) + num(live?.bonus);
  return points;
}

/**
 * CrucibleActor#getSkillBonus. Spellcasting is always intuitive when the rune is
 * known, which counts one extra training point.
 */
export function skillBonus(actor, training, { intuitive = false } = {}) {
  const list = (Array.isArray(training) ? training : [training]).filter(Boolean);
  if (!list.length) return 0;
  let best = -Infinity;
  for (const id of list) best = Math.max(best, rankBonus(trainingPoints(actor, id) + (intuitive ? 1 : 0)));
  return best;
}
