// Minimal DOM good enough to run web/app.mjs under node --test without dependencies.

class ClassList {
  constructor(node) { this.node = node; }
  add(name) { const set = new Set(this.node.className.split(/\s+/).filter(Boolean)); set.add(name); this.node.className = [...set].join(" "); }
  remove(name) { this.node.className = this.node.className.split(/\s+/).filter((c) => c && c !== name).join(" "); }
}

export class FakeElement {
  constructor(tag, doc) {
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.parent = null;
    this.attributes = {};
    this.listeners = {};
    this.dataset = {};
    this.style = {};
    this.className = "";
    this.classList = new ClassList(this);
    this.hidden = false;
    this.value = "";
    this._text = "";
    this.tabIndex = 0;
  }
  get id() { return this.attributes.id ?? ""; }
  set id(value) { this.attributes.id = value; }
  get textContent() {
    if (!this.children.length) return this._text;
    return this.children.map((child) => child.textContent).join("");
  }
  set textContent(value) { this.children = []; this._text = String(value ?? ""); }
  get options() { return this.children.filter((child) => child.tagName === "OPTION"); }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name.startsWith("data-")) this.dataset[name.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = String(value);
  }
  getAttribute(name) {
    if (name.startsWith("data-")) {
      const key = name.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase());
      return key in this.dataset ? this.dataset[key] : null;
    }
    return name in this.attributes ? this.attributes[name] : null;
  }
  append(...nodes) {
    for (const node of nodes) {
      const child = typeof node === "string" ? Object.assign(new FakeElement("#text", this.ownerDocument), { _text: node }) : node;
      child.parent = this;
      this.children.push(child);
    }
  }
  replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
  addEventListener(type, handler) { (this.listeners[type] ||= []).push(handler); }
  dispatch(type, event = {}) {
    for (const handler of this.listeners[type] ?? []) handler({ preventDefault() {}, target: this, ...event });
  }
  click() {
    this.focus();
    this.dispatch("click");
  }
  focus() { this.ownerDocument.activeElement = this; }
  closest() { return null; }
  descendants() {
    const out = [];
    const walk = (node) => { for (const child of node.children) { out.push(child); walk(child); } };
    walk(this);
    return out;
  }
  querySelectorAll(selector) { return this.descendants().filter((node) => matchesSelector(node, selector)); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
}

function matchesCompound(node, compound) {
  const parts = compound.match(/([.#]?[\w-]+|\[[^\]]+\])/g) ?? [];
  return parts.every((part) => {
    if (part.startsWith(".")) return node.className.split(/\s+/).includes(part.slice(1));
    if (part.startsWith("#")) return node.id === part.slice(1);
    if (part.startsWith("[")) {
      const [, name, , value] = part.match(/^\[([\w-]+)(?:=(["']?)(.*?)\2)?\]$/) ?? [];
      const actual = node.getAttribute(name);
      return actual != null && (value === undefined || actual === value);
    }
    return node.tagName === part.toUpperCase();
  });
}

function matchesSelector(node, selector) {
  return selector.split(",").map((s) => s.trim()).some((single) => {
    const compounds = single.split(/\s+/);
    if (!matchesCompound(node, compounds.pop())) return false;
    let ancestor = node.parent;
    while (compounds.length) {
      const want = compounds.pop();
      while (ancestor && !matchesCompound(ancestor, want)) ancestor = ancestor.parent;
      if (!ancestor) return false;
      ancestor = ancestor.parent;
    }
    return true;
  });
}

function parseAttributes(source) {
  const attrs = {};
  for (const match of source.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) attrs[match[1]] = match[2] ?? "";
  return attrs;
}

/** Build a FakeElement tree from simple HTML (good enough for web/index.html). */
export function createFakeDom(html) {
  const doc = {
    activeElement: null,
    roots: [],
    getElementById(id) { return this.roots.flatMap((r) => [r, ...r.descendants()]).find((n) => n.id === id) ?? null; },
    createElement(tag) { return new FakeElement(tag, doc); },
    querySelectorAll(selector) { return this.roots.flatMap((r) => [r, ...r.descendants()]).filter((n) => matchesSelector(n, selector)); },
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  };
  const body = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, "");
  const stack = [];
  const voidTags = new Set(["input", "br", "hr", "img", "meta", "link", "path"]);
  for (const token of body.matchAll(/<(\/?)([\w-]+)([^>]*?)(\/?)>|([^<]+)/g)) {
    if (token[5] !== undefined) {
      const text = token[5].trim();
      if (text && stack.length) stack[stack.length - 1].append(text.replace(/&amp;/g, "&"));
      continue;
    }
    const [, closing, tag, attrSource, selfClosing] = token;
    if (closing) { stack.pop(); continue; }
    const node = new FakeElement(tag, doc);
    for (const [name, value] of Object.entries(parseAttributes(attrSource))) {
      if (name === "class") node.className = value;
      else if (name === "hidden") node.hidden = true;
      else if (name === "value") node.value = value;
      else node.setAttribute(name, value);
    }
    if (stack.length) stack[stack.length - 1].append(node);
    else doc.roots.push(node);
    if (!voidTags.has(tag) && !selfClosing) stack.push(node);
  }
  return doc;
}

export function createFakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear()
  };
}
