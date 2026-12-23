import {
  characterKey,
  characterLevel,
  defensePresets,
  componentDescription,
  componentLabel,
  costSummary,
  createIconElement,
  damageLabel,
  effectHeading,
  effectLabel,
  describeSpell,
  gestureDescription,
  emptySpellbook,
  exportSpellbookFile,
  knownComponents,
  outcomeOdds,
  parseCharacter,
  previewSpell,
  serializeSpellbookFile,
  spellPartsLabel,
  targetedDefense
} from "../packages/engine/index.mjs";

const STORAGE_INDEX = "emberwright.characters";
const storageKey = (key) => `emberwright.character.${key}`;

const SAMPLE_CASTER = {
  _id: "sampleArcanist01",
  name: "Rowan, Arcanist",
  type: "hero",
  system: {
    abilities: {
      intellect: { base: 4, increases: 0, bonus: 0 },
      presence: { base: 2, increases: 0, bonus: 0 },
      wisdom: { base: 3, increases: 0, bonus: 0 }
    }
  },
  items: [
    { _id: "s-flame", name: "Rune: Flame", type: "talent", system: { spellcraft: "flame", keywords: ["rune"] } },
    { _id: "s-life", name: "Rune: Life", type: "talent", system: { spellcraft: "life", keywords: ["rune"] } },
    { _id: "s-storm", name: "Rune: Storm", type: "talent", system: { spellcraft: "storm", keywords: ["rune"] } },
    { _id: "s-arrow", name: "Gesture: Arrow", type: "talent", system: { spellcraft: "arrow", keywords: ["gesture"] } },
    { _id: "s-blast", name: "Gesture: Blast", type: "talent", system: { spellcraft: "blast", keywords: ["gesture"] } },
    { _id: "s-touch", name: "Gesture: Touch", type: "talent", system: { spellcraft: "touch", keywords: ["gesture"] } },
    { _id: "s-ward", name: "Gesture: Ward", type: "talent", system: { spellcraft: "ward", keywords: ["gesture"] } },
    { _id: "s-glyph", name: "Signborn Lineage", type: "talent", system: { spellcraft: "emberGlyphspeak" } },
    { _id: "s-reach", name: "Inflection: Reach", type: "talent", system: { spellcraft: "reach", keywords: ["inflection"] } },
    { _id: "s-quicken", name: "Inflection: Quicken", type: "talent", system: { spellcraft: "quicken", keywords: ["inflection"] } }
  ]
};

const state = {
  character: null,
  known: null,
  selection: { rune: "", gesture: "", inflection: "" },
  compareIds: [],
  spellbook: emptySpellbook(),
  targetDc: "",
  targetPreset: "",
  spellName: "",
  autoName: "",
  nameEdited: false,
  changing: false,
  renamingId: ""
};

const els = {
  loadPanel: document.getElementById("load-panel"),
  dropzone: document.getElementById("dropzone"),
  file: document.getElementById("character-file"),
  loadSample: document.getElementById("load-sample"),
  status: document.getElementById("load-status"),
  saveHint: document.getElementById("save-hint"),
  bookStatus: document.getElementById("book-status"),
  exportBook: document.getElementById("export-book"),
  empty: document.getElementById("empty-state"),
  planner: document.getElementById("planner"),
  characterBar: document.getElementById("character-bar"),
  characterName: document.getElementById("character-name"),
  characterStats: document.getElementById("character-stats"),
  runesmith: document.getElementById("runesmith-note"),
  runes: document.getElementById("rune-list"),
  gestures: document.getElementById("gesture-list"),
  inflections: document.getElementById("inflection-list"),
  runeDesc: document.getElementById("rune-desc"),
  gestureDesc: document.getElementById("gesture-desc"),
  inflectionDesc: document.getElementById("inflection-desc"),
  runeEmpty: document.getElementById("rune-empty"),
  gestureEmpty: document.getElementById("gesture-empty"),
  inflectionEmpty: document.getElementById("inflection-empty"),
  targetDc: document.getElementById("target-dc"),
  spellCard: document.getElementById("spell-card"),
  previewEmblem: document.getElementById("preview-emblem"),
  previewSummary: document.getElementById("preview-summary"),
  previewAction: document.getElementById("preview-action"),
  previewFocus: document.getElementById("preview-focus"),
  previewRange: document.getElementById("preview-range"),
  previewDamage: document.getElementById("preview-damage"),
  previewDamageLabel: document.getElementById("preview-damage-label"),
  previewDamageIcon: document.getElementById("preview-damage-icon"),
  previewHeroismCell: document.getElementById("preview-heroism-cell"),
  previewHeroism: document.getElementById("preview-heroism"),
  previewDc: document.getElementById("preview-dc"),
  previewDcCell: document.getElementById("preview-dc-cell"),
  previewDcLabel: document.getElementById("preview-dc-label"),
  previewDefense: document.getElementById("preview-defense"),
  defensePresets: document.getElementById("defense-presets"),
  defenseNote: document.getElementById("defense-target-note"),
  defenseStep: document.getElementById("defense-step"),
  oddsPanel: document.getElementById("odds-panel"),
  oddsHeading: document.getElementById("odds-heading"),
  oddsList: document.getElementById("odds-list"),
  previewName: document.getElementById("spell-card-heading"),
  previewParts: document.getElementById("preview-parts"),
  spellName: document.getElementById("spell-name"),
  compareBoard: document.getElementById("compare-board"),
  compareHelp: document.getElementById("compare-help"),
  bookName: document.getElementById("book-name"),
  spellList: document.getElementById("spell-list"),
  spellEmpty: document.getElementById("spell-empty"),
  savedWrap: document.getElementById("saved-characters"),
  savedSelect: document.getElementById("character-select")
};

