function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Crucible ability totals use value when present, otherwise start + base + increases + bonus. */
export function abilityTotal(ability) {
  if (!ability || typeof ability !== "object") return num(ability);
  if (typeof ability.value === "number") return ability.value;
  return num(ability.start) + num(ability.base) + num(ability.increases) + num(ability.bonus);
}

/** CrucibleActor#getAbilityBonus uses Math.round(ability.value / 2). */
export function abilityBonusFromValue(value) {
  return Math.round(num(value) / 2);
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
  return abilityBonusFromValue(abilityTotal(actor?.system?.abilities?.[abilityId]));
}
