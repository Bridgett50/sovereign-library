// Credits_Panel: a dialog listing every image with its credit and rights status.
// Built with el() / textContent only. Keyboard: focus moves in on open, Tab is trapped,
// Escape or the close button closes and returns focus to the control that opened it.
// On open, focus moves to the dialog's heading (tabindex -1) and a short status is announced from
// inside the dialog; on close, `announce` (the page's polite status region) says "Credits closed".

import { el } from "../shared/dom.mjs";
import { OFFLINE_ASSET } from "../shared/ghost-messages.mjs";
import { getCredits } from "./credits-model.mjs";
import { DECORATIVE_ROLE } from "../shared/sources.mjs";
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

// Decorative records share one credit line and note. Returns the unique (credit, note) pairs of the
// records with role "decorative-art", in first-seen order. Pure: the input is not changed.
export function groupDecorativeCredits(records) {
  const seen = new Set();
  const out = [];
  for (const r of records) {
    if (r.role !== DECORATIVE_ROLE) continue;
    const key = r.credit + "\u0000" + (r.extraCaption ?? "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ credit: r.credit, note: r.extraCaption });
  }
  return out;
}

// One block for all the decorative art: the credit line and the note, as text only, no figures.
function renderDecorativeCredits(pairs) {
  return el(
    "div",
    { attrs: { class: "credit-concept-art" } },
    pairs.flatMap(({ credit, note }) => [
      el("p", { attrs: { class: "concept-art-credit" }, text: credit }),
      note ? el("p", { attrs: { class: "concept-art-note" }, text: note }) : null,
    ]),
  );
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

export const CREDITS_OPENED = "Credits opened";
export const CREDITS_CLOSED = "Credits closed";

export function createCreditsPanel(tabletData, allowList, { announce = () => {} } = {}) {
  const records = getCredits(tabletData, allowList);
  const figures = records.filter((r) => r.role !== DECORATIVE_ROLE).map(renderImageFigure);
  const decorative = groupDecorativeCredits(records);
  if (decorative.length) figures.push(renderDecorativeCredits(decorative));
  const statusLine = el("p", { attrs: { class: "visually-hidden", role: "status", "aria-live": "polite" } });
  const heading = el("h2", { attrs: { id: "credits-heading", tabindex: "-1" }, text: "Image credits" });
  const closeButton = el("button", { attrs: { type: "button", class: "credits-close" }, text: "Close" });
  const element = el(
    "div",
    { attrs: { class: "credits-panel", role: "dialog", "aria-modal": "true", "aria-labelledby": "credits-heading", tabindex: "-1", hidden: "" } },
    [
      el("div", { attrs: { class: "credits-header" } }, [heading, closeButton]),
      statusLine,
      el("div", { attrs: { class: "credits-list" } }, figures),
    ],
  );

  let returnFocusEl = null;
  let isOpen = false;

  function close() {
    if (!isOpen) return;
    isOpen = false;
    element.setAttribute("hidden", "");
    statusLine.textContent = "";
    announce(CREDITS_CLOSED);
    if (returnFocusEl && typeof returnFocusEl.focus === "function") returnFocusEl.focus();
  }

  function open(opener) {
    returnFocusEl = opener ?? null;
    isOpen = true;
    element.removeAttribute("hidden");
    statusLine.textContent = CREDITS_OPENED;
    heading.focus();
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
