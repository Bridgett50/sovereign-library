// cite-and-link Requirements 1, 2, 3.1: the pure deep-link module and the injectable Hash_Controller.
import test from "node:test";
import assert from "node:assert/strict";
import { parsePassageHash, formatPassageHash, formatDeepLink, PASSAGE_COUNT } from "../src/projector/deep-link.mjs";
import { createHashController } from "../src/projector/hash-controller.mjs";
import { realTablet, readRepoFile } from "./fixtures/repo.mjs";

const NUMBERS = realTablet().passages.map((p) => p.number);

// ---------- parsing and formatting (Req 1.3 to 1.5, 3.1) ----------

test("the real data has passages 1 to 15 and the module counts the same", () => {
  assert.deepEqual(NUMBERS, Array.from({ length: 15 }, (_, i) => i + 1));
  assert.equal(PASSAGE_COUNT, 15);
});

test("Req 1.5: parsePassageHash(formatPassageHash(n)) round-trips for every real passage", () => {
  for (const n of NUMBERS) {
    assert.equal(formatPassageHash(n), `#passage-${n}`);
    assert.deepEqual(parsePassageHash(formatPassageHash(n)), { kind: "passage", n });
  }
});

test("Req 1.4: every malformed or out-of-range hash is invalid", () => {
  const bad = ["#passage-99", "#passage-0", "#passage-16", "#passage-01", "#passage-07", "#passage-+3", "#passage--3", "#passage-3x", "#passage-abc", "#passage- 3", "#passage-", "#passage-3 ", "#Passage-3", "#foo", "passage-3", "#passage-3\n", 42, {}, [], true, () => {}];
  for (const hash of bad) assert.deepEqual(parsePassageHash(hash), { kind: "invalid" }, String(hash));
});

test("Req 1.3: an empty hash is none", () => {
  for (const hash of ["", "#", null, undefined]) assert.deepEqual(parsePassageHash(hash), { kind: "none" }, String(hash));
});

test("Req 3.1: formatDeepLink builds an absolute URL from its arguments only", () => {
  assert.equal(formatDeepLink("https://example.org/shelf/index.html?a=1", 7), "https://example.org/shelf/index.html?a=1#passage-7");
  assert.equal(formatDeepLink("http://localhost:8000/", 15), "http://localhost:8000/#passage-15");
  const src = readRepoFile("src/projector/deep-link.mjs");
  assert.doesNotMatch(src, /\b(window|location|document)\b/);
});

test("Req 7.1: deep-link.mjs has no DOM, network or clock", () => {
  assert.doesNotMatch(readRepoFile("src/projector/deep-link.mjs"), /\b(fetch|navigator|localStorage|Date|Math\.random)\b/);
});

// ---------- the Hash_Controller (Req 1.1, 1.2, 1.4, 2.1 to 2.6) ----------

function makeWin(initialHash = "") {
  const calls = [];
  const listeners = {};
  const win = {
    calls,
    location: {
      current: initialHash,
      get hash() {
        return this.current;
      },
      set hash(value) {
        calls.push(["assign-hash", value]);
        this.current = value;
      },
    },
    history: {
      pushState(state, title, url) {
        calls.push(["pushState", state, title, url]);
        win.location.current = url;
      },
    },
    scrollTo: (...args) => calls.push(["scrollTo", ...args]),
    focus: () => calls.push(["focus"]),
    addEventListener(type, fn) {
      (listeners[type] ??= new Set()).add(fn);
    },
    removeEventListener(type, fn) {
      listeners[type]?.delete(fn);
    },
    listenerCount: (type) => listeners[type]?.size ?? 0,
    // The browser changes the hash, then fires the events named (Back fires both).
    navigate(hash, ...types) {
      win.location.current = hash;
      for (const type of types) for (const fn of [...(listeners[type] ?? [])]) fn({ type });
    },
  };
  return win;
}

function makeProjector() {
  const calls = [];
  const listeners = new Set();
  let state = { selectedPassage: null, lastAction: "init", status: "ok" };
  const commit = (next) => {
    state = next;
    for (const fn of [...listeners]) fn({ ...state });
  };
  return {
    calls,
    getState: () => ({ ...state }),
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    select(n) {
      calls.push(["select", n]);
      if (Number.isInteger(n) && n >= 1 && n <= 15) commit({ selectedPassage: n, lastAction: "select", status: "ok" });
      else commit({ ...state, lastAction: "select", status: "select-rejected" });
    },
    reveal() {
      calls.push(["reveal"]);
      commit({ ...state, lastAction: "reveal", status: "ok" });
    },
    emit: (next) => commit(next),
    listenerCount: () => listeners.size,
  };
}

function setup(hash = "") {
  const win = makeWin(hash);
  const projector = makeProjector();
  const invalid = [];
  const controller = createHashController({ win, projector, onInvalid: () => invalid.push(win.location.hash) });
  return { win, projector, invalid, controller };
}

const noScrollOrFocus = (win) => {
  assert.deepEqual(win.calls.filter(([name]) => ["scrollTo", "focus", "assign-hash"].includes(name)), []);
};

test("Req 1.1: loading with #passage-7 selects 7 then reveals, and writes no history", () => {
  const { win, projector, controller } = setup("#passage-7");
  controller.attach();
  assert.deepEqual(projector.calls, [["select", 7], ["reveal"]]);
  assert.deepEqual(win.calls, []);
  assert.equal(projector.getState().selectedPassage, 7);
});

