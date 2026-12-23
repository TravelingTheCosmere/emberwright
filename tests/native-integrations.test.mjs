import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_SPELL_ICON,
  RUNE_ICON_PATHS,
  buildCastReadout,
  buildSpellDragData,
  buildSpellSummary,
  formatCostText,
  formatOddsSummary,
  getSavedSpellsForActor,
  isCastDialogApp,
  resolveRuneIconPath
} from "../scripts/native-helpers.mjs";
import { parseSpellDrag } from "../scripts/macros.mjs";
import { isCastWindowEnabled, isSheetSpellbookEnabled, registerSettings } from "../scripts/settings.mjs";
import { SETTINGS } from "../scripts/const.mjs";

function makeHeroActor({
  id = "hero-1",
  level = 1,
  runes = ["flame", "frost", "life", "earth", "kinesis"],
  gestures = ["arrow", "touch", "ward"],
  inflections = ["negate"],
  spells = [],
  itemImgs = {}
} = {}) {
  const items = [
    ...runes.map((r) => ({
      name: `Rune: ${r}`,
      type: "talent",
      img: itemImgs[r] || "",
      system: { spellcraft: r }
    })),
    ...gestures.map((g) => ({
      name: `Gesture: ${g}`,
      type: "talent",
      img: "",
      system: { spellcraft: g }
    })),
    ...inflections.map((inf) => ({
      name: `Inflection: ${inf}`,
      type: "talent",
      img: "",
      system: { spellcraft: inf }
    }))
  ];

  return {
    id,
    name: "Test Hero",
    type: "hero",
    isOwner: true,
    system: {
      advancement: { level },
      abilities: {
        intellect: { value: 3 },
        wisdom: { value: 2 },
        presence: { value: 1 }
      },
      skills: {
        spellcraft: { rank: 0 }
      }
    },
    items,
    flags: {
      emberwright: {
        spellbook: {
          version: 1,
          name: "Test Book",
          spells
        }
      }
    }
  };
}

