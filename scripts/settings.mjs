import { MODULE_ID, SETTINGS } from "./const.mjs";

export function registerSettings() {
  if (!globalThis.game?.settings?.register) return;

  game.settings.register(MODULE_ID, SETTINGS.CAST_WINDOW, {
    name: "EMBERWRIGHT.Settings.CastWindow.Name",
    hint: "EMBERWRIGHT.Settings.CastWindow.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, SETTINGS.SHEET_SPELLBOOK, {
    name: "EMBERWRIGHT.Settings.SheetSpellbook.Name",
    hint: "EMBERWRIGHT.Settings.SheetSpellbook.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => {
      for (const app of globalThis.foundry?.applications?.instances?.values?.() ?? []) {
        if (app?.constructor?.name === "HeroSheet" && typeof app.render === "function") {
          app.render();
        }
      }
    }
  });
}

function readBooleanSetting(key, fallback = true) {
  try {
    if (!globalThis.game?.settings?.get) return fallback;
    return Boolean(game.settings.get(MODULE_ID, key));
  } catch {
    return fallback;
  }
}

export function isCastWindowEnabled() {
  return readBooleanSetting(SETTINGS.CAST_WINDOW, true);
}

export function isSheetSpellbookEnabled() {
  return readBooleanSetting(SETTINGS.SHEET_SPELLBOOK, true);
}
