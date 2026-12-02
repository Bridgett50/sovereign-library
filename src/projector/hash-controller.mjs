// Hash_Controller: keeps the address bar and the projector selection in step.
// Everything it touches comes in through `win` and `projector`, so tests drive it with fakes.
// It writes with history.pushState only, so the page never jumps and focus stays where it was.

import { parsePassageHash, formatPassageHash } from "./deep-link.mjs";

export function createHashController({ win, projector, onInvalid }) {
  // True while a hash-driven selection is in flight, so it is never written back as a new entry.
  let fromHash = false;

  function handle() {
    const parsed = parsePassageHash(win.location.hash);
    if (parsed.kind === "none") return; // empty hash: leave the selection as it is, say nothing
    if (parsed.kind === "invalid") {
      onInvalid();
      return;
    }
    // hashchange and popstate both fire for one navigation. Comparing with the current selection
    // (never a remembered hash) drops the second event and still honours a later Back.
    if (parsed.n === projector.getState().selectedPassage) return;
    fromHash = true;
    try {
      projector.select(parsed.n);
      projector.reveal();
    } finally {
      fromHash = false;
    }
  }

  function onProjectorChange(state) {
    if (fromHash) return;
    if (state.lastAction !== "select" || state.status !== "ok" || state.selectedPassage === null) return;
    const next = formatPassageHash(state.selectedPassage);
    if (win.location.hash === next) return;
    try {
      win.history.pushState(null, "", next);
    } catch {
      // A page that may not use the history API still works; it just keeps no address entry.
    }
  }

  function attach() {
    win.addEventListener("hashchange", handle);
    win.addEventListener("popstate", handle);
    const unsubscribe = projector.subscribe(onProjectorChange);
    handle();
    return () => {
      win.removeEventListener("hashchange", handle);
      win.removeEventListener("popstate", handle);
      unsubscribe();
    };
  }

  return { attach, handle };
}
