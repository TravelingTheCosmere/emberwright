import {
  characterKey,
  emptySpellbook,
  exportSpellbookFile,
  knownComponents,
  parseCharacter,
  previewSpell,
  serializeSpellbookFile
} from "../packages/engine/index.mjs";

const STORAGE_INDEX = "emberwright.characters";
const storageKey = (key) => `emberwright.character.${key}`;

const state = {
  character: null,
  known: null,
  selection: { rune: "", gesture: "", inflection: "" },
  compare: [],
  spellbook: emptySpellbook(),
  targetDc: ""
};

const els = {
  dropzone: document.getElementById("dropzone"),
  file: document.getElementById("character-file"),
  status: document.getElementById("load-status"),
  empty: document.getElementById("empty-state"),
  planner: document.getElementById("planner"),
  summary: document.getElementById("character-summary"),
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
  previewDc: document.getElementById("preview-dc"),
  previewName: document.getElementById("preview-name"),
  compareBoard: document.getElementById("compare-board"),
  compareEmpty: document.getElementById("compare-empty"),
  bookName: document.getElementById("book-name"),
  spellList: document.getElementById("spell-list"),
  spellEmpty: document.getElementById("spell-empty"),
  savedWrap: document.getElementById("saved-characters"),
  savedSelect: document.getElementById("character-select")
};

function setStatus(message, isError = false) {
  els.status.textContent = message;
  els.status.style.color = isError ? "var(--danger)" : "var(--muted)";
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
  const payload = {
    character: state.character,
    selection: state.selection,
    compare: state.compare,
    spellbook: state.spellbook,
    targetDc: state.targetDc
  };
  localStorage.setItem(storageKey(key), JSON.stringify(payload));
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
  state.compare = Array.isArray(saved.compare) ? saved.compare : [];
  state.spellbook = saved.spellbook ?? emptySpellbook();
  state.targetDc = saved.targetDc ?? "";
  persist();
  render();
}

async function loadFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const character = parseCharacter(text);
    applyCharacter(character);
    setStatus(`Loaded ${character.name} from ${character.source === "builder-hero" ? "Ember Character Builder" : "Foundry actor"} JSON.`);
  } catch (error) {
    setStatus(error?.message ?? String(error), true);
  }
}

function currentPreview() {
  const target = state.targetDc === "" ? null : { dc: Number(state.targetDc) };
  return previewSpell(state.character, state.selection, { target });
}

function renderChips(host, entries, kind, emptyEl) {
  host.replaceChildren();
  emptyEl.hidden = entries.length > 0;
  if (kind === "inflection") {
    host.append(chipButton("None", "", kind, !state.selection.inflection));
  }
  for (const entry of entries) {
    host.append(chipButton(entry.name || entry.id, entry.id, kind, state.selection[kind] === entry.id));
  }
}

function chipButton(label, id, kind, active) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.setAttribute("role", "radio");
  button.setAttribute("aria-checked", active ? "true" : "false");
  button.dataset.kind = kind;
  button.dataset.id = id;
  button.textContent = label;
  button.addEventListener("click", () => {
    state.selection[kind] = id;
    persist();
    render();
  });
  return button;
}

function renderPreview() {
  const preview = currentPreview();
  if (!preview.ready) {
    els.previewAction.textContent = "—";
    els.previewFocus.textContent = "—";
    els.previewRange.textContent = "—";
    els.previewDamage.textContent = "—";
    els.previewDc.textContent = "—";
    els.previewName.textContent = "Choose a rune and a gesture this character knows.";
    return;
  }
  els.previewAction.textContent = String(preview.cost.action);
  els.previewFocus.textContent = String(preview.cost.focus);
  els.previewRange.textContent = preview.range ? `${preview.range} ft` : "Self / special";
  els.previewDamage.textContent = `${preview.damage.total} ${preview.damage.type}`.trim();
  els.previewDc.textContent = preview.dc != null ? String(preview.dc) : (preview.defense || "—");
  els.previewName.textContent = preview.name;
}

function renderCompare() {
  els.compareBoard.replaceChildren();
  els.compareEmpty.hidden = state.compare.length > 0;
  for (const [index, selection] of state.compare.entries()) {
    const preview = previewSpell(state.character, selection, {
      target: state.targetDc === "" ? null : { dc: Number(state.targetDc) }
    });
    const card = document.createElement("article");
    card.className = "compare-card";
    const rangeLabel = preview.range ? `${preview.range} ft` : "—";
    card.innerHTML = `<h3>${preview.name || "Incomplete"}</h3>
      <p>Action ${preview.cost?.action ?? "—"} · Focus ${preview.cost?.focus ?? "—"}</p>
      <p>Range ${rangeLabel} · Damage ${preview.damage ? `${preview.damage.total} ${preview.damage.type}` : "—"}</p>
      <p>DC ${preview.dc ?? preview.defense ?? "—"}</p>`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      state.compare.splice(index, 1);
      persist();
      render();
    });
    card.append(remove);
    els.compareBoard.append(card);
  }
}

function renderSpellbook() {
  els.bookName.value = state.spellbook.name;
  els.spellList.replaceChildren();
  els.spellEmpty.hidden = state.spellbook.spells.length > 0;
  for (const spell of state.spellbook.spells) {
    const item = document.createElement("li");
    const preview = previewSpell(state.character, spell);
    item.innerHTML = `<div><strong>${spell.name}</strong><div class="muted">${preview.ready ? `${preview.cost.action} AP · ${preview.cost.focus} Focus` : spell.id}</div></div>`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      state.spellbook.spells = state.spellbook.spells.filter((entry) => entry.id !== spell.id);
      persist();
      render();
    });
    item.append(remove);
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
  els.empty.hidden = loaded;
  els.planner.hidden = !loaded;
  renderSaved();
  if (!loaded) return;
  const known = state.known;
  els.summary.textContent = `${state.character.name} · ${known.runes.length} runes · ${known.gestures.length} gestures · ${known.inflections.length} inflections`;
  if (known.runesmith.length) {
    els.runesmith.hidden = false;
    els.runesmith.textContent = `Runesmith items: ${known.runesmith.map((entry) => entry.name).join(", ")}`;
  } else {
    els.runesmith.hidden = true;
    els.runesmith.textContent = "";
  }
  renderChips(els.runes, known.runes, "rune", els.runeEmpty);
  renderChips(els.gestures, known.gestures, "gesture", els.gestureEmpty);
  renderChips(els.inflections, known.inflections, "inflection", els.inflectionEmpty);
  els.targetDc.value = state.targetDc;
  renderPreview();
  renderCompare();
  renderSpellbook();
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
document.getElementById("add-compare").addEventListener("click", () => {
  const preview = currentPreview();
  if (!preview.ready) {
    setStatus("Choose a rune and a gesture before comparing.", true);
    return;
  }
  state.compare.push({ ...state.selection });
  persist();
  render();
});
document.getElementById("save-spell").addEventListener("click", () => {
  const preview = currentPreview();
  if (!preview.ready) {
    setStatus("Choose a rune and a gesture before saving.", true);
    return;
  }
  state.spellbook.spells = state.spellbook.spells.filter((spell) => spell.id !== preview.id);
  state.spellbook.spells.push({
    id: preview.id,
    rune: state.selection.rune,
    gesture: state.selection.gesture,
    inflection: state.selection.inflection || "",
    name: preview.name
  });
  persist();
  render();
  setStatus(`Saved ${preview.name} to ${state.spellbook.name}.`);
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
els.savedSelect.addEventListener("change", () => restore(els.savedSelect.value));

const saved = readIndex();
if (saved[0]?.key) restore(saved[0].key);
else render();
