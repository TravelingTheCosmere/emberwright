import { isSheetSpellbookEnabled } from "./settings.mjs";
import { buildSpellDragData, getSavedSpellsForActor } from "./native-helpers.mjs";
import { castSavedSpell } from "./spellbook-app.mjs";
import { userCanManage } from "./permissions.mjs";

function localize(key, fallback) {
  const i18n = globalThis.game?.i18n;
  if (i18n?.has?.(key)) return i18n.localize(key);
  return fallback;
}

function resolveRootElement(app, html) {
  if (html instanceof HTMLElement) return html;
  if (html?.[0] instanceof HTMLElement) return html[0];
  if (app?.element instanceof HTMLElement) return app.element;
  if (app?.element?.[0] instanceof HTMLElement) return app.element[0];
  return null;
}

function findInsertionPoint(spellsTab) {
  const sections = Array.from(spellsTab.querySelectorAll(":scope > .sheet-section"));
  const iconicLocalized = localize("ACTOR.SECTIONS.ICONIC.header", "Iconic Spells").toLowerCase();

  const iconicSection = sections.find((section) => {
    const header = section.querySelector("h2, h3, .section-header")?.textContent?.trim().toLowerCase() ?? "";
    return header.startsWith(iconicLocalized) || /\biconic\b/i.test(header);
  });
  if (iconicSection) return { mode: "before", target: iconicSection };

  const inflectionSection = sections.find((section) => {
    const header = section.querySelector("h2, h3, .section-header")?.textContent?.trim().toLowerCase() ?? "";
    return /\binflection/i.test(header);
  });
  if (inflectionSection) return { mode: "after", target: inflectionSection };

  return { mode: "append", target: spellsTab };
}

function buildSpellbookSection(actor, spells, canManage) {
  const section = document.createElement("div");
  section.className = "sheet-section item-section flexcol ew-sheet-spellbook";
  section.dataset.ewSpellbookSection = "true";

  const header = document.createElement("h3");
  header.className = "section-header";
  header.textContent = localize("EMBERWRIGHT.Spellbook.Title", "Spellbook");
  section.append(header);

  const list = document.createElement("ol");
  list.className = "items-list";
  list.dataset.tooltipDirection = "LEFT";

  if (spells.length === 0) {
    const empty = document.createElement("li");
    empty.className = "hint";
    empty.textContent = localize("EMBERWRIGHT.Spellbook.SheetEmpty", "No saved Emberwright spells yet.");
    list.append(empty);
    section.append(list);
    return section;
  }

  for (const spell of spells) {
    const row = document.createElement("li");
    row.className = spell.castable ? "line-item ew-sheet-spell" : "line-item ew-sheet-spell is-uncastable";
    row.setAttribute("draggable", "true");
    row.dataset.spellId = spell.id;

    const img = document.createElement("img");
    img.className = "icon";
    img.src = spell.img;
    img.alt = spell.name;
    row.append(img);

    const title = document.createElement("div");
    title.className = "title";

    const nameEl = document.createElement("h4");
    nameEl.textContent = spell.name;
    title.append(nameEl);

    const tagsEl = document.createElement("div");
    tagsEl.className = "tags";

    for (const tagText of spell.tags) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = tagText;
      tagsEl.append(tag);
    }

    if (!spell.castable) {
      const warnTag = document.createElement("span");
      warnTag.className = "tag unmet";
      warnTag.textContent = localize("EMBERWRIGHT.Spellbook.Uncastable", "Can't cast");
      if (spell.problem) warnTag.title = spell.problem;
      tagsEl.append(warnTag);
    }

    title.append(tagsEl);
    row.append(title);

    const controls = document.createElement("div");
    controls.className = "controls";

    const castBtn = document.createElement("button");
    castBtn.type = "button";
    castBtn.className = "ew-sheet-cast";
    castBtn.dataset.ewCast = spell.id;
    castBtn.textContent = localize("EMBERWRIGHT.Spellbook.Cast", "Cast");
    if (!canManage || !spell.castable) castBtn.disabled = true;
    castBtn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      castSavedSpell(actor, spell.id);
    });
    controls.append(castBtn);

    const grip = document.createElement("span");
    grip.className = "ew-sheet-grip";
    grip.setAttribute("aria-hidden", "true");
    grip.dataset.tooltip = localize("EMBERWRIGHT.Spellbook.DragHint", "Drag a saved spell onto the macro bar to cast it later.");
    const gripIcon = document.createElement("i");
    gripIcon.className = "fa-solid fa-grip-vertical";
    grip.append(gripIcon);
    controls.append(grip);

    row.append(controls);

    row.addEventListener("dragstart", (event) => {
      const payload = buildSpellDragData(actor, spell);
      event.dataTransfer?.setData("text/plain", JSON.stringify(payload));
    });

    list.append(row);
  }

  section.append(list);
  return section;
}

export function enhanceHeroSheet(app, html) {
  try {
    const actor = app?.actor ?? app?.document ?? null;
    if (!actor || actor.type !== "hero") return;

    const root = resolveRootElement(app, html);
    if (!root) return;

    const spellsTab = root.querySelector('section.tab[data-tab="spells"]')
      ?? root.querySelector('[data-tab="spells"]');
    if (!spellsTab) return;

    for (const existing of spellsTab.querySelectorAll("[data-ew-spellbook-section]")) {
      existing.remove();
    }

    if (!isSheetSpellbookEnabled()) return;

    const spells = getSavedSpellsForActor(actor);
    const canManage = userCanManage(actor);
    const section = buildSpellbookSection(actor, spells, canManage);

    const placement = findInsertionPoint(spellsTab);
    if (placement.mode === "before") placement.target.before(section);
    else if (placement.mode === "after") placement.target.after(section);
    else placement.target.append(section);
  } catch (error) {
    console.warn("emberwright | hero sheet spellbook integration skipped:", error);
  }
}

export function registerSheetSpellbookIntegration() {
  Hooks.on("renderHeroSheet", (app, html) => {
    enhanceHeroSheet(app, html);
  });
}
