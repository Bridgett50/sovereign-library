// LUMINA_Extension_Point. The lumina-guide spec attaches here:
//
//   import { shelfReady } from "./projector/lumina-bridge.mjs";
//   const shelf = await shelfReady;
//   // shelf = { mount, projector, modeStore, tabletData, allowList }
//   shelf.mount.replaceChildren(panel);           // render into #lumina-mount
//   shelf.projector.subscribe((state) => ...);    // every action, including rejections
//
// The mount element also receives DOM events, for listeners that prefer them:
//   "shelf:state"            detail: { state, mode }
//   "shelf:mode"             detail: { mode }
//   "shelf:asset-error"      detail: { sourceId, imageId }
//   "shelf:data-load-error"  detail: { message }

export const MOUNT_ID = "lumina-mount";
export const EVENTS = Object.freeze({
  state: "shelf:state",
  mode: "shelf:mode",
  assetError: "shelf:asset-error",
  dataLoadError: "shelf:data-load-error",
});

let resolveReady;
export const shelfReady = new Promise((resolve) => {
  resolveReady = resolve;
});

export function publishShelf(api) {
  resolveReady(Object.freeze({ ...api }));
}

export function emit(mount, type, detail) {
  if (!mount || typeof mount.dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
  mount.dispatchEvent(new CustomEvent(type, { detail }));
}