function icon(kind, id, size = 17, className = "ew-icon") {
  return createIconElement(document, kind, id, { size, className });
}

function hydrateStaticStatIcons() {
  for (const host of document.querySelectorAll("[data-stat-icon]")) {
    const key = host.getAttribute("data-stat-icon");
    if (key) host.replaceChildren(icon("ui", key, 14));
  }
  const heroismDt = els.previewHeroismCell?.querySelector("dt");
  if (heroismDt) {
    const label = heroismDt.textContent || "Heroism";
    const span = document.createElement("span");
    span.className = "stat-icon";
    span.setAttribute("aria-hidden", "true");
    span.append(icon("ui", "heroism", 14));
    heroismDt.replaceChildren(span, label);
  }
}

function setStatus(message, isError = false) {
  // Any new status replaces a pending delete, except the delete message itself.
  if (!message.startsWith("Deleted ")) lastDeleted = null;
  const messageText = document.createElement("span");
  messageText.className = "status-text";
  messageText.textContent = message;
  els.status.replaceChildren(messageText);
  const quiet = els.status.className.split(/\s+/).includes("status-quiet") ? " status-quiet" : "";
  els.status.className = (isError ? "status is-error" : message ? "status is-success" : "status") + quiet;
  renderStatusAction();
  mirrorBookStatus();
}

/** Shows spellbook messages (saved, deleted, compare limit) next to the spell list. */
function mirrorBookStatus() {
  if (!els.bookStatus) return;
  const tone = els.status.className.split(/\s+/).filter((name) => name === "is-error" || name === "is-success");
  els.bookStatus.className = ["status", "book-status", ...tone].join(" ");
  const undo = els.status.querySelector(".status-undo");
  els.bookStatus.textContent = els.status.querySelector(".status-text")?.textContent ?? "";
  if (undo) {
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = undo.className;
    copy.textContent = undo.textContent;
    copy.addEventListener("click", undoDelete);
    els.bookStatus.append(copy);
  }
  els.bookStatus.hidden = !els.status.textContent.trim();
}

function readIndex() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_INDEX) || "[]");
  } catch {
    return [];
  }
}

function writeIndex(entries) {
  localStorage.setItem(STORAGE_INDEX, JSON.stringify(entries));
}

function persist() {
  if (!state.character) return;
  const key = characterKey(state.character);
  localStorage.setItem(storageKey(key), JSON.stringify({
    character: state.character,
    selection: state.selection,
    compareIds: state.compareIds,
    spellbook: state.spellbook,
    targetDc: state.targetDc,
    targetPreset: state.targetPreset
  }));
  const index = readIndex().filter((entry) => entry.key !== key);
  index.unshift({ key, name: state.character.name, source: state.character.source });
  writeIndex(index);
  renderSaved();
}

function restore(key) {
  const raw = localStorage.getItem(storageKey(key));
  if (!raw) return false;
  const payload = JSON.parse(raw);
  applyCharacter(payload.character, payload);
  return true;
}

function applyCharacter(character, saved = {}) {
  state.character = character;
  state.known = knownComponents(character);
  state.selection = saved.selection ?? { rune: "", gesture: "", inflection: "" };
  state.compareIds = Array.isArray(saved.compareIds) ? saved.compareIds : [];
  state.spellbook = saved.spellbook ?? emptySpellbook();
  state.targetDc = saved.targetDc ?? "";
  // Older saves stored only a typed DC; treat that as a custom value.
  state.targetPreset = saved.targetPreset ?? (state.targetDc !== "" ? "custom" : "");
  // Saves made before v0.3.2 could keep a typed DC beside a preset or None.
  if (state.targetPreset !== "custom") state.targetDc = "";
  // A newly loaded or switched character starts from its own default name:
  // drop any name typed for the previous character and clear the input itself.
  state.spellName = "";
  state.autoName = "";
  state.nameEdited = false;
  els.spellName.value = "";
  state.changing = false;
  state.renamingId = "";
  persist();
  render();
}

