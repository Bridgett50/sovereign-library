// Minimal fake DOM, enough for the panels: createElement, attributes, text, children,
// events, focus, plus a tiny tree walker and selector helper. Installs globalThis.document.

class FakeText {
  constructor(data) {
    this.data = String(data);
    this.parentNode = null;
  }
  get textContent() {
    return this.data;
  }
}

class FakeElement {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.attributes = new Map();
    this.childNodes = [];
    this.listeners = new Map();
    this.parentNode = null;
  }
  get children() {
    return this.childNodes.filter((n) => n instanceof FakeElement);
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent).join("");
  }
  set textContent(value) {
    this.replaceChildren(...(String(value) === "" ? [] : [new FakeText(value)]));
  }
  setAttribute(name, value) {
    this.attributes.set(String(name), String(value));
  }
  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }
  hasAttribute(name) {
    return this.attributes.has(name);
  }
  removeAttribute(name) {
    this.attributes.delete(name);
  }
  appendChild(node) {
    if (node.parentNode) node.parentNode.childNodes.splice(node.parentNode.childNodes.indexOf(node), 1);
    node.parentNode = this;
    this.childNodes.push(node);
    return node;
  }
  insertBefore(node, ref) {
    if (node.parentNode) node.parentNode.childNodes.splice(node.parentNode.childNodes.indexOf(node), 1);
    node.parentNode = this;
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i < 0) this.childNodes.push(node);
    else this.childNodes.splice(i, 0, node);
    return node;
  }
  replaceChildren(...nodes) {
    for (const n of this.childNodes) n.parentNode = null;
    this.childNodes = [];
    for (const n of nodes) this.appendChild(typeof n === "string" ? new FakeText(n) : n);
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  dispatchEvent(event) {
    event.target ??= this;
    for (const fn of this.listeners.get(event.type) ?? []) fn(event);
    return !event.defaultPrevented;
  }
  focus() {
    if (!this.hasAttribute("hidden")) globalThis.document.activeElement = this;
  }
}

export function installFakeDom() {
  const previous = globalThis.document;
  const doc = {
    activeElement: null,
    createElement: (tag) => new FakeElement(tag),
    createTextNode: (text) => new FakeText(text),
  };
  doc.body = new FakeElement("body");
  globalThis.document = doc;
  return () => {
    globalThis.document = previous;
  };
}

export function makeEvent(type, init = {}) {
  return { type, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...init };
}

export function fire(node, type, init) {
  const event = makeEvent(type, init);
  node.dispatchEvent(event);
  return event;
}

export function walk(root, visit) {
  for (const child of root.children) {
    visit(child);
    walk(child, visit);
  }
}

// Selector: tag, .class, [attr], [attr=value] in any combination, e.g. "li.note", "a[href]".
function matcher(selector) {
  const tag = /^[a-z][a-z0-9]*/i.exec(selector)?.[0]?.toUpperCase();
  const classes = [...selector.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
  const attrs = [...selector.matchAll(/\[([\w-]+)(?:=([^\]]*))?\]/g)].map((m) => [m[1], m[2]]);
  return (node) => {
    if (tag && node.tagName !== tag) return false;
    const have = (node.getAttribute("class") ?? "").split(/\s+/);
    if (!classes.every((c) => have.includes(c))) return false;
    return attrs.every(([name, value]) => (value === undefined ? node.hasAttribute(name) : node.getAttribute(name) === value));
  };
}

export function findAll(root, selector) {
  const match = matcher(selector);
  const out = [];
  walk(root, (n) => match(n) && out.push(n));
  return out;
}

export const find = (root, selector) => findAll(root, selector)[0] ?? null;