test("Req 2.4, 2.6: Back to a valid hash re-selects that passage and writes no history entry", () => {
  const { win, projector, controller } = setup("#passage-3");
  controller.attach();
  projector.calls.length = 0;
  projector.select(5); // the reader
  assert.deepEqual(win.calls, [["pushState", null, "", "#passage-5"]]);
  win.calls.length = 0;
  projector.calls.length = 0;

  win.navigate("#passage-3", "hashchange", "popstate"); // Back fires both events
  assert.deepEqual(projector.calls, [["select", 3], ["reveal"]]);
  assert.deepEqual(win.calls, []);
  assert.equal(projector.getState().selectedPassage, 3);
});

test("Req 2.6: a hashchange and a popstate for the same hash cause one selection", () => {
  for (const order of [["hashchange", "popstate"], ["popstate", "hashchange"]]) {
    const { win, projector, controller } = setup("");
    controller.attach();
    win.navigate("#passage-9", ...order);
    assert.deepEqual(projector.calls, [["select", 9], ["reveal"]], order.join());
    assert.deepEqual(win.calls, []);
  }
});

test("Req 1.2: a later hashchange with a valid hash selects without writing the hash back", () => {
  const { win, projector, controller } = setup("");
  controller.attach();
  win.navigate("#passage-12", "hashchange");
  assert.deepEqual(projector.calls, [["select", 12], ["reveal"]]);
  assert.deepEqual(win.calls, []);
});

test("Req 2.5, 1.3: Back to an empty hash does nothing: no projector call, no message, selection kept", () => {
  const { win, projector, invalid, controller } = setup("#passage-3");
  controller.attach();
  projector.select(5);
  win.calls.length = 0;
  projector.calls.length = 0;
  for (const empty of ["", "#"]) {
    win.navigate(empty, "hashchange", "popstate");
    assert.deepEqual(projector.calls, []);
    assert.deepEqual(win.calls, []);
    assert.deepEqual(invalid, []);
    assert.equal(projector.getState().selectedPassage, 5);
  }
});

test("Req 1.3: loading with no hash selects nothing and says nothing", () => {
  const { win, projector, invalid, controller } = setup("");
  controller.attach();
  assert.deepEqual(projector.calls, []);
  assert.deepEqual(win.calls, []);
  assert.deepEqual(invalid, []);
});

test("Req 1.4: an invalid hash is ignored: no projector call, no write, onInvalid once", () => {
  for (const hash of ["#passage-99", "#passage-07", "#passage-0", "#foo"]) {
    const { win, projector, invalid, controller } = setup(hash);
    controller.attach();
    assert.deepEqual(projector.calls, [], hash);
    assert.deepEqual(win.calls, [], hash);
    assert.equal(invalid.length, 1, hash);
    assert.equal(projector.getState().selectedPassage, null);
  }
});

test("Req 1.4: an invalid hash later leaves the current selection alone", () => {
  const { win, projector, invalid, controller } = setup("#passage-4");
  controller.attach();
  projector.calls.length = 0;
  win.navigate("#passage-99", "hashchange");
  assert.deepEqual(projector.calls, []);
  assert.equal(invalid.length, 1);
  assert.equal(projector.getState().selectedPassage, 4);
});

test("Req 2.1: the reader selecting a different passage writes exactly one history entry", () => {
  const { win, projector, controller } = setup("");
  controller.attach();
  projector.select(8);
  assert.deepEqual(win.calls, [["pushState", null, "", "#passage-8"]]);
  projector.reveal(); // not a selection
  assert.equal(win.calls.length, 1);
});

test("Req 2.2: selecting the passage the hash already names writes nothing", () => {
  const { win, projector, controller } = setup("#passage-8");
  controller.attach();
  projector.select(8);
  assert.deepEqual(win.calls, []);
});

test("Req 2.1: a rejected selection and a null selection write nothing", () => {
  const { win, projector, controller } = setup("");
  controller.attach();
  projector.select(99);
  projector.select(0);
  projector.emit({ selectedPassage: null, lastAction: "select", status: "ok" });
  assert.deepEqual(win.calls, []);
});

test("Req 2.3: the controller never assigns the hash, scrolls or moves focus", () => {
  const { win, projector, controller } = setup("#passage-2");
  controller.attach();
  projector.select(6);
  win.navigate("#passage-2", "hashchange", "popstate");
  win.navigate("", "popstate");
  win.navigate("#passage-77", "hashchange");
  noScrollOrFocus(win);
  const src = readRepoFile("src/projector/hash-controller.mjs");
  assert.doesNotMatch(src, /\.hash\s*=[^=]|scrollTo|scrollIntoView|\.focus\s*\(|innerHTML/);
});

test("attach returns a function that removes both listeners and the subscription", () => {
  const { win, projector, controller } = setup("");
  const detach = controller.attach();
  assert.equal(win.listenerCount("hashchange"), 1);
  assert.equal(win.listenerCount("popstate"), 1);
  assert.equal(projector.listenerCount(), 1);
  detach();
  assert.equal(win.listenerCount("hashchange"), 0);
  assert.equal(win.listenerCount("popstate"), 0);
  assert.equal(projector.listenerCount(), 0);
  projector.select(3);
  assert.deepEqual(win.calls, []);
});

test("a throwing pushState does not break the projector", () => {
  const { win, projector, controller } = setup("");
  win.history.pushState = () => {
    throw new Error("SecurityError");
  };
  controller.attach();
  assert.doesNotThrow(() => projector.select(4));
  assert.equal(projector.getState().selectedPassage, 4);
});

test("handle() can be called directly and obeys the same rules", () => {
  const { win, projector, controller } = setup("#passage-6");
  controller.handle();
  assert.deepEqual(projector.calls, [["select", 6], ["reveal"]]);
  controller.handle(); // same hash, selection already 6
  assert.equal(projector.calls.length, 2);
  assert.deepEqual(win.calls, []);
});
