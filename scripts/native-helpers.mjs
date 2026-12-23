import {
  DEFENSE_NAMES,
  characterLevel,
  checkSpellsForActor,
  defensePresetDc,
  describeSpell,
  effectHeading,
  effectLabel,
  outcomeOdds,
  previewSpell,
  readActorSpellbook,
  spellProblem,
  targetedDefense
} from "../packages/engine/index.mjs";

/**
 * Runtime Foundry core icon paths for Crucible's 12 Arcane Runes.
 * Referenced by path at runtime only; never bundled into the repository.
 */
export const RUNE_ICON_PATHS = Object.freeze({
  control: "icons/magic/control/hypnosis-mesmerism-eye.webp",
  death: "icons/magic/unholy/hand-claw-fire-blue.webp",
  earth: "icons/magic/earth/projectile-boulder-debris.webp",
  flame: "icons/magic/fire/barrier-wall-flame-ring-yellow.webp",
  frost: "icons/magic/water/snowflake-ice-snow-white.webp",
  illumination: "icons/magic/light/projectile-beam-yellow.webp",
  illusion: "icons/magic/light/projectile-smoke-blue-white.webp",
  kinesis: "icons/magic/movement/pinwheel-turning-blue.webp",
  life: "icons/magic/life/heart-shadow-red.webp",
  oblivion: "icons/magic/unholy/barrier-shield-glowing-pink.webp",
  soul: "icons/magic/light/projectile-halo-teal.webp",
  storm: "icons/magic/lightning/bolt-strike-blue.webp"
});

export const DEFAULT_SPELL_ICON = "icons/magic/air/air-smoke-casting.webp";

function liveSystemSpell(override) {
  return override
    ?? globalThis.CONFIG?.SYSTEM?.SPELL
    ?? globalThis.crucible?.SYSTEM?.SPELL
    ?? globalThis.SYSTEM?.SPELL
    ?? null;
}

function actorItemsArray(actor) {
  const items = actor?.items;
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (Array.isArray(items.contents)) return items.contents;
  if (typeof items[Symbol.iterator] === "function") return [...items];
  return [];
}

/**
 * Resolve a rune's runtime icon path:
 * 1. Live Crucible SYSTEM.SPELL.RUNES[runeId].img
 * 2. Actor's grimoire rune entry or embedded rune item img
 * 3. Known Foundry core runtime fallback path for the rune
 */
export function resolveRuneIconPath(runeId, { actor = null, systemSpell = null } = {}) {
  const key = String(runeId || "").trim().toLowerCase();
  if (!key) return DEFAULT_SPELL_ICON;

  const spellConfig = liveSystemSpell(systemSpell);
  const fromConfig = spellConfig?.RUNES?.[key]?.img ?? spellConfig?.runes?.[key]?.img;
  if (typeof fromConfig === "string" && fromConfig.trim()) return fromConfig.trim();

  const grimoireRune = actor?.grimoire?.runes?.get?.(key) ?? actor?.grimoire?.runes?.[key];
  if (typeof grimoireRune?.img === "string" && grimoireRune.img.trim()) return grimoireRune.img.trim();

  for (const item of actorItemsArray(actor)) {
    const mark = String(item?.system?.spellcraft || item?.system?.rune || "").trim().toLowerCase();
    if (mark === key && typeof item?.img === "string" && item.img.trim()) {
      return item.img.trim();
    }
  }

  return RUNE_ICON_PATHS[key] ?? DEFAULT_SPELL_ICON;
}

/**
 * Format spell cost in Crucible's native title-case phrasing, e.g.
 * "3 Actions · 1 Focus" or "2 Actions · 1 Focus · 1 Heroism".
 */
export function formatCostText(cost) {
  if (!cost) return "";
  const parts = [];
  const actions = Number(cost.action);
  if (Number.isFinite(actions)) {
    parts.push(`${actions} ${actions === 1 ? "Action" : "Actions"}`);
  }
  const focus = Number(cost.focus);
  if (Number.isFinite(focus)) {
    parts.push(`${focus} Focus`);
  }
  const heroism = Number(cost.heroism);
  if (Number.isFinite(heroism) && heroism > 0) {
    parts.push(`${heroism} Heroism`);
  }
  return parts.join(" · ");
}