async function loadFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const character = parseCharacter(text);
    applyCharacter(character);
    setStatus(`Loaded ${character.name}`);
  } catch (error) {
    setStatus(loadErrorMessage(error), true);
  }
}

/** Turn parser errors into a plain message; JSON syntax errors read like developer output. */
function loadErrorMessage(error) {
  if (error instanceof SyntaxError) {
    return "That file isn't valid JSON. Choose a Foundry actor export or an Ember Character Builder file.";
  }
  return error?.message ?? String(error);
}

function activeLevel() {
  return characterLevel(state.character);
}

/** The DC currently chosen: a level-scaled preset, a custom number, or none. */
function activeTargetDc() {
  const preset = state.targetPreset;
  if (preset === "low" || preset === "moderate" || preset === "high") {
    return defensePresets(activeLevel()).find((entry) => entry.id === preset)?.dc ?? null;
  }
  if (preset === "custom" && state.targetDc !== "") {
    const value = Number(state.targetDc);
    return Number.isFinite(value) ? value : null;
  }
  return null;
}

function activeTargetLabel() {
  const preset = defensePresets(activeLevel()).find((entry) => entry.id === state.targetPreset);
  return preset ? preset.label : "Custom";
}

function currentPreview() {
  const dc = activeTargetDc();
  return previewSpell(state.character, state.selection, { target: dc == null ? null : { dc } });
}

function previewFor(selection) {
  const dc = activeTargetDc();
  return previewSpell(state.character, selection, { target: dc == null ? null : { dc } });
}

function defenseFor(preview, selection) {
  return targetedDefense(preview, selection);
}

function renderDefensePresets() {
  const host = els.defensePresets;
  if (!host) return;
  const level = activeLevel();
  host.replaceChildren();
  const options = [...defensePresets(level), { id: "custom", label: "Custom", dc: null }, { id: "", label: "None", dc: null }];
  for (const option of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset";
    button.setAttribute("role", "radio");
    const active = state.targetPreset === option.id;
    button.setAttribute("aria-checked", active ? "true" : "false");
    button.setAttribute("data-preset", option.id || "none");
    const name = document.createElement("span");
    name.className = "preset-name";
    name.textContent = option.label;
    button.append(name);
    if (option.dc != null) {
      const dc = document.createElement("span");
      dc.className = "preset-dc";
      dc.textContent = String(option.dc);
      button.append(dc);
    }
    button.addEventListener("click", () => {
      // Radio behavior: clicking the active Low / Moderate / High / Custom / None
      // keeps it selected. None is the explicit way to clear the target.
      if (option.id === "custom") {
        state.targetPreset = "custom";
        queueMicrotask(() => els.targetDc.focus());
      } else {
        // A preset or None replaces any typed Custom DC, so clear the input.
        state.targetPreset = option.id;
        state.targetDc = "";
      }
      els.targetDc.value = state.targetDc;
      els.targetDc.setAttribute("aria-invalid", "false");
      persist();
      render();
    });
    host.append(button);
  }
  if (els.defenseNote) {
    els.defenseNote.textContent = `Generic foe defenses scaled to this character (level ${level})`;
  }
}

function formatPct(value) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

function renderOdds(preview, defense) {
  const panel = els.oddsPanel;
  if (!panel) return;
  const dc = preview.ready && defense.usesDefense ? activeTargetDc() : null;
  const odds = dc == null ? null : outcomeOdds({ bonus: preview.attackBonus ?? 0, dc, defense: defense.id });
  if (!odds) {
    panel.hidden = true;
    els.oddsList.replaceChildren();
    els.oddsHeading.textContent = "";
    return;
  }
  panel.hidden = false;
  const bonus = Number(preview.attackBonus) || 0;
  if (defense.kind === "restoration") {
    els.oddsHeading.textContent = `${defense.detail} ${dc} · 3d8 + ${bonus} to restore`;
  } else if (defense.kind === "cleanse") {
    els.oddsHeading.textContent = `Removal DC ${dc} · 3d8 + ${bonus} to cleanse`;
  } else {
    els.oddsHeading.textContent = `${activeTargetLabel()} defense ${dc} ${defense.label} · 3d8 + ${bonus}`;
  }
  const rows = defense.kind === "restoration"
    ? [["Critical", odds.criticalHit], ["Restores", odds.hit], ["Falls short", odds.miss], ["Critical miss", odds.criticalMiss]]
    : odds.physical
      ? [["Critical hit", odds.criticalHit], ["Hit", odds.hit], ["Graze", odds.graze], ["Critical miss", odds.criticalMiss]]
      : [["Critical hit", odds.criticalHit], ["Hit", odds.hit], ["Miss", odds.miss], ["Critical miss", odds.criticalMiss]];
  els.oddsList.replaceChildren();
  for (const [label, value] of rows) {
    const cell = document.createElement("div");
    cell.className = "odds-cell";
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = formatPct(value);
    cell.append(dt, dd);
    els.oddsList.append(cell);
  }
}


