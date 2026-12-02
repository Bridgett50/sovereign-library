// Page entry point (CSP forbids inline scripts). Loads the shelf data once, builds the
// projector state and mode store, renders the scroll, and lights LUMINA (src/lumina/boot.mjs).

import { el } from "./shared/dom.mjs";
import { OFFLINE_ASSET } from "./shared/ghost-messages.mjs";
import { loadShelfData } from "./provenance/mount.mjs";
import { createProvenancePanel } from "./provenance/provenance-panel.mjs";
import { createCreditsPanel, renderImageFigure } from "./credits/credits-panel.mjs";
import { getCredits } from "./credits/credits-model.mjs";
import { createProjectorState } from "./projector/projector-state.mjs";
import { createModeStore } from "./projector/mode-store.mjs";
import { creditsViewModel } from "./projector/view-models.mjs";
import { createShelfUI, creditsSourcesNode, renderDataError } from "./projector/render.mjs";
import { MOUNT_ID, EVENTS, emit, publishShelf } from "./projector/lumina-bridge.mjs";
import "./lumina/boot.mjs";

const $ = (id) => document.getElementById(id);

function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("reduced-motion", reducedMotion);

const nodes = {
  scroll: $("scroll"),
  passages: $("passages"),
  columnHeads: $("column-heads"),
  projector: $("projector"),
  stage: $("stage"),
  status: $("projector-status"),
  compareHost: $("compare-host"),
  path: $("path"),
  jump: $("jump-lumina"),
  credits: $("credits-button"),
  controls: {
    prev: $("ctl-prev"),
    next: $("ctl-next"),
    passageForm: $("passage-form"),
    passageInput: $("ctl-passage"),
    reveal: $("ctl-reveal"),
    examine: $("ctl-examine"),
    compare: $("ctl-compare"),
    zoomOut: $("ctl-zoom-out"),
    zoomIn: $("ctl-zoom-in"),
    zoomLevel: $("zoom-level"),
    mode: $("ctl-mode"),
    modeState: $("mode-state"),
  },
};
const mount = $(MOUNT_ID);

function renderAtmosphere(tabletData, allowList, onAssetError) {
  const host = $("atmosphere");
  const record = getCredits(tabletData, allowList).find((r) => r.role === "context");
  if (!host || !record) return;
  const figure = renderImageFigure(record);
  figure.classList.add("atmosphere-figure");
  const img = figure.querySelector("img");
  img.setAttribute("decoding", "async");
  img.setAttribute("width", "2000");
  img.setAttribute("height", "1679");
  img.addEventListener("error", () => onAssetError({ sourceId: record.source.id, imageId: record.imageId }));
  host.replaceChildren(figure);
}

async function start() {
  let data;
  try {
    data = await loadShelfData({ tabletUrl: "data/tablet.json", allowListUrl: "data/rights-allowlist.json" });
  } catch (err) {
    renderDataError(nodes, OFFLINE_ASSET);
    emit(mount, EVENTS.dataLoadError, { message: String(err && err.message) });
    document.body.classList.add("is-ready");
    return;
  }
  const { tabletData, allowList } = data;
  const projector = createProjectorState();
  const modeStore = createModeStore(safeStorage());
  const provenancePanel = createProvenancePanel(null, { tabletData, allowList });
  const onAssetError = (detail) => emit(mount, EVENTS.assetError, detail);

  createShelfUI({
    doc: document,
    win: window,
    nodes,
    tabletData,
    allowList,
    projector,
    modeStore,
    reducedMotion,
    provenancePanel,
    onAssetError,
    onModeChange: (mode) => emit(mount, EVENTS.mode, { mode }),
  });

  const announce = (message) => {
    nodes.status.textContent = message;
    nodes.status.classList.remove("is-ghost");
  };
  const creditsPanel = createCreditsPanel(tabletData, allowList, { announce });
  creditsPanel.element.querySelector(".credits-list").after(creditsSourcesNode(creditsViewModel(tabletData, allowList)));
  document.body.appendChild(creditsPanel.element);
  nodes.credits.addEventListener("click", () => creditsPanel.open(nodes.credits));

  renderAtmosphere(tabletData, allowList, onAssetError);

  projector.subscribe((state) => emit(mount, EVENTS.state, { state, mode: modeStore.getMode() }));
  publishShelf({ mount, projector, modeStore, tabletData, allowList });
  document.body.classList.add("is-ready");
}

start().catch(() => {
  if (mount) mount.replaceChildren(el("p", { attrs: { class: "ghost" }, text: OFFLINE_ASSET }));
});
