import {
  characterKey,
  emptySpellbook,
  exportSpellbookFile,
  costSummary,
  damageLabel,
  knownComponents,
  parseCharacter,
  previewSpell,
  serializeSpellbookFile,
  spellPartsLabel
} from "../packages/engine/index.mjs";

const STORAGE_INDEX = "emberwright.characters";
const storageKey = (key) => `emberwright.character.${key}`;

const state = {
  character: null,
  known: null,
  selection: { rune: "", gesture: "", inflection: "" },
  compareIds: [],
  spellbook: emptySpellbook(),
  targetDc: "",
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
  status: document.getElementById("load-status"),
  empty: document.getElementById("empty-state"),
  planner: document.getElementById("planner"),
  characterBar: document.getElementById("character-bar"),
  characterName: document.getElementById("character-name"),
  characterStats: document.getElementById("character-stats"),
  runesmith: document.getElementById("runesmith-note"),
  runes: document.getElementById("rune-list"),
  gestures: document.getElementById("gesture-list"),
  inflections: document.getElementById("inflection-list"),
  runeEmpty: document.getElementById("rune-empty"),
  gestureEmpty: document.getElementById("gesture-empty"),
  inflectionEmpty: document.getElementById("inflection-empty"),
  targetDc: document.getElementById("target-dc"),
  previewAction: document.getElementById("preview-action"),
  previewFocus: document.getElementById("preview-focus"),
  previewRange: document.getElementById("preview-range"),
  previewDamage: document.getElementById("preview-damage"),
  previewDamageLabel: document.getElementById("preview-damage-label"),
  previewHeroismCell: document.getElementById("preview-heroism-cell"),
  previewHeroism: document.getElementById("preview-heroism"),
  previewDc: document.getElementById("preview-dc"),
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

function setStatus(message, isError = false) {
  els.status.textContent = message;
  els.status.style.color = isError ? "var(--danger)" : "var(--ink-3)";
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
    targetDc: state.targetDc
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
    setStatus(error?.message ?? String(error), true);
  }
}

function currentPreview() {
  const target = state.targetDc === "" ? null : { dc: Number(state.targetDc) };
  return previewSpell(state.character, state.selection, { target });
}