function choiceButton(label, id, kind, active) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice";
  button.setAttribute("role", "radio");
  button.setAttribute("aria-checked", active ? "true" : "false");
  button.tabIndex = active ? 0 : -1;
  button.dataset.kind = kind;
  button.dataset.id = id;
  if (kind === "rune" && id) button.setAttribute("data-rune", id);

  const glyph = document.createElement("span");
  glyph.className = "choice-icon";
  glyph.append(icon(kind, id, 16));

  const text = document.createElement("span");
  text.className = "choice-label";
  text.textContent = label;

  button.append(glyph, text);
  button.addEventListener("click", () => selectChoice(kind, id));
  button.addEventListener("keydown", (event) => moveChoice(event, kind));
  return button;
}

function syncSpellName() {
  const preview = currentPreview();
  if (!preview.ready) return;
  if (!state.nameEdited) {
    state.spellName = preview.name;
  }
  state.autoName = preview.name;
}

function selectChoice(kind, id) {
  state.selection[kind] = id;
  syncSpellName();
  persist();
  render();
  const selected = document.querySelector(`.choice[data-kind="${kind}"][aria-checked="true"]`);
  selected?.focus();
}

function moveChoice(event, kind) {
  const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const buttons = [...document.querySelectorAll(`.choice[data-kind="${kind}"]`)];
  if (!buttons.length) return;
  event.preventDefault();
  const index = buttons.findIndex((button) => button.getAttribute("aria-checked") === "true");
  let next = index < 0 ? 0 : index;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (next + 1) % buttons.length;
  if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (next - 1 + buttons.length) % buttons.length;
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = buttons.length - 1;
  selectChoice(kind, buttons[next].dataset.id);
}

function renderChoices(host, entries, kind, emptyEl, descEl) {
  host.replaceChildren();
  emptyEl.hidden = entries.length > 0;
  // Offer "None" only when the character knows at least one inflection;
  // otherwise the empty-state message stands alone.
  const options = kind === "inflection" && entries.length > 0 ? [{ id: "", name: "None" }, ...entries] : entries;
  const hasActive = options.some((entry) => state.selection[kind] === entry.id);
  options.forEach((entry, index) => {
    const active = hasActive ? state.selection[kind] === entry.id : index === 0 && kind === "inflection";
    host.append(choiceButton(entry.name || entry.id, entry.id, kind, active));
  });
  if (descEl) {
    const activeId = state.selection[kind];
    let desc = activeId ? componentDescription(kind, activeId) : "";
    if (kind === "gesture" && activeId) desc = gestureDescription(activeId, currentPreview(), state.selection) || desc;
    descEl.hidden = !desc;
    descEl.textContent = desc;
  }
}

function damageHeading(preview) {
  if (preview?.damage?.restoration) return preview.damage.resource === "morale" ? "Rallying" : "Healing";
  return "Damage";
}

function damageIconKey(preview) {
  if (preview?.damage?.restoration) return preview.damage.resource === "morale" ? "rallying" : "healing";
  return "damage";
}

function rangeLabel(preview) {
  if (!preview?.ready) return "—";
  return preview.range ? `${preview.range} ft` : "Self";
}

function renderPartLine(host, selection, known) {
  host.replaceChildren();
  const parts = [];
  if (selection.rune) {
    parts.push({ kind: "rune", id: selection.rune, text: componentLabel("rune", selection.rune, known) });
  }
  if (selection.gesture) {
    parts.push({ kind: "gesture", id: selection.gesture, text: componentLabel("gesture", selection.gesture, known) });
  }
  if (selection.inflection) {
    parts.push({ kind: "inflection", id: selection.inflection, text: componentLabel("inflection", selection.inflection, known) });
  } else {
    parts.push({ kind: "inflection", id: "", text: "no inflection", muted: true });
  }
  parts.forEach((part, index) => {
    if (index > 0) {
      const sep = document.createElement("span");
      sep.className = "part-sep";
      sep.textContent = " · ";
      host.append(sep);
    }
    const token = document.createElement("span");
    token.className = part.muted ? "part-token is-muted" : "part-token";
    if (part.kind === "rune") token.setAttribute("data-rune", part.id);
    if (!part.muted) token.append(icon(part.kind, part.id, 13));
    const label = document.createElement("span");
    label.textContent = part.text;
    token.append(label);
    host.append(token);
  });
}

