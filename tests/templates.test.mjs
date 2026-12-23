import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const templatesDir = new URL("../templates/", import.meta.url);
const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

function lookup(context, stack, path) {
  if (path === "this" || path === ".") return context;
  let ctx = context;
  let rest = path;
  while (rest.startsWith("../")) {
    stack = stack.slice(0, -1);
    ctx = stack.at(-1);
    rest = rest.slice(3);
  }
  if (rest.startsWith("this.")) rest = rest.slice(5);
  return rest.split(".").reduce((value, key) => (value == null ? undefined : value[key]), ctx);
}

function truthy(value) {
  if (Array.isArray(value)) return value.length > 0;
  return Boolean(value);
}

// Minimal Handlebars renderer covering the helpers the module templates use:
// {{#if}}, {{else}}, {{#unless}}, {{#each}}, {{localize}}, and plain/this/../ lookups.
function render(source, context) {
  const tokens = source.split(/(\{\{[\s\S]*?\}\})/).filter((token) => token !== "");
  let index = 0;

  function block(stack, stopTags) {
    let out = "";
    while (index < tokens.length) {
      const token = tokens[index++];
      if (!token.startsWith("{{")) {
        out += token;
        continue;
      }
      const expr = token.slice(2, -2).trim();
      if (expr.startsWith("!")) continue;
      if (expr.startsWith("/")) {
        const name = expr.slice(1).trim();
        assert.ok(stopTags.includes(name), `unexpected {{/${name}}}`);
        return { out, stopped: name, elseSeen: false };
      }
      if (expr === "else") {
        assert.ok(stopTags.length > 0, "unexpected {{else}}");
        return { out, stopped: "else" };
      }
      const opener = expr.match(/^#(if|unless|each)\s+(.+)$/);
      if (opener) {
        const [, kind, path] = opener;
        const value = lookup(context, stack, path.trim());
        let truth = "";
        let falsy = "";
        let branch = "truth";
        for (;;) {
          const result = block(stack, [kind]);
          if (branch === "truth") truth += result.out;
          else falsy += result.out;
          if (result.stopped === "else") {
            branch = "else";
            continue;
          }
          break;
        }
        if (kind === "each") {
          const items = Array.isArray(value) ? value : [];
          for (const item of items) out += render(truth, item);
          if (items.length === 0) out += falsy;
        } else {
          const pass = kind === "if" ? truthy(value) : !truthy(value);
          out += pass ? truth : falsy;
        }
        continue;
      }
      if (expr.startsWith("#")) throw new Error(`unsupported block ${expr}`);
      const helper = expr.match(/^localize\s+"([^"]+)"$/);
      if (helper) {
        out += helper[1];
        continue;
      }
      const value = lookup(context, stack, expr);
      out += value == null ? "" : String(value);
    }
    assert.equal(stopTags.length, 0, "unclosed block");
    return { out, stopped: null };
  }

  return block([context], []).out;
}

// Count top-level element nodes the way Foundry's #parsePartHTML does
// (tempEl.innerHTML = html; tempEl.children.length), and flag anything
// other than whitespace outside that single root element.
function inspectRoots(html) {
  const roots = [];
  const outside = [];
  const stack = [];
  const pattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[a-zA-Z][^>]*>|[^<]+/g;
  for (const match of html.matchAll(pattern)) {
    const token = match[0];
    const top = stack.length === 0;
    if (token.startsWith("<!--")) {
      if (top) outside.push("comment");
      continue;
    }
    if (token.startsWith("</")) {
      stack.pop();
      continue;
    }
    if (token.startsWith("<")) {
      const tag = token.match(/^<([a-zA-Z][\w-]*)/)[1].toLowerCase();
      if (top) roots.push(tag);
      if (!VOID_TAGS.has(tag) && !token.endsWith("/>")) stack.push(tag);
      continue;
    }
    if (top && token.trim() !== "") outside.push(`text "${token.trim()}"`);
  }
  assert.equal(stack.length, 0, `unclosed tags: ${stack.join(", ")}`);
  return { roots, outside };
}

const spell = (id) => ({ id, name: `Spell ${id}`, action: 2, focus: 1, range: "30 ft", damage: "1d6 fire" });

const cases = {
  "spellbook.hbs": [
    ["empty book", { bookName: "Spellbook", actorName: "Hero", canManage: true, spells: [], empty: true }],
    ["populated book", { bookName: "Spellbook", actorName: "Hero", canManage: true, spells: [spell("a"), spell("b")], empty: false }],
    ["populated, read-only", { bookName: "Spellbook", actorName: "Hero", canManage: false, spells: [spell("a")], empty: false }],
    ["no context", {}]
  ],
  "import.hbs": [
    ["matched", { actorName: "Hero", actorId: "abc", reason: "id", spellCount: 3, bookName: "Book", unmatched: false }],
    ["unmatched", { actorName: "", actorId: "", reason: "", spellCount: 0, bookName: "Book", unmatched: true }],
    ["no context", {}]
  ]
};

const templates = readdirSync(templatesDir).filter((name) => name.endsWith(".hbs")).sort();

test("module ships the expected templates", () => {
  assert.deepEqual(templates, ["import.hbs", "spellbook.hbs"]);
});

for (const name of templates) {
  const source = readFileSync(new URL(name, templatesDir), "utf8");
  const states = cases[name] ?? [["default", {}]];
  for (const [label, context] of states) {
    test(`${name} (${label}) renders exactly one root HTML element`, () => {
      const html = render(source, context);
      const { roots, outside } = inspectRoots(html);
      assert.equal(roots.length, 1, `expected one root element, found ${roots.length}: ${roots.join(", ")}\n${html}`);
      assert.deepEqual(outside, [], `content outside the root element: ${outside.join(", ")}`);
    });
  }
}

test("root inspector catches sibling roots, comments, and loose text", () => {
  assert.equal(inspectRoots("<p>a</p>\n<ul></ul>").roots.length, 2);
  assert.deepEqual(inspectRoots("<!-- note --><div></div>").outside, ["comment"]);
  assert.deepEqual(inspectRoots("<div></div> stray").outside, ['text "stray"']);
  assert.deepEqual(inspectRoots("\n<div><br><img src=\"x\"></div>\n"), { roots: ["div"], outside: [] });
});
