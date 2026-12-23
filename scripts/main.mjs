import { MODULE_ID, TEMPLATE_ROOT } from "./const.mjs";
import { readActorSpellbook } from "../packages/engine/index.mjs";
import { castSavedSpell, openSpellbook, registerSpellbookUi } from "./spellbook-app.mjs";
import { exportActorSpellbook, importSpellbookFile, migrateWorldFavorites } from "./io.mjs";
import { registerHotbarDrop } from "./macros.mjs";
import { registerSettings } from "./settings.mjs";
import {
  buildCastReadout,
  buildSpellDragData,
  buildSpellSummary,
  getSavedSpellsForActor,
  resolveRuneIconPath
} from "./native-helpers.mjs";
import { registerCastDialogIntegration } from "./cast-dialog-integration.mjs";
import { registerSheetSpellbookIntegration } from "./sheet-spellbook-integration.mjs";

Hooks.once("init", () => {
  registerSettings();
  foundry.applications.handlebars.loadTemplates([
    `${TEMPLATE_ROOT}/spellbook.hbs`,
    `${TEMPLATE_ROOT}/import.hbs`
  ]);
  registerApi();
});

Hooks.once("ready", async () => {
  if (game.system.id !== "crucible") return;
  registerSpellbookUi();
  registerCastDialogIntegration();
  registerSheetSpellbookIntegration();
  registerHotbarDrop();
  await migrateWorldFavorites();
});

function resolveActor(actorOrId) {
  if (!actorOrId) return null;
  if (typeof actorOrId === "string") return globalThis.game?.actors?.get?.(actorOrId) ?? null;
  return actorOrId;
}

export function createPublicApi() {
  return {
    openSpellbook,
    importSpellbookFile,
    exportActorSpellbook,
    castSavedSpell,
    getSavedSpells(actorOrId) {
      const actor = resolveActor(actorOrId);
      return getSavedSpellsForActor(actor);
    },
    getSpellSummary(actorOrId, spellOrId) {
      const actor = resolveActor(actorOrId);
      if (!actor || !spellOrId) return null;
      if (typeof spellOrId === "string") {
        const spell = readActorSpellbook(actor).spells.find((entry) => entry.id === spellOrId);
        return spell ? buildSpellSummary(actor, spell) : null;
      }
      return buildSpellSummary(actor, spellOrId);
    },
    getCastReadout(actorOrId, selection, options) {
      const actor = resolveActor(actorOrId);
      return buildCastReadout(actor, selection, options);
    },
    resolveRuneIconPath,
    buildSpellDragData
  };
}

function registerApi() {
  const module = game.modules.get(MODULE_ID);
  if (!module) return;
  module.api = createPublicApi();
}