function renderPreview() {
  updateSaveHint(currentPreview().ready);
  const preview = currentPreview();
  const activeRune = state.selection.rune || "";
  if (els.spellCard) {
    els.spellCard.setAttribute("data-rune", activeRune);
  }
  if (els.previewEmblem) {
    els.previewEmblem.replaceChildren(
      activeRune ? icon("rune", activeRune, 26) : icon("ui", "brand", 26)
    );
  }
  if (!preview.ready) {
    els.previewAction.textContent = "—";
    els.previewFocus.textContent = "—";
    els.previewRange.textContent = "—";
    els.previewDamage.textContent = "—";
    els.previewDamageLabel.textContent = "Damage";
    if (els.previewDamageIcon) els.previewDamageIcon.replaceChildren(icon("ui", "damage", 14));
    els.previewHeroismCell.hidden = true;
    els.previewHeroism.textContent = "—";
    els.previewDc.textContent = "—";
    if (els.previewDefense) els.previewDefense.textContent = "—";
    if (els.previewDcCell) els.previewDcCell.hidden = false;
    renderOdds({ ready: false }, { usesDefense: false });
    els.previewName.textContent = "Choose a rune and a gesture";
    els.previewParts.textContent = "The spell entry fills in as you choose from this character";
    if (els.previewSummary) {
      els.previewSummary.hidden = true;
      els.previewSummary.textContent = "";
    }
    if (!state.nameEdited) els.spellName.value = "";
    return;
  }
  els.previewAction.textContent = String(preview.cost.action);
  els.previewFocus.textContent = String(preview.cost.focus);
  els.previewRange.textContent = rangeLabel(preview);
  els.previewDamage.textContent = effectLabel(preview);
  els.previewDamageLabel.textContent = effectHeading(preview);
  if (els.previewDamageIcon) els.previewDamageIcon.replaceChildren(icon("ui", damageIconKey(preview), 14));
  const heroism = Number(preview.cost.heroism) || 0;
  els.previewHeroismCell.hidden = heroism <= 0;
  els.previewHeroism.textContent = heroism > 0 ? String(heroism) : "—";
  const defense = defenseFor(preview, state.selection);
  if (els.previewDefense) {
    els.previewDefense.textContent = defense.kind === "restoration" && defense.label === "Ally"
      ? `Ally · ${defense.detail}`
      : defense.kind === "restoration" ? `Self · ${defense.detail}` : defense.label;
  }
  if (els.previewDcCell) els.previewDcCell.hidden = !defense.usesDefense;
  if (els.previewDcLabel) els.previewDcLabel.textContent = defense.kind === "restoration" ? "Threshold" : "Target DC";
  els.previewDc.textContent = defense.usesDefense && preview.dc != null ? String(preview.dc) : "—";
  renderOdds(preview, defense);
  syncSpellName();
  els.previewName.textContent = state.spellName || preview.name;
  els.previewParts.textContent = spellPartsLabel(state.selection, state.known);
  renderPartLine(els.previewParts, state.selection, state.known);
  if (els.previewSummary) {
    const summary = describeSpell(preview, state.selection, state.known);
    els.previewSummary.hidden = !summary;
    els.previewSummary.textContent = summary;
  }
  if (document.activeElement !== els.spellName) {
    els.spellName.value = state.spellName || preview.name;
  }
}

function selectedCompareSpells() {
  return state.compareIds
    .map((id) => state.spellbook.spells.find((spell) => spell.id === id))
    .filter(Boolean)
    .slice(0, 3);
}

function makeCompareRow(iconKey, text, extraClass = "") {
  const row = document.createElement("p");
  row.className = extraClass ? `compare-stat ${extraClass}` : "compare-stat";
  row.append(icon("ui", iconKey, 14));
  const span = document.createElement("span");
  span.textContent = text;
  row.append(span);
  return row;
}

function renderCompare() {
  const spells = selectedCompareSpells();
  els.compareBoard.replaceChildren();
  els.compareBoard.hidden = spells.length < 2;
  els.compareHelp.hidden = state.spellbook.spells.length === 0;
  if (spells.length < 2) {
    els.compareHelp.textContent = state.spellbook.spells.length
      ? "Select two or three saved spells to compare them side by side"
      : "";
    return;
  }
  els.compareHelp.textContent = "Comparing the selected spells";
  for (const spell of spells) {
    const preview = previewFor(spell);
    const card = document.createElement("article");
    card.className = "compare-card";
    if (spell.rune) card.setAttribute("data-rune", spell.rune);

    const head = document.createElement("div");
    head.className = "compare-head";
    const emblem = document.createElement("span");
    emblem.className = "compare-seal";
    emblem.append(icon("rune", spell.rune, 18));
    const title = document.createElement("h3");
    title.textContent = spell.name;
    head.append(emblem, title);

    const stats = document.createElement("div");
    stats.className = "compare-stats";
    const costText = preview.ready ? costSummary(preview.cost, { style: "title" }) : "Action — · Focus —";
    stats.append(makeCompareRow("action", costText, Number(preview.cost?.heroism) > 0 ? "has-heroism" : ""));
    stats.append(makeCompareRow("range", `Range ${rangeLabel(preview)}`));
    const plain = !["resistance", "aura", "cleanse", "curse", "aspect", "sense", "summon", "weapon"].includes(preview.effect);
    const dmgText = `${plain && !preview.damage?.restoration ? "Damage " : ""}${effectLabel(preview)}`;
    stats.append(makeCompareRow(damageIconKey(preview), dmgText));
    const defense = defenseFor(preview, spell);
    const dcText = defense.usesDefense && preview.dc != null ? ` · DC ${preview.dc}` : "";
    stats.append(makeCompareRow("dc", `${defense.kind === "restoration" ? `${defense.label} · ${defense.detail}` : defense.label}${dcText}`));

    const desc = describeSpell(preview, spell, state.known);
    if (desc) {
      const note = document.createElement("p");
      note.className = "compare-desc";
      note.textContent = desc;
      card.append(head, stats, note);
    } else {
      card.append(head, stats);
    }
    els.compareBoard.append(card);
  }
}

