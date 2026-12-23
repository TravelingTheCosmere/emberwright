import {
  applySpellbookImport,
  applyToolkitMigration,
  exportSpellbookFile,
  parseSpellbookFile,
  planSpellbookImport,
  readActorSpellbook
} from "../packages/engine/index.mjs";
import { MODULE_ID } from "./const.mjs";
import { assertCanManage, currentUser, userCanManage } from "./permissions.mjs";

function worldActors() {
  return [...(game.actors ?? [])];
}

function downloadJson(filename, data) {
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function confirmImport(plan) {
  const actor = plan.match.actor;
  const content = await foundry.applications.handlebars.renderTemplate(
    `modules/${MODULE_ID}/templates/import.hbs`,
    {
      actorName: actor?.name ?? "",
      actorId: actor?.id ?? "",
      reason: plan.match.reason,
      spellCount: plan.spellCount,
      bookName: plan.file.spellbook.name,
      unmatched: plan.match.status !== "matched",
      warnings: plan.warnings ?? [],
      hasWarnings: Boolean(plan.warnings?.length)
    }
  );
  if (plan.match.status !== "matched") {
    ui.notifications.warn(game.i18n.localize("EMBERWRIGHT.Import.Unmatched"));
    return false;
  }
  const confirmed = await foundry.applications.api.DialogV2.confirm({
    window: { title: game.i18n.localize("EMBERWRIGHT.Import.Title") },
    content,
    rejectClose: false,
    modal: true
  });
  return confirmed === true;
}

export async function importSpellbookFile(raw, { confirm = confirmImport } = {}) {
  const parsed = parseSpellbookFile(raw);
  const plan = planSpellbookImport(parsed, worldActors());
  const confirmed = await confirm(plan);
  if (!confirmed) return null;
  const actor = plan.match.actor;
  assertCanManage(actor);
  const written = await applySpellbookImport(actor, parsed, { confirmed: true, user: currentUser() });
  if (written?.warnings?.length) {
    const count = written.warnings.length;
    ui.notifications.warn(game.i18n.format("EMBERWRIGHT.Import.Uncastable", { count, spells: written.warnings.map((w) => w.name).join(", ") }));
  }
  return written;
}

export async function pickAndImportSpellbook() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,.emberwright.json,application/json";
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const written = await importSpellbookFile(text);
      if (written && !written.warnings?.length) ui.notifications.info(game.i18n.localize("EMBERWRIGHT.Import.Done"));
    } catch (error) {
      ui.notifications.error(error?.message ?? String(error));
    }
  });
  input.click();
  return input;
}

export function exportActorSpellbook(actor) {
  if (!actor) throw new Error("Choose an actor before exporting.");
  if (!userCanManage(actor)) {
    throw new Error("Only the actor owner or a GM can export this spellbook.");
  }
  const file = exportSpellbookFile({
    actor: { id: actor.id, name: actor.name },
    spellbook: readActorSpellbook(actor)
  });
  const slug = String(actor.name || "spellbook").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "spellbook";
  downloadJson(`${slug}.emberwright.json`, file);
  return file;
}

export async function migrateWorldFavorites() {
  const user = currentUser();
  for (const actor of worldActors()) {
    if (!userCanManage(actor, user)) continue;
    try {
      await applyToolkitMigration(actor, user);
    } catch (error) {
      console.warn(`${MODULE_ID} | toolkit favorite migration skipped for ${actor.name}:`, error);
    }
  }
}
