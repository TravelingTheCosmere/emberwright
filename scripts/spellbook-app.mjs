import { castComposedSpell, costSummary, damageLabel, effectLabel, describeSpell, iconSvgMarkup, checkSpellsForActor, previewSpell, readActorSpellbook, targetedDefense } from "../packages/engine/index.mjs";
import { MODULE_ID, TEMPLATE_ROOT } from "./const.mjs";
import { exportActorSpellbook, pickAndImportSpellbook } from "./io.mjs";
import { userCanManage } from "./permissions.mjs";

function defenseText(preview, spell) {
  const defense = targetedDefense(preview, spell);
  if (defense.kind === "restoration") return `${defense.label} · ${defense.detail}`;
  return defense.label;
}

export async function castSavedSpell(actorOrOptions = {}, maybeSpellId) {
  let actor = null;
  let spellId = maybeSpellId;

  if (actorOrOptions && typeof actorOrOptions === "object" && !("spellId" in actorOrOptions)) {
    actor = actorOrOptions;
  } else if (typeof actorOrOptions === "string") {
    actor = globalThis.game?.actors?.get?.(actorOrOptions) ?? null;
  } else if (actorOrOptions && typeof actorOrOptions === "object") {
    actor = globalThis.game?.actors?.get?.(actorOrOptions.actorId) ?? null;
    if (spellId === undefined) spellId = actorOrOptions.spellId;
  }

  actor = actor ?? globalThis.canvas?.tokens?.controlled?.[0]?.actor ?? globalThis.game?.user?.character ?? null;
  if (!actor) {
    globalThis.ui?.notifications?.warn?.(globalThis.game?.i18n?.localize?.("EMBERWRIGHT.NoActor") ?? "Select a hero before casting.");
    return false;
  }
  if (!userCanManage(actor)) {
    globalThis.ui?.notifications?.warn?.(globalThis.game?.i18n?.localize?.("EMBERWRIGHT.NoPermission") ?? "Only the actor owner or a GM can use this spellbook.");
    return false;
  }
  return castComposedSpell(actor, { id: spellId }, { dialog: true });
}

function createSpellbookAppClass() {
  const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

  return class SpellbookApp extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
      id: "emberwright-spellbook-{id}",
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
      const problems = new Map(checkSpellsForActor(this.actor, spellbook.spells).map((entry) => [entry.spell.id, entry.problem]));
      const canManage = userCanManage(this.actor);
      return {
        actorName: this.actor?.name ?? "",
        bookName: spellbook.name,
        brandIcon: iconSvgMarkup("ui", "brand", { className: "ew-icon", size: 20 }),
        canManage,
        spells: spellbook.spells.map((spell) => {
          const preview = previewSpell(this.actor, spell);
          const rangeText = preview.ready ? (preview.range ? `${preview.range} ft` : "Self") : (preview.range ?? "");
          return {
            ...spell,
            problem: problems.get(spell.id) || "",
            runeId: spell.rune || "",
            runeIcon: iconSvgMarkup("rune", spell.rune, { className: "ew-icon", size: 18 }),
            cost: preview.ready ? costSummary(preview.cost) : `${preview.cost?.action ?? ""} action · ${preview.cost?.focus ?? ""} focus`,
            range: rangeText,
            damage: preview.ready ? effectLabel(preview) : "",
            defense: preview.ready ? defenseText(preview, spell) : "",
            summary: preview.ready ? describeSpell(preview, spell) : ""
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

export function notifyError(error) {
  const message = error?.message ?? String(error);
  globalThis.ui?.notifications?.error?.(message);
  return message;
}

export async function openSpellbook(actor) {
  try {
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
  } catch (error) {
    notifyError(error);
    return null;
  }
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

export function spellbookHeaderControl(actor, open = openSpellbook) {
  return {
    action: "emberwrightSpellbook",
    icon: "fa-solid fa-book",
    label: game.i18n.localize("EMBERWRIGHT.Spellbook.Title"),
    classes: "emberwright-spellbook",
    onClick: (event) => {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      return open(actor);
    }
  };
}

let menuActor = null;
let menuBound = false;

function addHeaderControl(app, controls) {
  const actor = actorFromSheet(app);
  if (!canOpenSpellbook(actor)) return;
  menuActor = actor;
  if (controls.some((entry) => entry?.action === "emberwrightSpellbook")) return;
  controls.unshift(spellbookHeaderControl(actor));
}

function bindSpellbookMenuFallback() {
  if (menuBound || typeof document === "undefined") return;
  menuBound = true;
  document.addEventListener("click", (event) => {
    const item = event.target?.closest?.(".context-item");
    if (!item || !menuActor) return;
    const label = game.i18n.localize("EMBERWRIGHT.Spellbook.Title");
    if (item.textContent.trim() !== label) return;
    event.preventDefault();
    event.stopPropagation();
    openSpellbook(menuActor);
  }, true);
}

export function dispatchHeaderControl(control, sheet, event, target) {
  if (typeof control?.onClick === "function") return control.onClick(event, target);
  const handler = sheet?.options?.actions?.[control?.action];
  if (typeof handler === "function") return handler.call(sheet, event, target);
  return sheet?._onClickAction?.(event, target);
}

export function mountDirectoryImportButton(root, {
  canImport = true,
  label = "Import Spellbook",
  onImport = () => {}
} = {}) {
  if (!root || root.querySelector?.(".emberwright-import-btn")) return null;
  if (!canImport) return null;
  const header = root.querySelector?.(".directory-header .action-buttons, .directory-header .header-actions, .header-actions, .action-buttons, .directory-header") ?? root;
  if (!header?.append) return null;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "emberwright-import-btn";
  button.innerHTML = `<i class="fa-solid fa-file-import"></i> ${label}`;
  button.addEventListener("click", (event) => {
    event.preventDefault?.();
    Promise.resolve()
      .then(() => onImport())
      .catch((error) => notifyError(error));
  });
  header.append(button);
  return button;
}

function addDirectoryButton(app, element) {
  try {
    const root = element instanceof HTMLElement ? element : element?.[0] ?? app?.element;
    const canImport = Boolean(game.user?.isGM || [...(game.actors ?? [])].some((actor) => userCanManage(actor)));
    const button = mountDirectoryImportButton(root, {
      canImport,
      label: game.i18n.localize("EMBERWRIGHT.Import.Button"),
      onImport: () => pickAndImportSpellbook()
    });
    if (canImport && root && !button && !root.querySelector?.(".emberwright-import-btn")) {
      ui.notifications.warn(game.i18n.localize("EMBERWRIGHT.Import.NoDirectory"));
    }
  } catch (error) {
    notifyError(error);
  }
}

export function registerSpellbookUi() {
  for (const hook of [
    "getHeaderControlsHeroSheet",
    "getHeaderControlsCrucibleBaseActorSheet",
    "getHeaderControlsActorSheetV2"
  ]) {
    Hooks.on(hook, addHeaderControl);
  }
  Hooks.on("getActorSheetHeaderButtons", addSheetButton);
  Hooks.on("renderActorDirectory", addDirectoryButton);
  bindSpellbookMenuFallback();
}

export { MODULE_ID };
