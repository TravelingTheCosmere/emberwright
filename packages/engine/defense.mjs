import { lookupRecord } from "./catalog.mjs";

/**
 * Generic target-defense helpers for planning spells away from the table.
 * Everything here uses Crucible's public rules math only: the passive base of
 * 12, the level-scaled ability budget, and the 3d8 standard check. No
 * adversary names or stat blocks are involved.
 */

export const DEFENSE_NAMES = Object.freeze({
  reflex: "Reflex",
  fortitude: "Fortitude",
  willpower: "Will",
  physical: "Physical",
  wounds: "Healing Threshold",
  madness: "Rallying Threshold"
});

export const DEFENSE_PRESETS = Object.freeze([
  Object.freeze({ id: "low", label: "Low" }),
  Object.freeze({ id: "moderate", label: "Moderate" }),
  Object.freeze({ id: "high", label: "High" })
]);

/** Crucible passive base for non-physical defenses and restoration thresholds. */
export const PASSIVE_BASE = 12;
const CRITICAL_THRESHOLD = 6;
const MAX_LEVEL = 24;

export function characterLevel(actor) {
  const raw = actor?.system?.advancement?.level ?? actor?.level;
  const level = Math.floor(Number(raw));
  if (!Number.isFinite(level)) return 1;
  return Math.min(Math.max(level, 1), MAX_LEVEL);
}

/**
 * Level scaling for a typical same-level foe's non-physical defense.
 * A generated foe's ability budget is 5 + level, so its level growth over a
 * level 1 foe is floor(level / 2).
 */
export function levelDefenseStep(level) {
  return Math.floor(characterLevel({ level }) / 2);
}

/**
 * Generic Low / Moderate / High defenses for a character of the given level:
 *   Low      = 12 + floor(level / 2)
 *   Moderate = 14 + floor(level / 2)
 *   High     = 17 + floor(level / 2)
 * At level 1 this gives 12 / 14 / 17.
 */
export function defensePresetDc(presetId, level) {
  const step = levelDefenseStep(level);
  if (presetId === "low") return PASSIVE_BASE + step;
  if (presetId === "moderate") return PASSIVE_BASE + 2 + step;
  if (presetId === "high") return PASSIVE_BASE + 5 + step;
  return null;
}

export function defensePresets(level) {
  return DEFENSE_PRESETS.map((preset) => ({ ...preset, dc: defensePresetDc(preset.id, level) }));
}

function gestureTarget(gestureId) {
  const target = lookupRecord("gestures", gestureId)?.target;
  if (!target) return "";
  return typeof target === "string" ? target : String(target.type || "");
}

/**
 * Which defense (or target type) a composed spell is tested against.
 * kind: "defense" (vs. a foe's defense), "restoration" (ally/self healing or
 * rallying against a restoration threshold), or "none" (self, summon, or
 * movement spells that make no attack).
 */
export function targetedDefense(preview, selection = {}) {
  if (!preview?.ready) return { kind: "none", id: "", label: "—", usesDefense: false };
  const gestureId = selection.gesture || preview.gesture?.id || "";
  const runeId = selection.rune || preview.rune?.id || "";
  const target = gestureTarget(gestureId);
  const restoration = Boolean(preview.damage?.restoration);

  if (restoration) {
    const threshold = preview.damage?.resource === "morale" ? "madness" : "wounds";
    const selfOnly = target === "self";
    return {
      kind: "restoration",
      id: threshold,
      label: selfOnly ? "Self" : "Ally",
      detail: DEFENSE_NAMES[threshold],
      usesDefense: true
    };
  }

  if (target === "self") return { kind: "none", id: "self", label: "Self", usesDefense: false };
  if (target === "summon") return { kind: "none", id: "summon", label: "Summon", usesDefense: false };
  if (target === "movement") return { kind: "none", id: "movement", label: "Self", usesDefense: false };

  const defense = preview.defense || lookupRecord("runes", runeId)?.defense || "";
  const name = DEFENSE_NAMES[defense];
  return {
    kind: "defense",
    id: defense,
    label: name ? `vs. ${name}` : "vs. Defense",
    usesDefense: true
  };
}

const THREE_D8 = (() => {
  const counts = new Map();
  for (let a = 1; a <= 8; a += 1) {
    for (let b = 1; b <= 8; b += 1) {
      for (let c = 1; c <= 8; c += 1) {
        const sum = a + b + c;
        counts.set(sum, (counts.get(sum) || 0) + 1);
      }
    }
  }
  return counts;
})();

/**
 * Outcome odds for a plain 3d8 attack roll plus the spell's attack bonus
 * against a defense DC, using Crucible's rules: the roll must exceed the
 * defense, a critical hit beats it by more than 6, and a critical miss falls
 * short by 6 or more. A miss against Physical defense that is not a critical
 * miss is a graze.
 */
export function outcomeOdds({ bonus = 0, dc, defense = "" } = {}) {
  const target = Number(dc);
  if (dc == null || dc === "" || !Number.isFinite(target)) return null;
  const add = Number(bonus) || 0;
  const counts = { criticalHit: 0, hit: 0, miss: 0, criticalMiss: 0 };
  for (const [roll, ways] of THREE_D8) {
    const total = roll + add;
    if (total > target + CRITICAL_THRESHOLD) counts.criticalHit += ways;
    else if (total > target) counts.hit += ways;
    else if (target - total >= CRITICAL_THRESHOLD) counts.criticalMiss += ways;
    else counts.miss += ways;
  }
  const pct = (n) => Math.round((n / 512) * 1000) / 10;
  const physical = defense === "physical";
  return {
    criticalHit: pct(counts.criticalHit),
    hit: pct(counts.hit),
    graze: physical ? pct(counts.miss) : 0,
    miss: physical ? 0 : pct(counts.miss),
    criticalMiss: pct(counts.criticalMiss),
    physical
  };
}
