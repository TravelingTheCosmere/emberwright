import { checkSpellsForActor } from "./validate.mjs";

export const SPELLBOOK_FORMAT = "emberwright";
export const SPELLBOOK_VERSION = 1;
export const MODULE_ID = "emberwright";
export const TOOLKIT_MODULE_ID = "ember-crucible-toolkit";

export function emptySpellbook(name = "Spellbook") {
  return { name: String(name || "Spellbook").trim() || "Spellbook", spells: [] };
}

export function normalizeSpell(entry) {
  if (!entry || typeof entry !== "object") return null;
  const rune = String(entry.rune || "").trim();
  const gesture = String(entry.gesture || "").trim();
  if (!rune || !gesture) return null;
  const inflection = String(entry.inflection || "").trim();
  const id = entry.id || ["spell", rune, gesture, inflection || "none"].join(".");
  return {
    id,
    rune,
    gesture,
    inflection,
    name: String(entry.name || [inflection, rune, gesture].filter(Boolean).join(" ")).trim()
  };
}

export function normalizeSpellbook(book) {
  const source = book && typeof book === "object" ? book : {};
  const spells = [];
  const seen = new Set();
  for (const entry of source.spells ?? []) {
    const spell = normalizeSpell(entry);
    if (!spell || seen.has(spell.id)) continue;
    seen.add(spell.id);
    spells.push(spell);
  }
  return {
    name: String(source.name || "Spellbook").trim() || "Spellbook",
    spells
  };
}

export function exportSpellbookFile({ actor, spellbook }) {
  return {
    format: SPELLBOOK_FORMAT,
    version: SPELLBOOK_VERSION,
    actor: {
      id: actor?.id || actor?._id || "",
      name: actor?.name || ""
    },
    spellbook: normalizeSpellbook(spellbook)
  };
}

export function parseSpellbookFile(raw) {
  const data = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!data || typeof data !== "object") throw new Error("Spellbook file must be a JSON object.");
  if (data.format !== SPELLBOOK_FORMAT) throw new Error("This file is not an Emberwright spellbook.");
  if (Number(data.version) !== SPELLBOOK_VERSION) {
    throw new Error(`Unsupported Emberwright file version "${data.version}".`);
  }
  return {
    format: SPELLBOOK_FORMAT,
    version: SPELLBOOK_VERSION,
    actor: {
      id: data.actor?.id || "",
      name: data.actor?.name || ""
    },
    spellbook: normalizeSpellbook(data.spellbook)
  };
}

export function serializeSpellbookFile(file) {
  return `${JSON.stringify(parseSpellbookFile(file), null, 2)}\n`;
}

export function readActorSpellbook(actor) {
  const stored = actor?.getFlag?.(MODULE_ID, "spellbook")
    ?? actor?.flags?.[MODULE_ID]?.spellbook
    ?? null;
  return normalizeSpellbook(stored);
}

export function matchActor(file, actors) {
  const list = Array.isArray(actors) ? actors : [];
  const wantedId = String(file?.actor?.id || "").trim();
  const wantedName = String(file?.actor?.name || "").trim();
  if (wantedId) {
    const byId = list.find((actor) => (actor.id || actor._id) === wantedId);
    if (byId) return { status: "matched", reason: "id", actor: byId, candidates: [byId] };
  }
  if (wantedName) {
    const byName = list.filter((actor) => String(actor.name || "") === wantedName);
    if (byName.length === 1) return { status: "matched", reason: "name", actor: byName[0], candidates: byName };
    if (byName.length > 1) return { status: "ambiguous", reason: "name", actor: null, candidates: byName };
  }
  return { status: "unmatched", reason: "", actor: null, candidates: [] };
}

export function canManageSpellbook(actor, user) {
  if (!actor || !user) return false;
  if (user.isGM) return true;
  if (typeof actor.testUserPermission === "function") {
    try {
      return Boolean(actor.testUserPermission(user, "OWNER"));
    } catch {
      // Fall through to isOwner.
    }
  }
  if (typeof actor.isOwner === "boolean") return actor.isOwner;
  const ownership = actor.ownership ?? {};
  const level = ownership[user.id] ?? ownership.default ?? 0;
  return Number(level) >= 3;
}

export function planSpellbookImport(file, actors) {
  const parsed = parseSpellbookFile(file);
  const match = matchActor(parsed, actors);
  const checks = match.actor ? checkSpellsForActor(match.actor, parsed.spellbook.spells) : [];
  const warnings = checks.filter((entry) => entry.problem)
    .map((entry) => ({ id: entry.spell.id, name: entry.spell.name, problem: entry.problem }));
  return {
    warnings,
    file: parsed,
    match,
    requiresConfirm: true,
    spellCount: parsed.spellbook.spells.length
  };
}

export async function applySpellbookImport(actor, file, { confirmed = false, user } = {}) {
  if (!confirmed) {
    throw new Error("Import cancelled: confirm the matching actor before writing.");
  }
  if (!canManageSpellbook(actor, user)) {
    throw new Error("Only the actor owner or a GM can write this spellbook.");
  }
  const parsed = parseSpellbookFile(file);
  const spellbook = normalizeSpellbook(parsed.spellbook);
  // Keep uncastable spells, but record which ones this actor can't cast so the
  // spellbook can warn about them instead of saving them silently.
  spellbook.warnings = checkSpellsForActor(actor, spellbook.spells)
    .filter((entry) => entry.problem)
    .map((entry) => ({ id: entry.spell.id, name: entry.spell.name, problem: entry.problem }));
  if (typeof actor.setFlag === "function") {
    await actor.setFlag(MODULE_ID, "spellbook", spellbook);
  } else {
    actor.flags = actor.flags ?? {};
    actor.flags[MODULE_ID] = { ...(actor.flags[MODULE_ID] ?? {}), spellbook };
  }
  return spellbook;
}

export function migrateToolkitFavorites(actor) {
  const already = actor?.getFlag?.(MODULE_ID, "migratedFromToolkit")
    ?? actor?.flags?.[MODULE_ID]?.migratedFromToolkit;
  if (already) return { migrated: false, spellbook: readActorSpellbook(actor) };

  const favorites = actor?.getFlag?.(TOOLKIT_MODULE_ID, "spellFavorites")
    ?? actor?.flags?.[TOOLKIT_MODULE_ID]?.spellFavorites
    ?? [];
  const current = readActorSpellbook(actor);
  const incoming = Array.isArray(favorites) ? favorites.map(normalizeSpell).filter(Boolean) : [];
  const spellbook = normalizeSpellbook({
    name: current.name,
    spells: [...current.spells, ...incoming]
  });
  return { migrated: incoming.length > 0 || favorites !== undefined, spellbook, incomingCount: incoming.length };
}

export async function applyToolkitMigration(actor, user) {
  if (!canManageSpellbook(actor, user)) return readActorSpellbook(actor);
  const already = actor?.getFlag?.(MODULE_ID, "migratedFromToolkit")
    ?? actor?.flags?.[MODULE_ID]?.migratedFromToolkit;
  if (already) return readActorSpellbook(actor);
  const result = migrateToolkitFavorites(actor);
  if (typeof actor.setFlag === "function") {
    await actor.setFlag(MODULE_ID, "spellbook", result.spellbook);
    await actor.setFlag(MODULE_ID, "migratedFromToolkit", true);
  } else {
    actor.flags = actor.flags ?? {};
    actor.flags[MODULE_ID] = {
      ...(actor.flags[MODULE_ID] ?? {}),
      spellbook: result.spellbook,
      migratedFromToolkit: true
    };
  }
  return result.spellbook;
}
