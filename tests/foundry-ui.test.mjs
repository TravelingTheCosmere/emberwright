import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dispatchHeaderControl,
  mountDirectoryImportButton,
  spellbookHeaderControl
} from "../scripts/spellbook-app.mjs";

function fakeElement(tag = "div") {
  const node = {
    tag,
    children: [],
    className: "",
    dataset: {},
    listeners: {},
    parent: null,
    querySelector(selector) {
      const all = [];
      const walk = (current) => {
        all.push(current);
        for (const child of current.children) walk(child);
      };
      walk(node);
      const selectors = selector.split(",").map((part) => part.trim());
      return all.find((entry) => entry !== node && selectors.some((part) => matches(entry, part.split(/\s+/).pop()))) ?? null;
    },
    append(child) {
      child.parent = node;
      node.children.push(child);
    },
    addEventListener(type, handler) {
      node.listeners[type] = handler;
    },
    click() {
      node.listeners.click?.({ preventDefault() {} });
    }
  };
  return node;
}

function matches(node, selector) {
  if (selector.startsWith(".")) return node.className.split(/\s+/).includes(selector.slice(1));
  return false;
}

test("v14 hero sheet header click opens the spellbook instead of falling through", async () => {
  globalThis.game = { i18n: { localize: () => "Spellbook" } };
  const opened = [];
  const actor = { id: "hero-1", type: "hero", name: "Test Hero" };
  const control = spellbookHeaderControl(actor, async (target) => {
    opened.push(target.id);
  });
  const crucibleSheet = {
    options: { actions: {} },
    _onClickAction(_event, target) {
      // Crucible HeroSheet ignores header-menu clicks whose target is the toggle.
      return target?.dataset?.action ?? null;
    }
  };
  await dispatchHeaderControl(control, crucibleSheet, { preventDefault() {}, stopPropagation() {} }, {
    dataset: { action: "toggleControls" }
  });
  assert.deepEqual(opened, ["hero-1"]);
  assert.equal(control.action, "emberwrightSpellbook");
  delete globalThis.game;
});

test("a header control without onClick is swallowed by the Crucible hero sheet", () => {
  const crucibleSheet = {
    _onClickAction(_event, target) {
      return target?.dataset?.action === "toggleControls" ? "ignored" : "handled";
    }
  };
  const result = dispatchHeaderControl(
    { action: "emberwrightSpellbook", label: "Spellbook" },
    crucibleSheet,
    {},
    { dataset: { action: "toggleControls" } }
  );
  assert.equal(result, "ignored");
});

test("Actors directory Import Spellbook button mounts and runs the importer", async () => {
  const root = fakeElement("section");
  const header = fakeElement("header");
  header.className = "directory-header";
  root.append(header);
  const originalCreate = globalThis.document?.createElement;
  globalThis.document = {
    createElement(tag) {
      return fakeElement(tag);
    }
  };
  let imported = 0;
  const button = mountDirectoryImportButton(root, {
    canImport: true,
    label: "Import Spellbook",
    onImport: async () => {
      imported += 1;
    }
  });
  assert.equal(Boolean(button), true);
  assert.equal(header.children.length, 1);
  button.click();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(imported, 1);
  assert.equal(button.parent, header);
  if (originalCreate) globalThis.document.createElement = originalCreate;
  else delete globalThis.document;
});
