import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applySpellbookImport,
  applyToolkitMigration,
  canManageSpellbook,
  exportSpellbookFile,
  matchActor,
  parseSpellbookFile,
  planSpellbookImport,
  readActorSpellbook,
  serializeSpellbookFile
} from "../packages/engine/spellbook.mjs";

const book = exportSpellbookFile({
  actor: { id: "heroFoundry00001", name: "Fixture Caster" },
  spellbook: {
    name: "Field Book",
    spells: [{ rune: "flame", gesture: "touch", inflection: "reach", name: "reach flame touch" }]
  }
});

function mockActor(overrides = {}) {
  const flags = { ...(overrides.flags ?? {}) };
  return {
    id: "heroFoundry00001",
    name: "Fixture Caster",
    isOwner: true,
    flags,
    getFlag(scope, key) { return flags[scope]?.[key]; },
    async setFlag(scope, key, value) {
      flags[scope] = { ...(flags[scope] ?? {}), [key]: value };
    },
    ...overrides,
    flags
  };
}

test("spellbook files round-trip through export and parse", () => {
  const text = serializeSpellbookFile(book);
  const parsed = parseSpellbookFile(text);
  assert.equal(parsed.format, "emberwright");
  assert.equal(parsed.actor.id, "heroFoundry00001");
  assert.equal(parsed.spellbook.name, "Field Book");
  assert.equal(parsed.spellbook.spells[0].id, "spell.flame.touch.reach");
  assert.deepEqual(parseSpellbookFile(serializeSpellbookFile(parsed)), parsed);
});

test("actor matching prefers id, then unique name", () => {
  const actors = [
    { id: "heroFoundry00001", name: "Fixture Caster" },
    { id: "other", name: "Other Hero" }
  ];
  const byId = matchActor(book, actors);
  assert.equal(byId.status, "matched");
  assert.equal(byId.reason, "id");

  const byName = matchActor({ actor: { id: "", name: "Fixture Caster" } }, actors);
  assert.equal(byName.status, "matched");
  assert.equal(byName.reason, "name");

  const unmatched = matchActor({ actor: { id: "missing", name: "Nobody" } }, actors);
  assert.equal(unmatched.status, "unmatched");

  const ambiguous = matchActor(
    { actor: { name: "Twin" } },
    [{ id: "a", name: "Twin" }, { id: "b", name: "Twin" }]
  );
  assert.equal(ambiguous.status, "ambiguous");
});

test("import requires confirmation and owner or GM permission", async () => {
  const owner = { id: "player-1", isGM: false };
  const stranger = { id: "player-2", isGM: false };
  const gm = { id: "gm", isGM: true };
  const actor = mockActor({
    isOwner: false,
    ownership: { default: 0, "player-1": 3 },
    testUserPermission(user, level) {
      if (level !== "OWNER") return false;
      return user.id === "player-1";
    }
  });

  assert.equal(canManageSpellbook(actor, owner), true);
  assert.equal(canManageSpellbook(actor, stranger), false);
  assert.equal(canManageSpellbook(actor, gm), true);

  await assert.rejects(() => applySpellbookImport(actor, book, { confirmed: false, user: owner }));
  await assert.rejects(() => applySpellbookImport(actor, book, { confirmed: true, user: stranger }));

  const written = await applySpellbookImport(actor, book, { confirmed: true, user: owner });
  assert.equal(written.spells[0].id, "spell.flame.touch.reach");
  assert.equal(readActorSpellbook(actor).name, "Field Book");

  const plan = planSpellbookImport(book, [actor]);
  assert.equal(plan.requiresConfirm, true);
  assert.equal(plan.match.actor.id, actor.id);
});

test("toolkit v0.2.0 favorites migrate once into emberwright flags", async () => {
  const actor = mockActor({
    flags: {
      "ember-crucible-toolkit": {
        spellFavorites: [{ id: "spell.flame.touch.none", rune: "flame", gesture: "touch", inflection: "", name: "flame touch" }]
      }
    }
  });
  const user = { id: "gm", isGM: true };
  const first = await applyToolkitMigration(actor, user);
  assert.equal(first.spells[0].id, "spell.flame.touch.none");
  actor.flags["ember-crucible-toolkit"].spellFavorites.push({
    id: "spell.frost.ray.none",
    rune: "frost",
    gesture: "ray"
  });
  const second = await applyToolkitMigration(actor, user);
  assert.equal(second.spells.length, 1);
  assert.equal(actor.getFlag("emberwright", "migratedFromToolkit"), true);
});
