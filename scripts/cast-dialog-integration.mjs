import { isCastWindowEnabled } from "./settings.mjs";
import { buildCastReadout, getSavedSpellsForActor, isCastDialogApp } from "./native-helpers.mjs";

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

function selectHasOption(select, value) {
  if (!select) return false;
  return Array.from(select.options ?? []).some((opt) => opt.value === value);
}

function applySavedSpellToDialog(form, spell) {
  const runeSelect = form.querySelector('select[name="rune"]');
  const gestureSelect = form.querySelector('select[name="gesture"]');
  const inflectionSelect = form.querySelector('select[name="inflection"]');

  const updates = [
    [runeSelect, spell.rune || ""],
    [inflectionSelect, spell.inflection || ""],
    [gestureSelect, spell.gesture || ""]
  ];

  for (const [select, nextValue] of updates) {
    if (!select || select.disabled) continue;
    if (nextValue && !selectHasOption(select, nextValue)) continue;
    if (select.value === nextValue) continue;
    select.value = nextValue;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function buildSavedSpellsStrip(form, spells, current) {
  const runeSelect = form.querySelector('select[name="rune"]');
  const gestureSelect = form.querySelector('select[name="gesture"]');
  const inflectionSelect = form.querySelector('select[name="inflection"]');

  const usable = spells.filter((spell) => {
    if (!spell.castable) return false;
    if (runeSelect && !selectHasOption(runeSelect, spell.rune)) return false;
    if (gestureSelect && !selectHasOption(gestureSelect, spell.gesture)) return false;
    if (spell.inflection && inflectionSelect && !selectHasOption(inflectionSelect, spell.inflection)) return false;
    return true;
  });

  if (usable.length === 0) return null;

  const strip = document.createElement("div");
  strip.className = "ew-cast-strip";
  strip.dataset.ewCastStrip = "true";

  const heading = document.createElement("h3");
  heading.className = "divider ew-cast-strip-heading";
  heading.textContent = localize("EMBERWRIGHT.CastDialog.SavedSpells", "Saved Spells");
  strip.append(heading);

  const chips = document.createElement("div");
  chips.className = "ew-cast-chips";

  for (const spell of usable) {
    const isActive = spell.rune === current.rune
      && spell.gesture === current.gesture
      && (spell.inflection || "") === (current.inflection || "");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isActive ? "ew-cast-chip is-active" : "ew-cast-chip";
    btn.dataset.spellId = spell.id;
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");

    const img = document.createElement("img");
    img.className = "ew-cast-chip-icon";
    img.src = spell.img;
    img.alt = "";
    img.width = 17;
    img.height = 17;
    btn.append(img);

    const label = document.createElement("span");
    label.textContent = spell.name;
    btn.append(label);

    btn.addEventListener("click", (event) => {
      event.preventDefault();
      applySavedSpellToDialog(form, spell);
    });

    chips.append(btn);
  }

  strip.append(chips);
  return strip;
}

function buildReadoutElement(readout) {
  if (!readout?.ready) return null;

  const box = document.createElement("div");
  box.className = "ew-cast-readout";
  box.dataset.ewCastReadout = "true";

  const row = document.createElement("div");
  row.className = "ew-cast-readout-row";

  const cells = [
    [localize("EMBERWRIGHT.CastDialog.Cost", "Cost"), readout.costText || "—"],
    [localize("EMBERWRIGHT.CastDialog.Range", "Range"), readout.rangeText || "—"],
    [readout.effectHeading || localize("EMBERWRIGHT.CastDialog.Effect", "Effect"), readout.effectText || "—"],
    [localize("EMBERWRIGHT.CastDialog.Target", "Target"), readout.targetText || "—"]
  ];

  for (const [key, value] of cells) {
    const cell = document.createElement("div");
    cell.className = "ew-cast-readout-cell";

    const k = document.createElement("span");
    k.className = "ew-cast-readout-k";
    k.textContent = key;

    const v = document.createElement("span");
    v.className = "ew-cast-readout-v";
    v.textContent = value;

    cell.append(k, v);
    row.append(cell);
  }

  box.append(row);

  if (readout.oddsLabel || readout.oddsText) {
    const sub = document.createElement("div");
    sub.className = readout.legal ? "ew-cast-readout-sub" : "ew-cast-readout-sub is-warning";

    const left = document.createElement("span");
    left.textContent = readout.oddsLabel;
    sub.append(left);

    if (readout.oddsText) {
      const right = document.createElement("span");
      right.textContent = readout.oddsText;
      sub.append(right);
    }

    box.append(sub);
  }

  return box;
}

function currentSelectionFromDialog(form, app) {
  const runeSelect = form.querySelector('select[name="rune"]');
  const gestureSelect = form.querySelector('select[name="gesture"]');
  const inflectionSelect = form.querySelector('select[name="inflection"]');
  return {
    rune: runeSelect?.value || app?.action?.rune?.id || "",
    gesture: gestureSelect?.value || app?.action?.gesture?.id || "",
    inflection: inflectionSelect ? (inflectionSelect.value || "") : (app?.action?.inflection?.id || "")
  };
}

export function enhanceCastDialog(app, html) {
  try {
    if (!isCastDialogApp(app)) return;
    const root = resolveRootElement(app, html);
    if (!root) return;

    for (const existing of root.querySelectorAll("[data-ew-cast-strip], [data-ew-cast-readout]")) {
      existing.remove();
    }

    if (!isCastWindowEnabled()) return;

    const form = root.tagName === "FORM" ? root : root.querySelector("form");
    if (!form) return;

    const componentGroups = form.querySelectorAll(".form-group.spell-component");
    if (componentGroups.length === 0) return;

    const actor = app.action?.actor ?? null;
    if (!actor) return;

    const current = currentSelectionFromDialog(form, app);
    const savedSpells = getSavedSpellsForActor(actor);

    const strip = buildSavedSpellsStrip(form, savedSpells, current);
    if (strip) {
      componentGroups[0].before(strip);
    }

    const readout = buildCastReadout(actor, current);
    const readoutEl = buildReadoutElement(readout);
    if (readoutEl) {
      const lastGroup = componentGroups[componentGroups.length - 1];
      lastGroup.after(readoutEl);
    }

    if (!form.dataset.ewReadoutBound) {
      form.dataset.ewReadoutBound = "true";
      form.addEventListener("change", (event) => {
        if (!["rune", "gesture", "inflection"].includes(event.target?.name)) return;
        const next = currentSelectionFromDialog(form, app);
        const nextReadout = buildReadoutElement(buildCastReadout(actor, next));
        const prev = form.querySelector("[data-ew-cast-readout]");
        if (prev && nextReadout) prev.replaceWith(nextReadout);
      });
    }
  } catch (error) {
    console.warn("emberwright | cast dialog integration skipped:", error);
  }
}

export function registerCastDialogIntegration() {
  Hooks.on("renderSpellCastDialog", (app, html) => {
    enhanceCastDialog(app, html);
  });

  Hooks.on("renderApplicationV2", (app, html) => {
    if (!isCastDialogApp(app)) return;
    enhanceCastDialog(app, html);
  });
}
