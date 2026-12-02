// Projector_State: the projector's state machine. Pure: no document, no window, no timers.
// Every action (accepted or rejected) notifies subscribers with a fresh state snapshot,
// so the LUMINA panel can react to rejections without this module owning any wording.

export const PASSAGE_COUNT = 15;
export const ZOOM_STEPS = Object.freeze([1, 1.25, 1.5, 1.85, 2.25]);
export const DEFAULT_ZOOM_INDEX = 0;

// Canonical layer order (matches data/tablet.json). Compare targets are sorted by it.
export const COMPARE_LAYERS = Object.freeze(["latin1541", "newtonLatin", "newtonEnglish", "modern"]);

export const VIEWS = Object.freeze(["none", "hologram", "examine", "compare"]);
export const STATUSES = Object.freeze(["ok", "select-rejected", "reveal-rejected", "examine-rejected", "compare-incomplete"]);
export const ACTIONS = Object.freeze(["init", "select", "reveal", "enlarge", "examine", "compare"]);

const isPassage = (n) => Number.isInteger(n) && n >= 1 && n <= PASSAGE_COUNT;
const isLayer = (k) => typeof k === "string" && COMPARE_LAYERS.includes(k);

function initialState() {
  return {
    selectedPassage: null,
    revealed: false,
    view: "none",
    zoomLevel: DEFAULT_ZOOM_INDEX,
    compare: null,
    status: "ok",
    lastAction: "init",
  };
}

function snapshot(s) {
  return {
    ...s,
    compare: s.compare ? { mode: s.compare.mode, targets: s.compare.targets.map((t) => ({ ...t })) } : null,
  };
}

function targetOrder(a, b) {
  if (a.passage !== b.passage) return a.passage - b.passage;
  return COMPARE_LAYERS.indexOf(a.layer) - COMPARE_LAYERS.indexOf(b.layer);
}

// Turns a compare request into a canonical { mode, targets } or null when fewer than
// two distinct, resolvable targets are named.
//   { mode: "layers", passage, layerA, layerB }
//   { mode: "passages", layer, passageA, passageB }
export function normalizeCompare(request) {
  if (!request || typeof request !== "object") return null;
  let targets;
  if (request.mode === "layers") {
    if (!isPassage(request.passage) || !isLayer(request.layerA) || !isLayer(request.layerB)) return null;
    if (request.layerA === request.layerB) return null;
    targets = [
      { passage: request.passage, layer: request.layerA },
      { passage: request.passage, layer: request.layerB },
    ];
  } else if (request.mode === "passages") {
    if (!isLayer(request.layer) || !isPassage(request.passageA) || !isPassage(request.passageB)) return null;
    if (request.passageA === request.passageB) return null;
    targets = [
      { passage: request.passageA, layer: request.layer },
      { passage: request.passageB, layer: request.layer },
    ];
  } else {
    return null;
  }
  targets.sort(targetOrder);
  return { mode: request.mode, targets };
}

export function createProjectorState() {
  let state = initialState();
  const listeners = new Set();

  function commit(next) {
    state = next;
    const snap = snapshot(state);
    for (const fn of [...listeners]) fn(snap);
    return snap;
  }

  function select(n) {
    if (!isPassage(n)) return commit({ ...state, status: "select-rejected", lastAction: "select" });
    const changed = n !== state.selectedPassage;
    return commit({
      ...state,
      selectedPassage: n,
      zoomLevel: changed ? DEFAULT_ZOOM_INDEX : state.zoomLevel,
      status: "ok",
      lastAction: "select",
    });
  }

  function reveal() {
    if (state.selectedPassage === null) return commit({ ...state, status: "reveal-rejected", lastAction: "reveal" });
    return commit({ ...state, revealed: true, view: "hologram", status: "ok", lastAction: "reveal" });
  }

  function enlarge(direction) {
    const step = direction === "in" ? 1 : direction === "out" ? -1 : 0;
    const zoomLevel = Math.min(ZOOM_STEPS.length - 1, Math.max(0, state.zoomLevel + step));
    return commit({ ...state, zoomLevel, status: "ok", lastAction: "enlarge" });
  }

  function examine() {
    if (state.selectedPassage === null) return commit({ ...state, status: "examine-rejected", lastAction: "examine" });
    return commit({ ...state, revealed: true, view: "examine", status: "ok", lastAction: "examine" });
  }

  function compare(request) {
    const normalized = normalizeCompare(request);
    if (!normalized) return commit({ ...state, status: "compare-incomplete", lastAction: "compare" });
    return commit({ ...state, compare: normalized, view: "compare", status: "ok", lastAction: "compare" });
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    getState: () => snapshot(state),
    subscribe,
    select,
    reveal,
    enlarge,
    examine,
    compare,
  };
}
