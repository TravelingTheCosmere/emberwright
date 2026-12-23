import { MODULE_ID, TEMPLATE_ROOT } from "./const.mjs";
import { castSavedSpell, openSpellbook, registerSpellbookUi } from "./spellbook-app.mjs";
import { exportActorSpellbook, importSpellbookFile, migrateWorldFavorites } from "./io.mjs";
import { registerHotbarDrop } from "./macros.mjs";

Hooks.once("init", () => {
  foundry.applications.handlebars.loadTemplates([
    `${TEMPLATE_ROOT}/spellbook.hbs`,
    `${TEMPLATE_ROOT}/import.hbs`
  ]);
  registerApi();
});

Hooks.once("ready", async () => {
  if (game.system.id !== "crucible") return;
  registerSpellbookUi();
  registerHotbarDrop();
  await migrateWorldFavorites();
});

function registerApi() {
  const module = game.modules.get(MODULE_ID);
  if (!module) return;
  module.api = {
    openSpellbook,
    importSpellbookFile,
    exportActorSpellbook,
    castSavedSpell
  };
}