function toggleCompare(id, checked) {
  if (checked) {
    if (state.compareIds.includes(id)) return;
    if (state.compareIds.length >= 3) {
      setStatus("Compare holds three spells. Clear one to add another", true);
      renderSpellbook();
      return;
    }
    state.compareIds.push(id);
  } else {
    state.compareIds = state.compareIds.filter((entry) => entry !== id);
  }
  persist();
  render();
}

function makeMetaItem(iconKey, text, extraClass = "") {
  const item = document.createElement("span");
  item.className = extraClass ? `meta-item ${extraClass}` : "meta-item";
  item.append(icon("ui", iconKey, 13));
  const label = document.createElement("span");
  label.textContent = text;
  item.append(label);
  return item;
}

function renderSpellMeta(metaEl, preview, fallback, spell = {}) {
  metaEl.replaceChildren();
  if (!preview.ready) {
    metaEl.textContent = fallback;
    return;
  }
  const items = [
    makeMetaItem("action", `${preview.cost.action} action`),
    makeMetaItem("focus", `${preview.cost.focus} focus`)
  ];
  if (Number(preview.cost.heroism) > 0) {
    items.push(makeMetaItem("heroism", `${preview.cost.heroism} heroism`, "is-heroism"));
  }
  items.push(makeMetaItem("range", rangeLabel(preview)));
  items.push(makeMetaItem(damageIconKey(preview), effectLabel(preview), preview.damage?.restoration && !preview.damage?.cleanse ? "is-restoration" : ""));
  const defense = defenseFor(preview, spell);
  items.push(makeMetaItem("dc", defense.kind === "restoration" ? `${defense.label} · ${defense.detail}` : defense.label, "is-defense"));
  items.forEach((entry, index) => {
    if (index > 0) {
      const sep = document.createElement("span");
      sep.className = "meta-sep";
      sep.textContent = " · ";
      metaEl.append(sep);
    }
    metaEl.append(entry);
  });
}

/** The most recently deleted spell, kept so it can be restored. */
let lastDeleted = null;

function undoDelete() {
  if (!lastDeleted || !state.character || lastDeleted.key !== characterKey(state.character)) return;
  const { spell, index } = lastDeleted;
  lastDeleted = null;
  if (!state.spellbook.spells.some((entry) => entry.id === spell.id)) {
    state.spellbook.spells.splice(Math.min(Math.max(index, 0), state.spellbook.spells.length), 0, spell);
  }
  persist();
  render();
  setStatus("Restored " + spell.name);
  const at = Math.min(Math.max(index, 0), els.spellList.children.length - 1);
  els.spellList.children[at]?.querySelector(".tool-danger")?.focus();
}

function focusSpellbookAfterDelete(index) {
  const rows = [...els.spellList.children];
  const next = rows[Math.min(index, rows.length - 1)];
  // Keep focus in the list so the page does not jump to the status line at the top.
  (next?.querySelector(".tool-danger") ?? els.bookStatus?.querySelector(".status-undo") ?? els.exportBook)?.focus();
}

/** Adds an Undo button to the status line while a delete can be restored. */
function renderStatusAction() {
  if (!lastDeleted) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "text-link status-undo";
  button.id = "undo-delete";
  button.textContent = "Undo";
  button.addEventListener("click", undoDelete);
  els.status.append(button);
}

