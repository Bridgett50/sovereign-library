// Wires the Provenance and Credits panels into the page. Same-origin fetches only.
// scroll-projector calls provenancePanel.show(n, { deepStudy }) on select and on the deep-study toggle.

import { el } from "../shared/dom.mjs";
import { OFFLINE_ASSET } from "../shared/ghost-messages.mjs";
import { createProvenancePanel } from "./provenance-panel.mjs";
import { createCreditsPanel } from "../credits/credits-panel.mjs";

async function loadJson(url) {
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

// Shared loader for the whole page (scroll-projector uses it too), so every fetch stays here.
export async function loadShelfData({ tabletUrl, allowListUrl }) {
  const [tabletData, allowList] = await Promise.all([loadJson(tabletUrl), loadJson(allowListUrl)]);
  return { tabletData, allowList };
}

export async function mountProvenance({ provenanceHost, creditsButton, tabletUrl, allowListUrl }) {
  let tabletData;
  let allowList;
  try {
    [tabletData, allowList] = await Promise.all([loadJson(tabletUrl), loadJson(allowListUrl)]);
  } catch {
    provenanceHost.replaceChildren(el("p", { attrs: { class: "ghost" }, text: OFFLINE_ASSET }));
    return null;
  }
  const provenancePanel = createProvenancePanel(null, { tabletData, allowList });
  provenanceHost.replaceChildren(provenancePanel.element);
  provenancePanel.showEmptyPrompt();

  const creditsPanel = createCreditsPanel(tabletData, allowList);
  document.body.appendChild(creditsPanel.element);
  creditsButton.addEventListener("click", () => creditsPanel.open(creditsButton));
  return { provenancePanel, creditsPanel };
}