/** Format range for compact readout cells, e.g. "60 ft" or "Self". */
export function formatRangeText(preview) {
  if (!preview?.ready) return "";
  return preview.range ? `${preview.range} ft` : "Self";
}

/** Format range for sheet tag chips, e.g. "Range 60 ft" or "Self". */
export function formatRangeTag(preview) {
  if (!preview?.ready) return "";
  return preview.range ? `Range ${preview.range} ft` : "Self";
}

function formatNativeEffectText(preview) {
  if (!preview?.ready) return "";
  const raw = effectLabel(preview);
  if (!raw) return "";
  return raw.replace(/^(\d+\s+)([a-z])/, (_match, prefix, letter) => prefix + letter.toUpperCase());
}

function targetTextForReadout(defense) {
  if (!defense || !defense.label) return "—";
  return defense.label;
}

/**
 * Build a clean, reusable summary for a saved spell on an actor.
 * Used by the Hero Sheet Spellbook section and exposed via module.api.getSpellSummary.
 */
export function buildSpellSummary(actor, spell, { systemSpell = null, problem = null } = {}) {
  if (!spell || typeof spell !== "object") return null;
  const preview = previewSpell(actor, spell);
  const issue = problem ?? spellProblem(actor, spell) ?? "";
  const castable = !issue && preview.legal !== false;
  const defense = targetedDefense(preview, spell);
  const costText = preview.ready ? formatCostText(preview.cost) : "";
  const rangeText = formatRangeText(preview);
  const rangeTag = formatRangeTag(preview);
  const heading = effectHeading(preview);
  const effectText = preview.ready ? formatNativeEffectText(preview) : "";
  const targetText = preview.ready ? targetTextForReadout(defense) : "";
  const img = resolveRuneIconPath(spell.rune, { actor, systemSpell });

  const tags = [];
  if (costText) tags.push(costText);
  if (rangeTag) tags.push(rangeTag);
  if (effectText) tags.push(effectText);
  if (targetText && targetText !== "—" && !(targetText === "Self" && rangeTag === "Self")) {
    tags.push(targetText);
  }

  return {
    id: spell.id,
    name: spell.name || spell.id,
    rune: spell.rune || "",
    gesture: spell.gesture || "",
    inflection: spell.inflection || "",
    img,
    castable,
    problem: issue || (preview.legal === false ? (preview.reason || "Can't cast") : ""),
    costText,
    rangeText,
    effectHeading: heading,
    effectText,
    targetText,
    defense,
    tags,
    description: preview.ready ? describeSpell(preview, spell) : "",
    preview
  };
}

/**
 * Read and summarize all saved Emberwright spells for an actor.
 */
export function getSavedSpellsForActor(actor, { systemSpell = null } = {}) {
  if (!actor) return [];
  const spellbook = readActorSpellbook(actor);
  const problems = new Map(
    checkSpellsForActor(actor, spellbook.spells).map((entry) => [entry.spell.id, entry.problem])
  );
  return spellbook.spells
    .map((spell) => buildSpellSummary(actor, spell, { systemSpell, problem: problems.get(spell.id) ?? "" }))
    .filter(Boolean);
}

/**
 * Format compact outcome odds for the Cast Window readout footer.
 */
export function formatOddsSummary(odds, defense) {
  if (!odds) return "";
  const crit = Math.round(odds.criticalHit);
  const hit = Math.round(odds.hit);
  if (odds.physical) {
    const graze = Math.round(odds.graze);
    const critMiss = Math.round(odds.criticalMiss);
    return `Crit ${crit}% · Hit ${hit}% · Graze ${graze}% · Crit Miss ${critMiss}%`;
  }
  const miss = Math.max(0, Math.round(odds.miss + odds.criticalMiss));
  const hitLabel = defense?.kind === "restoration" ? "Restore" : "Hit";
  return `Crit ${crit}% · ${hitLabel} ${hit}% · Miss ${miss}%`;
}

