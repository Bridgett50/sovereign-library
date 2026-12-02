// Citation_Panel: the Chicago / MLA citations of the selected passage, inside the provenance panel.
// Built with el() / textContent only. The Style lives in this closure and nowhere else: it starts on
// Chicago at every load and is never stored. Text comes from buildCitation (citation-model.mjs).

import { el } from "../shared/dom.mjs";
import { copyText } from "../shared/clipboard.mjs";
import { formatDeepLink } from "../projector/deep-link.mjs";
import { buildCitation, CITATION_STYLES } from "./citation-model.mjs";

export const COPIED = "Citation copied";
export const COPY_FROM_BOX = "Copy the citation from the box";

const STYLE_LABELS = { chicago: "Chicago", mla: "MLA" };

export function createCitationBlock({ tabletData, allowList, baseUrl, announce, win }) {
  let style = CITATION_STYLES[0];
  let passage = null;

  const entries = el("div", { attrs: { class: "citation-entries" } });
  const copyButton = el("button", { attrs: { type: "button", class: "btn btn-holo citation-copy" }, text: "Copy citation" });
  const fallbackArea = el("textarea", { attrs: { id: "citation-fallback", class: "copy-fallback", readonly: "", rows: "8" } });
  const fallback = el("div", { attrs: { class: "copy-fallback-wrap", hidden: "" } }, [
    el("label", { attrs: { for: "citation-fallback" }, text: "Citation text to copy" }),
    fallbackArea,
  ]);

  const radios = CITATION_STYLES.map((value) => {
    const input = el("input", { attrs: { type: "radio", name: "citation-style", value, id: `citation-style-${value}` } });
    if (value === style) input.setAttribute("checked", "");
    input.addEventListener("change", () => {
      if (!input.checked) return;
      style = value;
      render();
    });
    return el("label", { attrs: { class: "radio", for: input.getAttribute("id") } }, [input, el("span", { text: STYLE_LABELS[value] })]);
  });

  const element = el("section", { attrs: { class: "citation-block", "aria-labelledby": "citation-heading" } }, [
    el("h4", { attrs: { id: "citation-heading" }, text: "Cite this passage" }),
    el("fieldset", { attrs: { class: "citation-styles" } }, [el("legend", { text: "Citation style" }), ...radios]),
    entries,
    copyButton,
    fallback,
  ]);

  const result = () => buildCitation(passage, style, { tabletData, allowList, deepLink: formatDeepLink(baseUrl, passage) });

  function render() {
    fallback.setAttribute("hidden", "");
    if (passage === null) {
      entries.replaceChildren();
      return;
    }
    const built = result();
    if (built.message) {
      entries.replaceChildren(el("p", { attrs: { class: "ghost" }, text: built.message }));
      return;
    }
    entries.replaceChildren(...built.lines.map((line) => el("p", { attrs: { class: "citation-entry", "data-layer": line.layerKey }, text: line.text })));
  }

  copyButton.addEventListener("click", async () => {
    if (passage === null) return;
    const { text, message } = result();
    if (message) return;
    const { ok } = await copyText(win, text);
    if (ok) {
      announce(COPIED);
      return;
    }
    fallbackArea.value = text;
    fallback.removeAttribute("hidden");
    fallbackArea.focus();
    fallbackArea.select();
    announce(COPY_FROM_BOX);
  });

  function show(passageNumber) {
    passage = passageNumber;
    render();
  }

  return { element, show };
}
