// Wires the Provenance and Credits panels into the page. Same-origin fetches only.
// scroll-projector calls provenancePanel.show(n, { deepStudy }) on select and on the deep-study toggle.

import { el } from "../shared/dom.mjs";
import { OFFLINE_ASSET } from "../shared/ghost-messages.mjs";
import { createProvenancePanel } from "./provenance-panel.mjs";
import { createCreditsPanel } from "../credits/credits-panel.mjs";

async function loadJson(url) {
  // Hand fix (BUILD-REPORT.md): retry twice so a cold CDN edge or a flaky mobile network
  // doesn't leave the scroll dark on first load.
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(url, { credentials: "same-origin" });
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      return await response.json();
    } catch (err) {
      lastErr = err;
      if (attempt < 2) await new Promise((r) => setTimeout(r, 400 * (attempt + 1) ** 2));
    }
  }
  throw lastErr;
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