function renderSpellbook() {
  els.bookName.value = state.spellbook.name;
  els.spellList.replaceChildren();
  els.spellEmpty.hidden = state.spellbook.spells.length > 0;
  for (const spell of state.spellbook.spells) {
    const item = document.createElement("li");
    item.className = "spell-entry";
    if (spell.rune) item.setAttribute("data-rune", spell.rune);
    const preview = previewFor(spell);

    const pick = document.createElement("input");
    pick.type = "checkbox";
    pick.setAttribute("type", "checkbox");
    pick.checked = state.compareIds.includes(spell.id);
    pick.setAttribute("aria-label", `Compare ${spell.name}`);
    pick.addEventListener("change", () => toggleCompare(spell.id, pick.checked));

    const badge = document.createElement("div");
    badge.className = "spell-rune-seal";
    badge.append(icon("rune", spell.rune, 18));

    const body = document.createElement("div");
    body.className = "spell-entry-body";
    if (state.renamingId === spell.id) {
      const input = document.createElement("input");
      input.type = "text";
      input.value = spell.name;
      input.maxLength = 80;
      input.setAttribute("aria-label", "Rename spell");
      const commitRename = () => {
        if (state.renamingId !== spell.id) return;
        spell.name = input.value.trim() || spell.name;
        state.renamingId = "";
        persist();
        render();
      };
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") commitRename();
        if (event.key === "Escape") {
          state.renamingId = "";
          render();
        }
      });
      // Clicking or tabbing away keeps the typed name instead of leaving the field open.
      input.addEventListener("blur", commitRename);
      body.append(input);
      queueMicrotask(() => input.focus());
    } else {
      const title = document.createElement("h3");
      title.textContent = spell.name;
      const meta = document.createElement("p");
      meta.className = "spell-meta";
      renderSpellMeta(meta, preview, spell.id, spell);
      body.append(title, meta);
      const desc = describeSpell(preview, spell, state.known);
      if (desc) {
        const summary = document.createElement("p");
        summary.className = "spell-desc";
        summary.textContent = desc;
        body.append(summary);
      }
    }

    const tools = document.createElement("div");
    tools.className = "spell-tools";
    const rename = document.createElement("button");
    rename.type = "button";
    rename.className = "tool-btn";
    rename.append(icon("ui", "rename", 14));
    const renameLabel = document.createElement("span");
    renameLabel.textContent = "Rename";
    rename.append(renameLabel);
    rename.addEventListener("click", () => {
      state.renamingId = spell.id;
      render();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "tool-btn tool-danger";
    remove.append(icon("ui", "delete", 14));
    const removeLabel = document.createElement("span");
    removeLabel.textContent = "Delete";
    remove.append(removeLabel);
    remove.addEventListener("click", () => {
      const index = state.spellbook.spells.findIndex((entry) => entry.id === spell.id);
      state.spellbook.spells = state.spellbook.spells.filter((entry) => entry.id !== spell.id);
      state.compareIds = state.compareIds.filter((id) => id !== spell.id);
      lastDeleted = { key: characterKey(state.character), spell, index };
      persist();
      render();
      setStatus("Deleted " + spell.name);
      focusSpellbookAfterDelete(index);
    });
    tools.append(rename, remove);
    item.append(pick, badge, body, tools);
    els.spellList.append(item);
  }
}

function renderSaved() {
  const index = readIndex();
  els.savedWrap.hidden = index.length === 0;
  els.savedSelect.replaceChildren();
  for (const entry of index) {
    const option = document.createElement("option");
    option.value = entry.key;
    option.textContent = entry.name;
    els.savedSelect.append(option);
  }
  if (state.character) els.savedSelect.value = characterKey(state.character);
}

function renderCharacterStats(known) {
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  els.characterStats.replaceChildren();
  const entries = [
    { iconKey: "rune", text: count(known.runes.length, "rune", "runes") },
    { iconKey: "gesture", text: count(known.gestures.length, "gesture", "gestures") },
    { iconKey: "inflection", text: count(known.inflections.length, "inflection", "inflections") }
  ];
  entries.forEach((entry, index) => {
    if (index > 0) {
      const sep = document.createElement("span");
      sep.className = "ledger-sep";
      sep.textContent = " · ";
      els.characterStats.append(sep);
    }
    const item = document.createElement("span");
    item.className = "ledger-token";
    item.append(icon("ui", entry.iconKey, 13));
    const label = document.createElement("span");
    label.textContent = entry.text;
    item.append(label);
    els.characterStats.append(item);
  });
}

function render() {
  const loaded = Boolean(state.character);
  const showLoad = !loaded || state.changing;
  els.loadPanel.hidden = !showLoad;
  els.empty.hidden = loaded && !state.changing;
  els.characterBar.hidden = !loaded || state.changing;
  els.planner.hidden = !loaded || state.changing;
  // While the planner is open, spellbook messages show next to the spell list instead.
  const quiet = Boolean(loaded && !state.changing);
  const classes = els.status.className.split(/\s+/).filter((name) => name && name !== "status-quiet");
  if (quiet) classes.push("status-quiet");
  els.status.className = classes.join(" ");
  renderSaved();
  if (!loaded) return;

  const known = state.known;
  els.characterName.textContent = state.character.name;
  renderCharacterStats(known);
  if (known.runesmith.length) {
    els.runesmith.hidden = false;
    els.runesmith.textContent = `Runesmith items: ${known.runesmith.map((entry) => entry.name).join(", ")}`;
  } else {
    els.runesmith.hidden = true;
    els.runesmith.textContent = "";
  }
  if (state.changing) return;

  renderChoices(els.runes, known.runes, "rune", els.runeEmpty, els.runeDesc);
  renderChoices(els.gestures, known.gestures, "gesture", els.gestureEmpty, els.gestureDesc);
  renderChoices(els.inflections, known.inflections, "inflection", els.inflectionEmpty, els.inflectionDesc);
  els.targetDc.value = state.targetDc;
  renderDefensePresets();
  renderPreview();
  renderSpellbook();
  renderCompare();
}