test("resolveRuneIconPath prefers live SYSTEM.SPELL, then actor grimoire/items, then runtime fallback", () => {
  const actor = makeHeroActor({ itemImgs: { flame: "icons/custom/actor-flame.webp" } });

  // 1. Live SYSTEM.SPELL wins over everything
  const fromConfig = resolveRuneIconPath("flame", {
    actor,
    systemSpell: { RUNES: { flame: { img: "icons/live/crucible-flame.webp" } } }
  });
  assert.equal(fromConfig, "icons/live/crucible-flame.webp");

  // 2. Actor grimoire rune img wins over item img & fallback
  const grimoireActor = {
    ...actor,
    grimoire: { runes: new Map([["flame", { img: "icons/grimoire/flame.webp" }]]) }
  };
  assert.equal(resolveRuneIconPath("flame", { actor: grimoireActor }), "icons/grimoire/flame.webp");

  // 3. Actor embedded item img wins over fallback
  assert.equal(resolveRuneIconPath("flame", { actor }), "icons/custom/actor-flame.webp");

  // 4. Known runtime fallback for all 12 Crucible runes
  assert.equal(Object.keys(RUNE_ICON_PATHS).length, 12);
  for (const [rune, path] of Object.entries(RUNE_ICON_PATHS)) {
    assert.match(path, /^icons\/magic\//, `${rune} fallback must be a Foundry core runtime path`);
    assert.equal(resolveRuneIconPath(rune), path);
  }

  // 5. Unknown or empty rune falls back to default spell icon
  assert.equal(resolveRuneIconPath("unknown-rune"), DEFAULT_SPELL_ICON);
  assert.equal(resolveRuneIconPath(""), DEFAULT_SPELL_ICON);
});

test("formatCostText formats singular/plural actions, focus, and optional heroism", () => {
  assert.equal(formatCostText({ action: 1, focus: 1, heroism: 0 }), "1 Action · 1 Focus");
  assert.equal(formatCostText({ action: 3, focus: 1, heroism: 0 }), "3 Actions · 1 Focus");
  assert.equal(formatCostText({ action: 4, focus: 2, heroism: 1 }), "4 Actions · 2 Focus · 1 Heroism");
});

test("buildCastReadout computes live Flame Arrow readout with Moderate Reflex odds", () => {
  const actor = makeHeroActor({ level: 1 });
  const readout = buildCastReadout(actor, { rune: "flame", gesture: "arrow", inflection: "" });

  assert.equal(readout.ready, true);
  assert.equal(readout.legal, true);
  assert.equal(readout.costText, "3 Actions · 1 Focus");
  assert.equal(readout.rangeText, "60 ft");
  assert.equal(readout.effectHeading, "Damage");
  assert.equal(readout.effectText, "8 Fire");
  assert.equal(readout.targetText, "vs. Reflex");
  assert.equal(readout.dc, 14);
  assert.equal(readout.oddsLabel, "Hit chance vs. Moderate Reflex 14");
  assert.match(readout.oddsText, /^Crit \d+% · Hit \d+% · Miss \d+%$/);
  assert.ok(readout.odds);
});

test("buildCastReadout handles Earth Ward (diceless resistance), Life Touch (restoration), Negate (cleanse), and Kinesis Arrow (physical graze)", () => {
  const actor = makeHeroActor({ level: 1 });

  const ward = buildCastReadout(actor, { rune: "earth", gesture: "ward", inflection: "" });
  assert.equal(ward.ready, true);
  assert.equal(ward.rangeText, "Self");
  assert.equal(ward.effectHeading, "Resistance");
  assert.equal(ward.effectText, "+6 Acid resistance");
  assert.equal(ward.targetText, "Self");
  assert.equal(ward.odds, null);
  assert.equal(ward.oddsLabel, "No attack roll required");
  assert.equal(ward.oddsText, "");

  const mend = buildCastReadout(actor, { rune: "life", gesture: "touch", inflection: "" });
  assert.equal(mend.ready, true);
  assert.equal(mend.effectHeading, "Healing");
  assert.equal(mend.effectText, "4 Healing");
  assert.equal(mend.targetText, "Ally");
  assert.match(mend.oddsLabel, /Restore chance vs\. Moderate Healing Threshold 14/);
  assert.match(mend.oddsText, /^Crit \d+% · Restore \d+% · Miss \d+%$/);

  const cleanse = buildCastReadout(actor, { rune: "flame", gesture: "touch", inflection: "negate" });
  assert.equal(cleanse.ready, true);
  assert.equal(cleanse.effectText, "Cleanse");
  assert.equal(cleanse.targetText, "vs. Removal DC");
  assert.match(cleanse.oddsLabel, /Cleanse chance vs\. Moderate Removal DC 14/);

  const physical = buildCastReadout(actor, { rune: "kinesis", gesture: "arrow", inflection: "" });
  assert.equal(physical.ready, true);
  assert.equal(physical.odds?.physical, true);
  assert.match(physical.oddsText, /Graze \d+%/);

  const incomplete = buildCastReadout(actor, { rune: "flame", gesture: "" });
  assert.equal(incomplete.ready, false);
});

test("buildSpellSummary and getSavedSpellsForActor build native tags and flag uncastable spells", () => {
  const actor = makeHeroActor({
    runes: ["flame", "earth"],
    gestures: ["arrow", "ward"],
    inflections: [],
    spells: [
      { id: "flame.arrow", name: "Flame Arrow", rune: "flame", gesture: "arrow", inflection: "" },
      { id: "earth.ward", name: "Stone Ward", rune: "earth", gesture: "ward", inflection: "" },
      { id: "storm.blast", name: "Thunderclap", rune: "storm", gesture: "blast", inflection: "" }
    ]
  });

  const saved = getSavedSpellsForActor(actor);
  assert.equal(saved.length, 3);

  const [flameArrow, stoneWard, thunderclap] = saved;
  assert.equal(flameArrow.castable, true);
  assert.equal(flameArrow.img, RUNE_ICON_PATHS.flame);
  assert.deepEqual(flameArrow.tags, ["3 Actions · 1 Focus", "Range 60 ft", "8 Fire", "vs. Reflex"]);

  // Stone Ward should not duplicate "Self" in its tags
  assert.equal(stoneWard.castable, true);
  assert.equal(stoneWard.img, RUNE_ICON_PATHS.earth);
  assert.deepEqual(stoneWard.tags, ["2 Actions · 1 Focus", "Self", "+6 Acid resistance"]);

  // Thunderclap uses unknown rune/gesture -> marked uncastable
  assert.equal(thunderclap.castable, false);
  assert.ok(thunderclap.problem.length > 0);
});

test("buildSpellDragData and parseSpellDrag produce Command Dock and hotbar compatible payloads", () => {
  const actor = makeHeroActor({ id: "actor-42" });
  const spell = { id: "flame.arrow", name: "Flame Arrow", rune: "flame", gesture: "arrow" };
  const payload = buildSpellDragData(actor, spell);

  assert.deepEqual(payload, {
    type: "emberwright.spell",
    actorId: "actor-42",
    spellId: "flame.arrow",
    name: "Flame Arrow",
    img: RUNE_ICON_PATHS.flame
  });

  const parsed = parseSpellDrag(payload);
  assert.deepEqual(parsed, {
    actorId: "actor-42",
    spellId: "flame.arrow",
    name: "Flame Arrow",
    img: RUNE_ICON_PATHS.flame
  });

  assert.equal(parseSpellDrag({ type: "other.type", actorId: "a", spellId: "b" }), null);
});

test("isCastDialogApp matches SpellCastDialog and excludes CounterspellDialog and non-composed spells", () => {
  class SpellCastDialog {
    constructor(isComposed = true) { this.action = { isComposed }; }
  }
  class CounterspellDialog extends SpellCastDialog {}
  class OtherDialog {}

  const opts = { SpellCastDialogClass: SpellCastDialog, CounterspellDialogClass: CounterspellDialog };

  assert.equal(isCastDialogApp(new SpellCastDialog(true), opts), true);
  assert.equal(isCastDialogApp(new SpellCastDialog(false), opts), false);
  assert.equal(isCastDialogApp(new CounterspellDialog(true), opts), false);
  assert.equal(isCastDialogApp(new OtherDialog(), opts), false);
  assert.equal(isCastDialogApp(null, opts), false);
});

test("registerSettings registers both client toggles enabled by default and getters honor changes", () => {
  const store = new Map();
  const prevGame = globalThis.game;
  globalThis.game = {
    settings: {
      register(mod, key, config) {
        store.set(`${mod}.${key}`, { config, value: config.default });
      },
      get(mod, key) {
        return store.get(`${mod}.${key}`)?.value;
      }
    }
  };

  try {
    registerSettings();
    assert.equal(store.get(`emberwright.${SETTINGS.CAST_WINDOW}`)?.config.scope, "client");
    assert.equal(store.get(`emberwright.${SETTINGS.CAST_WINDOW}`)?.config.default, true);
    assert.equal(store.get(`emberwright.${SETTINGS.SHEET_SPELLBOOK}`)?.config.scope, "client");
    assert.equal(store.get(`emberwright.${SETTINGS.SHEET_SPELLBOOK}`)?.config.default, true);

    assert.equal(isCastWindowEnabled(), true);
    assert.equal(isSheetSpellbookEnabled(), true);

    store.get(`emberwright.${SETTINGS.CAST_WINDOW}`).value = false;
    assert.equal(isCastWindowEnabled(), false);
    assert.equal(isSheetSpellbookEnabled(), true);
  } finally {
    globalThis.game = prevGame;
  }
});

test("formatOddsSummary handles null safely", () => {
  assert.equal(formatOddsSummary(null), "");
});

test("public API exposes getSavedSpells, getSpellSummary, getCastReadout, and dual-signature castSavedSpell", async () => {
  const prevHooks = globalThis.Hooks;
  const prevGame = globalThis.game;
  const prevCrucible = globalThis.crucible;
  const usedIds = [];

  globalThis.Hooks = { once() {}, on() {} };
  const actor = makeHeroActor({
    id: "hero-api",
    spells: [
      { id: "flame.arrow", name: "Flame Arrow", rune: "flame", gesture: "arrow", inflection: "" }
    ]
  });
  globalThis.game = {
    actors: new Map([[actor.id, actor]]),
    user: { isGM: true },
    i18n: { localize: (k) => k }
  };
  globalThis.crucible = {
    api: {
      models: {
        CrucibleSpellAction: {
          fromId(id, { actor: target }) {
            return {
              async use(opts) {
                usedIds.push({ id, actorId: target.id, dialog: opts.dialog });
              }
            };
          }
        }
      }
    }
  };

  try {
    const { createPublicApi } = await import("../scripts/main.mjs");
    const api = createPublicApi();

    for (const key of [
      "openSpellbook",
      "importSpellbookFile",
      "exportActorSpellbook",
      "castSavedSpell",
      "getSavedSpells",
      "getSpellSummary",
      "getCastReadout",
      "resolveRuneIconPath",
      "buildSpellDragData"
    ]) {
      assert.equal(typeof api[key], "function", `api.${key} should be a function`);
    }

    const saved = api.getSavedSpells(actor);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].id, "flame.arrow");
    assert.equal(saved[0].img, RUNE_ICON_PATHS.flame);

    const byId = api.getSpellSummary("hero-api", "flame.arrow");
    assert.equal(byId?.name, "Flame Arrow");
    assert.equal(byId?.effectText, "8 Fire");

    const ok1 = await api.castSavedSpell(actor, "flame.arrow");
    const ok2 = await api.castSavedSpell({ actorId: "hero-api", spellId: "flame.arrow" });
    assert.equal(ok1, true);
    assert.equal(ok2, true);
    assert.deepEqual(usedIds, [
      { id: "flame.arrow", actorId: "hero-api", dialog: true },
      { id: "flame.arrow", actorId: "hero-api", dialog: true }
    ]);
  } finally {
    globalThis.Hooks = prevHooks;
    globalThis.game = prevGame;
    globalThis.crucible = prevCrucible;
  }
});
