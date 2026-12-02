// Attaches LUMINA to the page through the LUMINA_Extension_Point (src/projector/lumina-bridge.mjs).
// Imported by src/main.mjs. Same-origin only; no network of its own.

import { el } from "../shared/dom.mjs";
import { shelfReady, MOUNT_ID, EVENTS } from "../projector/lumina-bridge.mjs";
import { createLuminaPanel } from "./lumina-panel.mjs";
import { makeGhostError } from "./lumina.mjs";

const mount = document.getElementById(MOUNT_ID);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Opens the projector's own compare form (it is a toggle, so only when closed).
function requestCompare() {
  const button = document.getElementById("ctl-compare");
  if (button && button.getAttribute("aria-expanded") !== "true") button.click();
}

if (mount) {
  // The shelf data failed to load: the guide can only say so, in her own voice.
  mount.addEventListener(EVENTS.dataLoadError, () => {
    mount.replaceChildren(el("p", { attrs: { class: "ghost lumina-ghost" }, text: makeGhostError("offlineAssetError").statements[0].text }));
  });

  shelfReady.then((shelf) => {
    const panel = createLuminaPanel({
      projector: shelf.projector,
      modeStore: shelf.modeStore,
      tabletData: shelf.tabletData,
      allowList: shelf.allowList,
      reducedMotion,
      requestCompare,
    });
    shelf.mount.replaceChildren(panel.element);
    shelf.mount.addEventListener(EVENTS.mode, () => panel.refresh());
    shelf.mount.addEventListener(EVENTS.assetError, () => panel.setAssetUnavailable());
  });
}