function formatOddsLabel(defense, presetLabel, dc) {
  if (!defense?.usesDefense) return "No attack roll required";
  if (defense.kind === "restoration") {
    const threshold = defense.detail || DEFENSE_NAMES[defense.id] || "Threshold";
    return `Restore chance vs. ${presetLabel} ${threshold} ${dc}`;
  }
  if (defense.kind === "cleanse") {
    return `Cleanse chance vs. ${presetLabel} Removal DC ${dc}`;
  }
  const name = DEFENSE_NAMES[defense.id] || "Defense";
  return `Hit chance vs. ${presetLabel} ${name} ${dc}`;
}

/**
 * Compute live readout data for Crucible's SpellCastDialog given the current
 * component selection (rune, gesture, inflection).
 */
export function buildCastReadout(actor, selection, { preset = "moderate", systemSpell = null } = {}) {
  const rune = String(selection?.rune || "").trim();
  const gesture = String(selection?.gesture || "").trim();
  const inflection = String(selection?.inflection || "").trim();

  if (!rune || !gesture) {
    return { ready: false, rune, gesture, inflection };
  }

  const preview = previewSpell(actor, { rune, gesture, inflection });
  if (!preview?.ready) {
    return { ready: false, rune, gesture, inflection };
  }

  const defense = targetedDefense(preview, { rune, gesture, inflection });
  const level = characterLevel(actor);
  const dc = defensePresetDc(preset, level);
  const presetLabel = preset[0].toUpperCase() + preset.slice(1);
  const costText = formatCostText(preview.cost);
  const rangeText = formatRangeText(preview);
  const heading = effectHeading(preview);
  const effectText = formatNativeEffectText(preview);
  const targetText = targetTextForReadout(defense);
  const img = resolveRuneIconPath(rune, { actor, systemSpell });

  const legal = preview.legal !== false;
  let odds = null;
  let oddsLabel = "";
  let oddsText = "";

  if (!legal) {
    oddsLabel = preview.reason || "This combination cannot be cast.";
  } else if (defense.usesDefense && preview.hasDice !== false && dc != null) {
    odds = outcomeOdds({ bonus: preview.attackBonus ?? 0, dc, defense: defense.id });
    oddsLabel = formatOddsLabel(defense, presetLabel, dc);
    oddsText = formatOddsSummary(odds, defense);
  } else {
    oddsLabel = "No attack roll required";
  }

  return {
    ready: true,
    legal,
    rune,
    gesture,
    inflection,
    img,
    costText,
    rangeText,
    effectHeading: heading,
    effectText,
    targetText,
    defense,
    level,
    dc,
    attackBonus: preview.attackBonus ?? 0,
    odds,
    oddsLabel,
    oddsText,
    preview
  };
}

/**
 * Canonical drag payload for Foundry hotbar and Command Dock compatibility.
 */
export function buildSpellDragData(actor, spell, { systemSpell = null } = {}) {
  const actorId = typeof actor === "string" ? actor : (actor?.id ?? "");
  const spellId = typeof spell === "string" ? spell : (spell?.id ?? "");
  const name = (typeof spell === "object" && spell?.name) ? spell.name : spellId;
  const rune = typeof spell === "object" ? spell?.rune : "";
  const img = (typeof spell === "object" && spell?.img)
    ? spell.img
    : resolveRuneIconPath(rune, { actor: typeof actor === "object" ? actor : null, systemSpell });
  return {
    type: "emberwright.spell",
    actorId,
    spellId,
    name,
    img
  };
}

/**
 * Return true if an ApplicationV2 instance is Crucible's SpellCastDialog for a
 * composed spell, explicitly excluding CounterspellDialog.
 */
export function isCastDialogApp(app, { SpellCastDialogClass = null, CounterspellDialogClass = null } = {}) {
  if (!app || typeof app !== "object") return false;

  const CounterspellCls = CounterspellDialogClass ?? globalThis.crucible?.api?.dice?.CounterspellDialog ?? null;
  if (CounterspellCls && app instanceof CounterspellCls) return false;
  if (app.constructor?.name === "CounterspellDialog") return false;

  const SpellCastCls = SpellCastDialogClass ?? globalThis.crucible?.api?.dice?.SpellCastDialog ?? null;
  const isSpellCast = (SpellCastCls && app instanceof SpellCastCls) || app.constructor?.name === "SpellCastDialog";
  if (!isSpellCast) return false;

  if (app.action && app.action.isComposed === false) return false;
  return true;
}
