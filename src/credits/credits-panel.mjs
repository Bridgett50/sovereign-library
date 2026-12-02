// Credits_Panel: a dialog listing every image with its credit and rights status.
// Built with el() / textContent only. Keyboard: focus moves in on open, Tab is trapped,
// Escape or the close button closes and returns focus to the control that opened it.

import { el } from "../shared/dom.mjs";
import { OFFLINE_ASSET } from "../shared/ghost-messages.mjs";
import { getCredits } from "./credits-model.mjs";
import { renderVerified } from "../provenance/provenance-panel.mjs";

// Caption for one image: reused by any place that shows an image (Requirement 7.3).
export function renderImageFigure(record) {
  const img = el("img", {
    attrs: { src: record.file, alt: `${record.title} (${record.source.what})`, loading: "lazy" },
  });
  const caption = el("figcaption", {}, [
    el("strong", { attrs: { class: "image-title" }, text: record.title }),
    el("span", { attrs: { class: "credit" }, text: ` Credit: ${record.credit}.` }),
    el("span", { attrs: { class: "rights-status" }, text: ` Rights status: ${record.rightsStatus}.` }),
  ]);
  if (record.extraCaption) caption.appendChild(el("span", { attrs: { class: "extra-caption" }, text: ` ${record.extraCaption}` }));
  caption.appendChild(el("span", { attrs: { class: "source-line" }, text: ` Source: ${record.source.what}. ${record.source.rights} Verified at: ` }));
  caption.appendChild(renderVerified(record.source.whereVerified));
  const figure = el("figure", { attrs: { class: "credit-entry", "data-image": record.imageId } }, [img, caption]);
  // A failed image becomes a ghost message; the caption stays visible.
  img.addEventListener("error", () => {
    img.setAttribute("hidden", "");
    if (!figure.hasAttribute("data-offline")) {
      figure.setAttribute("data-offline", "");
      figure.insertBefore(el("p", { attrs: { class: "image-error", role: "status" }, text: OFFLINE_ASSET }), img);
    }
  });
  return figure;
}

function isFocusable(node) {
  if (node.hasAttribute("hidden") || node.hasAttribute("disabled")) return false;
  if (node.tagName === "BUTTON") return true;
  if (node.tagName === "A") return node.hasAttribute("href");
  const t = node.getAttribute("tabindex");
  return t !== null && Number(t) >= 0;
}

function collectFocusable(root, out = []) {
  for (const child of root.children) {
    if (child.hasAttribute("hidden")) continue;
    if (isFocusable(child)) out.push(child);
    collectFocusable(child, out);
  }
  return out;
}

export function createCreditsPanel(tabletData, allowList) {
  const records = getCredits(tabletData, allowList);
  const closeButton = el("button", { attrs: { type: "button", class: "credits-close" }, text: "Close" });
  const element = el(
    "div",
    { attrs: { class: "credits-panel", role: "dialog", "aria-modal": "true", "aria-labelledby": "credits-heading", tabindex: "-1", hidden: "" } },
    [
      el("div", { attrs: { class: "credits-header" } }, [el("h2", { attrs: { id: "credits-heading" }, text: "Image credits" }), closeButton]),
      el("div", { attrs: { class: "credits-list" } }, records.map(renderImageFigure)),
    ],
  );

  let returnFocusEl = null;
  let isOpen = false;

  function close() {
    if (!isOpen) return;
    isOpen = false;
    element.setAttribute("hidden", "");
    if (returnFocusEl && typeof returnFocusEl.focus === "function") returnFocusEl.focus();
  }

  function open(opener) {
    returnFocusEl = opener ?? null;
    isOpen = true;
    element.removeAttribute("hidden");
    const first = collectFocusable(element)[0] ?? element;
    first.focus();
  }

  element.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const items = collectFocusable(element);
    if (!items.length) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const inside = items.includes(active);
    if (event.shiftKey && (active === first || !inside)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !inside)) {
      event.preventDefault();
      first.focus();
    }
  });
  closeButton.addEventListener("click", close);

  return { open, close, element };
}