hydrateStaticStatIcons();

els.file.addEventListener("change", () => loadFile(els.file.files?.[0]));
els.loadSample?.addEventListener("click", () => {
  const character = parseCharacter(JSON.stringify(SAMPLE_CASTER));
  applyCharacter(character, {
    selection: { rune: "flame", gesture: "arrow", inflection: "emberGlyphspeak" }
  });
  setStatus(`Loaded sample caster ${character.name}`);
});
els.dropzone.addEventListener("click", (event) => {
  if (event.target.closest("label, input, button, select")) return;
  els.file.click();
});
for (const type of ["dragenter", "dragover"]) {
  els.dropzone.addEventListener(type, (event) => {
    event.preventDefault();
    els.dropzone.classList.add("is-over");
  });
}
els.dropzone.addEventListener("dragleave", () => els.dropzone.classList.remove("is-over"));
els.dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  els.dropzone.classList.remove("is-over");
  loadFile(event.dataTransfer?.files?.[0]);
});
/** A Custom DC is a whole number of 0 or more; anything else is ignored. */
function validCustomDc(value) {
  if (value === "") return true;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0;
}

els.targetDc.addEventListener("input", () => {
  const invalid = !validCustomDc(els.targetDc.value);
  els.targetDc.setAttribute("aria-invalid", invalid ? "true" : "false");
  if (invalid) return;
  state.targetDc = els.targetDc.value;
  state.targetPreset = els.targetDc.value === "" ? "" : "custom";
  persist();
  renderDefensePresets();
  renderPreview();
  renderSpellbook();
  renderCompare();
});
els.spellName.addEventListener("input", () => {
  state.spellName = els.spellName.value;
  state.nameEdited = els.spellName.value.trim() !== "" && els.spellName.value !== state.autoName;
  const preview = currentPreview();
  if (preview.ready) els.previewName.textContent = state.spellName || preview.name;
});
/** Once a save is blocked, keep the hint in sync until a rune and gesture are chosen. */
let saveBlocked = false;

/** Confirmation right under the Save button, where the click happened. */
function showSaveNote(text) {
  if (!els.saveHint) return;
  els.saveHint.hidden = false;
  els.saveHint.textContent = text;
}

function updateSaveHint(ready) {
  if (!els.saveHint) return;
  const show = saveBlocked && !ready;
  els.saveHint.hidden = !show;
  els.saveHint.textContent = show ? "Choose a rune and a gesture before saving" : "";
  if (ready) saveBlocked = false;
}

document.getElementById("save-spell").addEventListener("click", () => {
  const preview = currentPreview();
  if (!preview.ready) {
    saveBlocked = true;
    updateSaveHint(false);
    return;
  }
  const name = (state.spellName || els.spellName.value || preview.name).trim() || preview.name;
  const replaced = state.spellbook.spells.some((spell) => spell.id === preview.id);
  state.spellbook.spells = state.spellbook.spells.filter((spell) => spell.id !== preview.id);
  state.spellbook.spells.push({
    id: preview.id,
    rune: state.selection.rune,
    gesture: state.selection.gesture,
    inflection: state.selection.inflection || "",
    name
  });
  state.spellName = "";
  state.autoName = "";
  state.nameEdited = false;
  persist();
  render();
  const savedText = (replaced ? "Updated " : "Saved ") + name;
  setStatus(savedText);
  showSaveNote(savedText + " in the spellbook");
});
els.bookName.addEventListener("change", () => {
  state.spellbook.name = els.bookName.value.trim() || "Spellbook";
  persist();
});
document.getElementById("export-book").addEventListener("click", () => {
  if (!state.character) return;
  const file = exportSpellbookFile({
    actor: { id: state.character.id, name: state.character.name },
    spellbook: state.spellbook
  });
  const blob = new Blob([serializeSpellbookFile(file)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const slug = String(state.character.name || "spellbook").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "spellbook";
  link.href = url;
  link.download = `${slug}.emberwright.json`;
  link.click();
  URL.revokeObjectURL(url);
});
document.getElementById("change-character").addEventListener("click", () => {
  state.changing = true;
  render();
  els.file.focus();
});
els.savedSelect.addEventListener("change", () => restore(els.savedSelect.value));

const saved = readIndex();
if (saved[0]?.key) restore(saved[0].key);
else render();