function previewFor(selection) {
  return previewSpell(state.character, selection, {
    target: state.targetDc === "" ? null : { dc: Number(state.targetDc) }
  });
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
  button.textContent = label;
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

function renderChoices(host, entries, kind, emptyEl) {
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
}

function damageHeading(preview) {
  if (preview?.damage?.restoration) return preview.damage.resource === "morale" ? "Rallying" : "Healing";
  return "Damage";
}

function rangeLabel(preview) {
  if (!preview?.ready) return "—";
  return preview.range ? `${preview.range} ft` : "Self";
}

function renderPreview() {
  const preview = currentPreview();
  if (!preview.ready) {
    els.previewAction.textContent = "—";
    els.previewFocus.textContent = "—";
    els.previewRange.textContent = "—";
    els.previewDamage.textContent = "—";
    els.previewDamageLabel.textContent = "Damage";
    els.previewHeroismCell.hidden = true;
    els.previewHeroism.textContent = "—";
    els.previewDc.textContent = "—";
    els.previewName.textContent = "Choose a rune and a gesture";
    els.previewParts.textContent = "The card fills in as you choose from this character";
    if (!state.nameEdited) els.spellName.value = "";
    return;
  }
  els.previewAction.textContent = String(preview.cost.action);
  els.previewFocus.textContent = String(preview.cost.focus);
  els.previewRange.textContent = rangeLabel(preview);
  els.previewDamage.textContent = damageLabel(preview.damage);
  els.previewDamageLabel.textContent = damageHeading(preview);
  const heroism = Number(preview.cost.heroism) || 0;
  els.previewHeroismCell.hidden = heroism <= 0;
  els.previewHeroism.textContent = heroism > 0 ? String(heroism) : "—";
  els.previewDc.textContent = preview.dc != null ? String(preview.dc) : "—";
  syncSpellName();
  els.previewName.textContent = state.spellName || preview.name;
  els.previewParts.textContent = spellPartsLabel(state.selection, state.known);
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
    const title = document.createElement("h3");
    title.textContent = spell.name;
    const cost = document.createElement("p");
    cost.textContent = preview.ready ? costSummary(preview.cost, { style: "title" }) : "Action — · Focus —";
    const rest = document.createElement("p");
    rest.textContent = `Range ${rangeLabel(preview)} · ${preview.damage?.restoration ? "" : "Damage "}${damageLabel(preview.damage)}`;
    const dc = document.createElement("p");
    dc.textContent = `DC ${preview.dc ?? "—"}`;
    card.append(title, cost, rest, dc);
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

function renderSpellbook() {
  els.bookName.value = state.spellbook.name;
  els.spellList.replaceChildren();
  els.spellEmpty.hidden = state.spellbook.spells.length > 0;
  for (const spell of state.spellbook.spells) {
    const item = document.createElement("li");
    item.className = "spell-entry";
    const preview = previewFor(spell);

    const pick = document.createElement("input");
    pick.type = "checkbox";
    pick.setAttribute("type", "checkbox");
    pick.checked = state.compareIds.includes(spell.id);
    pick.setAttribute("aria-label", `Compare ${spell.name}`);
    pick.addEventListener("change", () => toggleCompare(spell.id, pick.checked));

    const body = document.createElement("div");
    if (state.renamingId === spell.id) {
      const input = document.createElement("input");
      input.type = "text";
      input.value = spell.name;
      input.maxLength = 80;
      input.setAttribute("aria-label", "Rename spell");
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          spell.name = input.value.trim() || spell.name;
          state.renamingId = "";
          persist();
          render();
        }
        if (event.key === "Escape") {
          state.renamingId = "";
          render();
        }
      });
      body.append(input);
      queueMicrotask(() => input.focus());
    } else {
      const title = document.createElement("h3");
      title.textContent = spell.name;
      const meta = document.createElement("p");
      meta.className = "spell-meta";
      meta.textContent = preview.ready
        ? `${costSummary(preview.cost)} · ${rangeLabel(preview)} · ${damageLabel(preview.damage)}`
        : spell.id;
      body.append(title, meta);
    }

    const tools = document.createElement("div");
    tools.className = "spell-tools";
    const rename = document.createElement("button");
    rename.type = "button";
    rename.textContent = "Rename";
    rename.addEventListener("click", () => {
      state.renamingId = spell.id;
      render();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      state.spellbook.spells = state.spellbook.spells.filter((entry) => entry.id !== spell.id);
      state.compareIds = state.compareIds.filter((id) => id !== spell.id);
      persist();
      render();
    });
    tools.append(rename, remove);
    item.append(pick, body, tools);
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

function render() {
  const loaded = Boolean(state.character);
  const showLoad = !loaded || state.changing;
  els.loadPanel.hidden = !showLoad;
  els.empty.hidden = loaded && !state.changing;
  els.characterBar.hidden = !loaded || state.changing;
  els.planner.hidden = !loaded || state.changing;
  renderSaved();
  if (!loaded) return;

  const known = state.known;
  els.characterName.textContent = state.character.name;
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  els.characterStats.textContent = `${count(known.runes.length, "rune", "runes")} · ${count(known.gestures.length, "gesture", "gestures")} · ${count(known.inflections.length, "inflection", "inflections")}`;
  if (known.runesmith.length) {
    els.runesmith.hidden = false;
    els.runesmith.textContent = `Runesmith items: ${known.runesmith.map((entry) => entry.name).join(", ")}`;
  } else {
    els.runesmith.hidden = true;
    els.runesmith.textContent = "";
  }
  if (state.changing) return;

  renderChoices(els.runes, known.runes, "rune", els.runeEmpty);
  renderChoices(els.gestures, known.gestures, "gesture", els.gestureEmpty);
  renderChoices(els.inflections, known.inflections, "inflection", els.inflectionEmpty);
  els.targetDc.value = state.targetDc;
  renderPreview();
  renderSpellbook();
  renderCompare();
}

els.file.addEventListener("change", () => loadFile(els.file.files?.[0]));
els.dropzone.addEventListener("click", (event) => {
  if (event.target.closest("label, input, button, select")) return;
  els.file.click();
});
els.dropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    els.file.click();
  }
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
els.targetDc.addEventListener("input", () => {
  state.targetDc = els.targetDc.value;
  persist();
  renderPreview();
  renderCompare();
});
els.spellName.addEventListener("input", () => {
  state.spellName = els.spellName.value;
  state.nameEdited = els.spellName.value.trim() !== "" && els.spellName.value !== state.autoName;
  const preview = currentPreview();
  if (preview.ready) els.previewName.textContent = state.spellName || preview.name;
});
document.getElementById("save-spell").addEventListener("click", () => {
  const preview = currentPreview();
  if (!preview.ready) {
    setStatus("Choose a rune and a gesture before saving", true);
    return;
  }
  const name = (state.spellName || els.spellName.value || preview.name).trim() || preview.name;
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
  setStatus(`Saved ${name}`);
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
  els.dropzone.focus();
});
els.savedSelect.addEventListener("change", () => restore(els.savedSelect.value));

const saved = readIndex();
if (saved[0]?.key) restore(saved[0].key);
else render();
