// Provenance_Panel: shows, for the selected passage, where each layer came from, its rights,
// and the labelled notes. Built with el() / textContent only, so no data string becomes markup.
// scroll-projector owns WHEN show() is called (select, deselect, deep-study toggle).

import { el } from "../shared/dom.mjs";
import { OFFLINE_ASSET } from "../shared/ghost-messages.mjs";
import { getProvenance } from "./provenance-model.mjs";
import { DECORATIVE_SOURCE_IDS, sourceLabel } from "../shared/sources.mjs";

export const EMPTY_PROMPT = "Select a passage from 1 to 15 to see its provenance.";
const DEFAULT_LAYERS = ["latin1541", "newtonNote", "modern"];
const URL_SHAPED = /^https?:\/\//;

// A whereVerified value: a safe link when URL-shaped, otherwise plain text.
export function renderVerified(value) {
  if (URL_SHAPED.test(value)) {
    return el("a", { attrs: { href: value, rel: "noopener noreferrer", target: "_blank" }, text: value });
  }
  return el("span", { text: value });
}

function field(name, valueNode) {
  return el("dd", { attrs: { class: "field" } }, [el("span", { attrs: { class: "field-name" }, text: `${name}: ` }), valueNode]);
}

// One Layer: label, Source id, what, rights, locator, whereVerified, and the disclosure when present.
export function renderLayerEntry(record) {
  const children = [
    el("dt", { attrs: { class: "layer-label" }, text: record.label }),
    field("Source", el("span", { text: `${sourceLabel(record.sourceId)}: ${record.what}` })),
    field("Rights", el("span", { text: record.rights })),
    field("Locator", el("span", { text: record.locator })),
    field("Verified at", renderVerified(record.whereVerified)),
  ];
  if (record.link) children.push(field("Newton's own wording", renderVerified(record.link)));
  if (record.disclosure) {
    children.push(el("dd", { attrs: { class: "disclosure" } }, [el("span", { attrs: { class: "field-name" }, text: "Disclosure: " }), el("span", { text: record.disclosure })]));
  }
  return el("div", { attrs: { class: "layer-entry", "data-layer": record.layerKey } }, children);
}

// One Note. The Statement_Label is real text, never colour or a hidden node.
export function renderNote(note) {
  const kids = [
    el("span", { attrs: { class: "label" }, text: String(note.kind) }),
    el("span", { text: " " }),
    el("span", { attrs: { class: "note-text" }, text: note.text }),
  ];
  if (note.isModernReading) {
    kids.push(el("span", { text: " " }), el("span", { attrs: { class: "modern-reading" }, text: "modern reading" }));
  }
  if (note.sources && note.sources.length) {
    kids.push(el("span", { attrs: { class: "note-sources" }, text: ` (Source: ${note.sources.map((s) => sourceLabel(s.id)).join(", ")})` }));
  }
  return el("li", { attrs: { class: "note" } }, kids);
}

// Deep-study: the full citation text of every Source on the allow-list.
export function renderCitations(allowList) {
  const all = allowList && Array.isArray(allowList.sources) ? allowList.sources : [];
  // Decorative art backs no text, so it is credited in the Credits dialog and not listed here.
  const sources = all.filter((s) => !DECORATIVE_SOURCE_IDS.includes(s?.id));
  return el("section", { attrs: { class: "citations", "aria-labelledby": "citations-heading" } }, [
    el("h4", { attrs: { id: "citations-heading" }, text: "Full source citations" }),
    el(
      "ul",
      { attrs: { class: "citation-list" } },
      sources.map((s) =>
        el("li", {}, [
          el("strong", { text: sourceLabel(s.id) }),
          el("span", { text: `: ${s.what}. ${s.rights} ` }),
          renderVerified(String(s.whereVerified)),
        ]),
      ),
    ),
  ]);
}

export function createProvenancePanel(container, data = null, { citationBlock } = {}) {
  let tabletData = data ? data.tabletData : null;
  let allowList = data ? data.allowList : null;
  const heading = el("h2", { attrs: { id: "provenance-heading" }, text: "Provenance" });
  const body = el("div", { attrs: { class: "provenance-body" } });
  const element = el("section", { attrs: { class: "provenance-panel", "aria-labelledby": "provenance-heading" } }, [heading, body]);
  if (container) container.appendChild(element);

  const setBody = (nodes) => body.replaceChildren(...nodes);

  function showEmptyPrompt() {
    setBody([el("p", { attrs: { class: "prompt" }, text: EMPTY_PROMPT })]);
  }

  function show(passageNumber, { deepStudy = false } = {}) {
    if (!tabletData || !allowList) {
      setBody([el("p", { attrs: { class: "ghost" }, text: OFFLINE_ASSET })]);
      return;
    }
    const prov = getProvenance(tabletData, allowList, passageNumber);
    if (prov.message) {
      setBody([el("p", { attrs: { class: "ghost" }, text: prov.message })]);
      return;
    }
    const records = prov.records.filter((r) => DEFAULT_LAYERS.includes(r.layerKey));
    const nodes = [
      el("h3", { text: `Passage ${prov.passage}` }),
      el("dl", { attrs: { class: "layers" } }, records.map(renderLayerEntry)),
    ];
    if (citationBlock) {
      citationBlock.show(passageNumber); // same block in everyday and deep-study mode
      nodes.push(citationBlock.element);
    }
    if (prov.notes.length) {
      nodes.push(el("h4", { text: "Notes" }), el("ul", { attrs: { class: "notes" } }, prov.notes.map(renderNote)));
    }
    if (deepStudy) nodes.push(renderCitations(allowList));
    setBody(nodes);
  }

  function setData(newTablet, newAllowList) {
    tabletData = newTablet;
    allowList = newAllowList;
  }

  showEmptyPrompt();
  return { show, showEmptyPrompt, setData, element };
}
