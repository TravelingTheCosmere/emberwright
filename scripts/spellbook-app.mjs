import { castComposedSpell, previewSpell, readActorSpellbook } from "../packages/engine/index.mjs";
import { MODULE_ID, TEMPLATE_ROOT } from "./const.mjs";
import { exportActorSpellbook, pickAndImportSpellbook } from "./io.mjs";
import { userCanManage } from "./permissions.mjs";

export async function castSavedSpell({ actorId, spellId } = {}) {
  const actor = game.actors.get(actorId) ?? canvas.tokens?.controlled?.[0]?.actor ?? game.user?.character;
  if (!actor) {
    ui.notifications.warn(game.i18n.localize("EMBERWRIGHT.NoActor"));
    return false;
  }
  if (!userCanManage(actor)) {
    ui.notifications.warn(game.i18n.localize("EMBERWRIGHT.NoPermission"));
    return false;
  }
  return castComposedSpell(actor, { id: spellId }, { dialog: true });
}

function createSpellbookAppClass() {
  const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

  return class SpellbookApp extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
      id: "emberwright-spellbook",
      classes: ["emberwright-spellbook"],
      tag: "section",
      window: { title: "EMBERWRIGHT.Spellbook.Title", icon: "fa-solid fa-book", resizable: true },
      position: { width: 420, height: 520 },
      actions: {
        cast: SpellbookApp.#onCast,
        importBook: SpellbookApp.#onImport,
        exportBook: SpellbookApp.#onExport
      }
    };

    static PARTS = {
      body: { template: `${TEMPLATE_ROOT}/spellbook.hbs` }
    };

    constructor(actor, options = {}) {
      super(options);
      this.actor = actor;
    }

    get title() {
      return `${game.i18n.localize("EMBERWRIGHT.Spellbook.Title")}: ${this.actor?.name ?? ""}`;
    }

    async _prepareContext() {
      const spellbook = readActorSpellbook(this.actor);
      const canManage = userCanManage(this.actor);
      return {
        actorName: this.actor?.name ?? "",
        bookName: spellbook.name,
        canManage,
        spells: spellbook.spells.map((spell) => {
          const preview = previewSpell(this.actor, spell);
          return {
            ...spell,
            action: preview.cost?.action ?? "",
            focus: preview.cost?.focus ?? "",
            range: preview.range ?? "",
            damage: preview.damage ? `${preview.damage.total} ${preview.damage.type}`.trim() : ""
          };
        }),
        empty: spellbook.spells.length === 0
      };
    }

    _onRender(context, options) {
      super._onRender(context, options);
      for (const row of this.element.querySelectorAll("[data-spell-drag]")) {
        row.setAttribute("draggable", "true");
        row.addEventListener("dragstart", (event) => {
          event.dataTransfer?.setData("text/plain", JSON.stringify({
            type: "emberwright.spell",
            actorId: this.actor?.id ?? "",
            spellId: row.dataset.spellDrag,
            name: row.dataset.spellName || row.dataset.spellDrag
          }));
        });
      }
    }

    static async #onCast(_event, target) {
      await castSavedSpell({ actorId: this.actor?.id, spellId: target.dataset.id });
    }

    static async #onImport() {
      await pickAndImportSpellbook();
      this.render();
    }

    static #onExport() {
      try {
        exportActorSpellbook(this.actor);
      } catch (error) {
        ui.notifications.error(error?.message ?? String(error));
      }
    }
  };
}

const openBooks = new Map();
let SpellbookApp = null;

export async function openSpellbook(actor) {
  if (!actor) {
    ui.notifications.warn(game.i18n.localize("EMBERWRIGHT.NoActor"));
    return null;
  }
  if (!userCanManage(actor) && !game.user.isGM) {
    ui.notifications.warn(game.i18n.localize("EMBERWRIGHT.NoPermission"));
    return null;
  }
  if (!SpellbookApp) SpellbookApp = createSpellbookAppClass();
  let app = openBooks.get(actor.id);
  if (!app) {
    app = new SpellbookApp(actor);
    openBooks.set(actor.id, app);
  }
  await app.render({ force: true });
  return app;
}

function actorFromSheet(app) {
  return app?.actor ?? app?.document ?? null;
}

function canOpenSpellbook(actor) {
  return Boolean(actor && actor.type === "hero" && (userCanManage(actor) || game.user.isGM));
}

function addSheetButton(app, buttons) {
  const actor = actorFromSheet(app);
  if (!canOpenSpellbook(actor)) return;
  buttons.unshift({
    label: game.i18n.localize("EMBERWRIGHT.Spellbook.Title"),
    class: "emberwright-spellbook",
    icon: "fa-solid fa-book",
    onclick: () => openSpellbook(actor)
  });
}

function addHeaderControl(app, controls) {
  const actor = actorFromSheet(app);
  if (!canOpenSpellbook(actor)) return;
  controls.unshift({
    icon: "fa-solid fa-book",
    label: game.i18n.localize("EMBERWRIGHT.Spellbook.Title"),
    onClick: () => openSpellbook(actor)
  });
}

function addDirectoryButton(_app, element) {
  const root = element instanceof HTMLElement ? element : element?.[0];
  if (!root || root.querySelector(".emberwright-import-btn")) return;
  if (!game.user.isGM && ![...(game.actors ?? [])].some((actor) => userCanManage(actor))) return;
  const header = root.querySelector(".directory-header .action-buttons, .header-actions, .directory-header");
  if (!header) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "emberwright-import-btn";
  button.innerHTML = `<i class="fa-solid fa-file-import"></i> ${game.i18n.localize("EMBERWRIGHT.Import.Button")}`;
  button.addEventListener("click", () => pickAndImportSpellbook());
  header.append(button);
}

export function registerSpellbookUi() {
  Hooks.on("getHeaderControlsActorSheetV2", addHeaderControl);
  Hooks.on("getActorSheetHeaderButtons", addSheetButton);
  Hooks.on("renderActorDirectory", addDirectoryButton);
}

export { MODULE_ID };
