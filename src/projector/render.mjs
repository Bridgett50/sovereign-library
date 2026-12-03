// Rendering layer: the only projector module that touches document/window.
// Builds nodes with el() (createElement + textContent), never parses markup.
// What to show comes from view-models.mjs; this file decides only how.

import { el } from "../shared/dom.mjs";
import { sourceLabel } from "../shared/sources.mjs";
import { renderImageFigure } from "../credits/credits-panel.mjs";
import { renderVerified } from "../provenance/provenance-panel.mjs";
import * as vm from "./view-models.mjs";
import { COMPARE_LAYERS, PASSAGE_COUNT } from "./projector-state.mjs";
import { formatDeepLink } from "./deep-link.mjs";
import { copyText } from "../shared/clipboard.mjs";

// Every screen-reader label for projector and scroll controls, in one place.
// Each one starts with the control's visible text (WCAG 2.5.3, label in name).
export const LABELS = Object.freeze({
  scroll: "The scroll: Tabula Smaragdina in 15 passages, three layers each",
  selectPassage: (n) => `Select passage ${n}`,
  rowReveal: (n) => `Reveal passage ${n} as a hologram`,
  rowExamine: (n) => `Examine passage ${n}: sources, notes and the 1541 page`,
  rowLumina: (n) => `Ask LUMINA about passage ${n}`,
  prev: "Previous passage",
  next: "Next passage",
  passageInput: "Passage number, 1 to 15",
  reveal: "Reveal the selected passage as a hologram",
  examine: "Examine the selected passage: sources, notes and the 1541 page",
  compare: "Compare two layers or two passages",
  copyLink: "Copy link to the selected passage",
  copyLinkBox: "Link to the selected passage, ready to copy",
  zoomOut: "Smaller projected text",
  zoomIn: "Larger projected text",
  mode: "Deep study mode",
  credits: "Credits for every image and source",
  begin: "Begin with passage 1",
  jumpLumina: "Jump to LUMINA, the guide",
  path: "Where to start",
  compareSubmit: "Project the comparison",
  openPage: "Open the full 1541 page image",
});

const LANG = { latin1541: "la", newtonNote: "en", modern: "en" };

function setPressed(node, on) {
  node.setAttribute("aria-pressed", on ? "true" : "false");
}
function setHidden(node, hidden) {
  if (hidden) node.setAttribute("hidden", "");
  else node.removeAttribute("hidden");
}
function labelChip(text) {
  return el("span", { attrs: { class: "label" }, text });
}

// ---------- the Scroll ----------

// Newton's own wording is not stored here: each Newton note links to the folio on the Indiana University page.
function wordingLink(link) {
  return link
    ? el("a", { attrs: { class: "wording-link", href: link, target: "_blank", rel: "noopener noreferrer" }, text: "Read his wording at Indiana University" })
    : null;
}

function cellNode(c) {
  const kids = [
    el("span", { attrs: { class: "cell-label" }, text: c.label }),
    el("p", { attrs: { class: "cell-text", lang: LANG[c.key] }, text: c.text }),
    wordingLink(c.link),
  ];
  return el("div", { attrs: { class: "cell", "data-layer": c.key } }, kids);
}

function rowNode(p, actions) {
  const button = el("button", { attrs: { type: "button", class: "num-btn", "aria-pressed": "false", "aria-label": LABELS.selectPassage(p.number), "data-n": p.number } }, [
    el("span", { attrs: { class: "numeral", "aria-hidden": "true" }, text: p.numeral }),
    el("span", { attrs: { class: "arabic", "aria-hidden": "true" }, text: String(p.number) }),
  ]);
  const reveal = el("button", { attrs: { type: "button", class: "row-btn", "aria-label": LABELS.rowReveal(p.number) }, text: "Reveal" });
  const examine = el("button", { attrs: { type: "button", class: "row-btn", "aria-label": LABELS.rowExamine(p.number) }, text: "Examine" });
  const ask = el("button", { attrs: { type: "button", class: "row-btn row-btn-guide", "aria-label": LABELS.rowLumina(p.number) }, text: "Ask LUMINA" });
  reveal.addEventListener("click", () => actions.rowAction(p.number, "reveal"));
  examine.addEventListener("click", () => actions.rowAction(p.number, "examine"));
  ask.addEventListener("click", () => actions.rowAction(p.number, "lumina"));
  const li = el("li", { attrs: { class: "passage", id: `passage-${p.number}`, "data-n": p.number } }, [
    el("div", { attrs: { class: "passage-num" } }, [button]),
    el("div", { attrs: { class: "cells" } }, p.cells.map(cellNode)),
    el("div", { attrs: { class: "row-actions", hidden: "" } }, [reveal, examine, ask]),
  ]);
  button.addEventListener("click", () => actions.select(p.number));
  li.addEventListener("click", (event) => {
    if (event.target.closest("button, a")) return;
    actions.select(p.number);
  });
  return { li, button };
}

// ---------- Projector views ----------

function viewHeading(text, extraClass = "") {
  return el("h3", { attrs: { id: "view-heading", class: `view-heading ${extraClass}`.trim(), tabindex: "-1" }, text });
}

function idleNode() {
  return el("div", { attrs: { class: "holo holo-idle" } }, [
    el("p", { attrs: { class: "holo-kicker" }, text: "The projector is dark" }),
    viewHeading("Choose a passage on the scroll"),
    el("p", { attrs: { class: "holo-hint" }, text: "Press Begin, or select any of the 15 passages. Then Reveal it as a hologram, Examine where its words come from, or Compare two layers side by side." }),
  ]);
}

// The one clear path. Before a selection: the cue and the single primary action.
// After: a small progress cue (Choose -> LUMINA explains -> Examine the 1541 page).
function pathBlock(host, onBegin) {
  const cue = el("p", { attrs: { class: "path-cue" }, text: vm.PATH_CUE });
  const begin = el("button", { attrs: { type: "button", id: "begin-btn", class: "btn btn-primary btn-begin", "aria-label": LABELS.begin }, text: "Begin with passage 1" });
  begin.addEventListener("click", onBegin);
  const items = vm.PATH_STEPS.map((text, i) =>
    el("li", { attrs: { class: "path-step", "data-step": i + 1 } }, [
      el("span", { attrs: { class: "step-num", "aria-hidden": "true" }, text: String(i + 1) }),
      el("span", { attrs: { class: "step-text" }, text }),
      el("span", { attrs: { class: "visually-hidden step-state" } }),
    ]),
  );
  const progress = el("ol", { attrs: { class: "path-progress", hidden: "" } }, items);
  host.replaceChildren(begin, cue, progress);
  return {
    update(model) {
      setHidden(begin, !model.showBegin);
      setHidden(cue, !model.showBegin);
      setHidden(progress, model.showBegin);
      if (model.progressText) progress.setAttribute("aria-label", model.progressText);
      else progress.removeAttribute("aria-label");
      items.forEach((li, i) => {
        const step = model.steps[i];
        li.setAttribute("data-status", step.status);
        if (step.status === "current") li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
        li.querySelector(".step-state").textContent = step.status === "done" ? " (done)" : step.status === "current" ? " (you are here)" : "";
      });
    },
  };
}

function holoLayer(c) {
  return el("section", { attrs: { class: "holo-layer", "data-layer": c.key } }, [
    el("h4", { attrs: { class: "holo-label" }, text: c.label }),
    el("p", { attrs: { class: "holo-text", lang: LANG[c.key] }, text: c.text }),
    wordingLink(c.link),
    el("p", { attrs: { class: "holo-cite" }, text: c.caption }),
  ]);
}

function plainSenseNode(ps, cls) {
  if (!ps) return null;
  return el("section", { attrs: { class: cls } }, [el("h4", { attrs: { class: "holo-label" }, text: ps.label }), el("p", { text: ps.text })]);
}

function hologramNode(h) {
  return el("article", { attrs: { class: "holo holo-reveal", "aria-labelledby": "view-heading" } }, [
    el("p", { attrs: { class: "holo-kicker" }, text: `Projected: passage ${h.number} of ${h.total}` }),
    viewHeading(`Passage ${vm.romanNumeral(h.number)}`, "holo-title"),
    el("div", { attrs: { class: "holo-layers" } }, h.layers.map(holoLayer)),
    plainSenseNode(h.plainSense, "holo-plain"),
  ]);
}

function provenanceList(prov) {
  const row = (name, value) => [el("dt", { text: name }), el("dd", { text: value })];
  return el("dl", { attrs: { class: "mini-prov" } }, [
    ...row("Source", sourceLabel(prov.sourceId)),
    ...row("Where", prov.locator),
    ...row("Rights", prov.rights),
  ]);
}

function factList(facts, withPassage = false) {
  return el(
    "ul",
    { attrs: { class: "fact-list" } },
    facts.map((f) =>
      el("li", { attrs: { class: "note" } }, [
        labelChip(f.label),
        el("span", { text: " " }),
        el("span", { attrs: { class: "note-text" }, text: withPassage ? `Passage ${f.passage}: ${f.text}` : f.text }),
        el("span", { attrs: { class: "note-sources" }, text: ` (Source: ${f.sourceIds.map(sourceLabel).join(", ")})` }),
      ]),
    ),
  );
}

function sourcePageNode(x, onAssetError) {
  if (!x.sourceImage) return null;
  const figure = renderImageFigure(x.sourceImage);
  figure.classList.add("source-page");
  const img = figure.querySelector("img");
  img.setAttribute("loading", "eager");
  img.setAttribute("decoding", "async");
  img.setAttribute("width", "1412");
  img.setAttribute("height", "1924");
  img.addEventListener("error", () => onAssetError({ sourceId: x.sourceImage.source.id, imageId: x.sourceImage.imageId }));
  img.addEventListener("load", () => figure.classList.add("is-loaded"));
  if (img.complete && img.naturalWidth > 0) figure.classList.add("is-loaded");
  if (x.sourceRegion) {
    const r = x.sourceRegion;
    const box = el("div", { attrs: { class: "region-box" } }, [el("span", { attrs: { class: "region-tag" }, text: "approx." })]);
    box.style.setProperty("left", `${r.xPct}%`);
    box.style.setProperty("top", `${r.yPct}%`);
    box.style.setProperty("width", `${r.widthPct}%`);
    box.style.setProperty("height", `${r.heightPct}%`);
    figure.insertBefore(el("div", { attrs: { class: "region-layer", "aria-hidden": "true" } }, [box]), img.nextSibling);
  }
  const note = x.sourceRegion
    ? el("p", { attrs: { class: "region-note" } }, [
        labelChip("Approximate"),
        el("span", { text: ` ${x.sourceRegion.label}. The printed page has no passage breaks, so the glowing box marks the lines where this passage begins and ends.` }),
      ])
    : null;
  const open = el("a", { attrs: { href: x.sourceImage.file, class: "open-page", target: "_blank", rel: "noopener", "aria-label": LABELS.openPage }, text: "Open the full 1541 page image" });
  return el("div", { attrs: { class: "source-page-wrap" } }, [figure, note, open]);
}

function examineNode(x, provenancePanel, onAssetError) {
  const layers = x.layers.map((c) =>
    el("section", { attrs: { class: "ex-layer", "data-layer": c.key } }, [
      el("h4", { attrs: { class: "holo-label" }, text: c.label }),
      el("p", { attrs: { class: "holo-text", lang: LANG[c.key] }, text: c.text }),
      wordingLink(c.link),
      provenanceList(c.provenance),
    ]),
  );
  const facts = x.notes.length
    ? factList(x.notes)
    : el("p", { attrs: { class: "quiet" }, text: "Our sources record no difference between the witnesses for this passage." });
  const interp = x.interpretation
    ? el("section", { attrs: { class: "ex-interp" } }, [
        el("h4", { attrs: { class: "ex-subhead" }, text: "A possible meaning" }),
        el("p", {}, [labelChip(x.interpretation.label), el("span", { text: ` ${x.interpretation.text}` })]),
      ])
    : null;
  const general = x.tabletInterpretations.length
    ? el("section", { attrs: { class: "ex-interp" } }, [
        el("h4", { attrs: { class: "ex-subhead" }, text: "Readings of the whole tablet" }),
        el(
          "ul",
          { attrs: { class: "fact-list" } },
          x.tabletInterpretations.map((i) =>
            el("li", { attrs: { class: "note" } }, [
              labelChip(i.label),
              el("span", { text: ` ${i.text}` }),
              i.modernReading ? el("span", { attrs: { class: "modern-reading" }, text: " modern reading" }) : null,
            ]),
          ),
        ),
      ])
    : null;
  const details = el("details", { attrs: { class: "full-provenance" } }, [
    el("summary", { text: "Full provenance and rights" }),
    provenancePanel.element,
  ]);
  if (x.showFullProvenance) details.setAttribute("open", "");
  provenancePanel.show(x.number, { deepStudy: x.showFullProvenance });

  return el("article", { attrs: { class: "holo holo-examine", "aria-labelledby": "view-heading" } }, [
    el("p", { attrs: { class: "holo-kicker" }, text: "Under the lens" }),
    viewHeading(`Examine passage ${x.number}`, "holo-title"),
    plainSenseNode(x.plainSense, "holo-plain"),
    el("div", { attrs: { class: "examine-grid" } }, [
      sourcePageNode(x, onAssetError),
      el("div", { attrs: { class: "examine-layers" } }, layers),
    ]),
    el("section", { attrs: { class: "ex-facts" } }, [el("h4", { attrs: { class: "ex-subhead" }, text: "What the sources record" }), facts]),
    interp,
    general,
    details,
  ]);
}

function compareNode(c) {
  const card = (t, i) =>
    el("article", { attrs: { class: "compare-card", "data-layer": t.layer } }, [
      el("p", { attrs: { class: "holo-kicker" }, text: i === 0 ? "Left beam" : "Right beam" }),
      el("h4", { attrs: { class: "holo-label" }, text: t.heading }),
      el("p", { attrs: { class: "holo-text", lang: LANG[t.layer] }, text: t.text }),
      wordingLink(t.link),
      provenanceList(t.provenance),
    ]);
  return el("article", { attrs: { class: "holo holo-compare", "aria-labelledby": "view-heading" } }, [
    el("p", { attrs: { class: "holo-kicker" }, text: "Side by side" }),
    viewHeading(c.title, "holo-title"),
    el("div", { attrs: { class: "compare-grid" } }, c.targets.map(card)),
    c.notes.length
      ? el("section", { attrs: { class: "ex-facts" } }, [el("h4", { attrs: { class: "ex-subhead" }, text: "What the sources record" }), factList(c.notes, true)])
      : el("p", { attrs: { class: "quiet" }, text: "Our sources record no difference between the witnesses for these passages." }),
  ]);
}

// ---------- Compare form ----------

function option(value, text, selected = false) {
  const o = el("option", { attrs: { value }, text });
  if (selected) o.setAttribute("selected", "");
  return o;
}
function layerSelect(id, chosen) {
  return el("select", { attrs: { id, name: id } }, COMPARE_LAYERS.map((k) => option(k, vm.SHORT_LABELS[k], k === chosen)));
}
function passageSelect(id) {
  const opts = [option("", "Choose a passage")];
  for (let n = 1; n <= PASSAGE_COUNT; n++) opts.push(option(String(n), `Passage ${n}`));
  return el("select", { attrs: { id, name: id } }, opts);
}
function field(labelText, control) {
  return el("label", { attrs: { class: "field", for: control.id } }, [el("span", { text: labelText }), control]);
}

function buildCompareForm(onCompare) {
  const radio = (value, text, checked) => {
    const input = el("input", { attrs: { type: "radio", name: "cmp-mode", value, id: `cmp-mode-${value}` } });
    if (checked) input.setAttribute("checked", "");
    return el("label", { attrs: { class: "radio", for: input.id } }, [input, el("span", { text })]);
  };
  const layerA = layerSelect("cmp-layer-a", "latin1541");
  const layerB = layerSelect("cmp-layer-b", "newtonNote");
  const layer = layerSelect("cmp-layer", "modern");
  const passA = passageSelect("cmp-pass-a");
  const passB = passageSelect("cmp-pass-b");
  const layersBox = el("div", { attrs: { class: "cmp-group" } }, [field("First layer", layerA), field("Second layer", layerB)]);
  const passagesBox = el("div", { attrs: { class: "cmp-group", hidden: "" } }, [field("Layer", layer), field("First passage", passA), field("Second passage", passB)]);
  const submit = el("button", { attrs: { type: "submit", class: "btn btn-primary", "aria-label": LABELS.compareSubmit }, text: "Project the comparison" });
  const form = el("form", { attrs: { class: "compare-form", id: "compare-form", "aria-labelledby": "compare-heading", hidden: "" } }, [
    el("h3", { attrs: { id: "compare-heading", class: "ex-subhead" }, text: "Compare" }),
    el("fieldset", {}, [el("legend", { text: "What to compare" }), radio("layers", "Two layers of the selected passage", true), radio("passages", "One layer across two passages", false)]),
    layersBox,
    passagesBox,
    submit,
  ]);
  const mode = () => form.querySelector('input[name="cmp-mode"]:checked')?.value ?? "layers";
  form.addEventListener("change", (event) => {
    if (event.target.name !== "cmp-mode") return;
    setHidden(layersBox, mode() !== "layers");
    setHidden(passagesBox, mode() !== "passages");
  });
  const num = (s) => (s.value === "" ? null : Number(s.value));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (mode() === "layers") onCompare({ mode: "layers", layerA: layerA.value, layerB: layerB.value });
    else onCompare({ mode: "passages", layer: layer.value, passageA: num(passA), passageB: num(passB) });
  });
  return {
    form,
    syncPassage(n) {
      if (n !== null && passA.value === "") passA.value = String(n);
    },
    focusFirst() {
      form.querySelector('input[name="cmp-mode"]:checked')?.focus();
    },
  };
}

// ---------- Copy link ----------

export const COPY_LINK_REASON = "Select a passage first";
export const LINK_COPIED = "Link copied";
export const LINK_FROM_BOX = "Copy the link from the box";

// The toolbar's Copy link control. Disabled (with its reason as the accessible description) until a
// passage is selected. When the clipboard is missing or blocked, the link appears in a read-only,
// pre-selected box instead. Messages go out through `announce` (the polite status line).
export function createCopyLink({ win, baseUrl, announce }) {
  let selected = null;
  const reason = el("span", { attrs: { id: "copy-link-reason", class: "visually-hidden" }, text: COPY_LINK_REASON });
  const button = el("button", { attrs: { type: "button", id: "ctl-copy-link", class: "btn btn-holo copy-link", "aria-label": LABELS.copyLink }, text: "Copy link" });
  const box = el("input", { attrs: { type: "text", class: "copy-link-box", readonly: "", hidden: "", "aria-label": LABELS.copyLinkBox } });
  const group = el("div", { attrs: { class: "tool-group link" } }, [button, reason, box]);

  function sync() {
    if (selected === null) {
      button.setAttribute("disabled", "");
      button.setAttribute("aria-describedby", reason.getAttribute("id"));
    } else {
      button.removeAttribute("disabled");
      button.removeAttribute("aria-describedby");
    }
  }

  button.addEventListener("click", async () => {
    if (selected === null) return;
    const link = formatDeepLink(baseUrl, selected);
    const { ok } = await copyText(win, link);
    if (ok) {
      announce(LINK_COPIED);
      return;
    }
    box.value = link;
    setHidden(box, false);
    box.focus();
    box.select();
    announce(LINK_FROM_BOX);
  });

  sync();
  return {
    group,
    update(state) {
      if (state.selectedPassage !== selected) setHidden(box, true); // a link for another passage is stale
      selected = state.selectedPassage;
      sync();
    },
  };
}

// ---------- the whole shelf ----------

export function createShelfUI({ doc, win, nodes, baseUrl, tabletData, allowList, projector, modeStore, reducedMotion, provenancePanel, onAssetError, onModeChange }) {
  const rows = new Map();
  let lastStageKey = null;
  const behavior = reducedMotion ? "auto" : "smooth";

  const actions = {
    select: (n) => projector.select(n),
    rowAction(n, which) {
      projector.select(n);
      if (which === "lumina") return askLumina();
      if (which === "reveal") projector.reveal();
      else projector.examine(); // update() brings the stage into view and moves focus to its heading
    },
  };

  // The guide answers on select (src/lumina); this brings her into view and moves focus to her name.
  // Her answer is never a live region: focus lands on her name and the status line stays short.
  function askLumina() {
    const guide = doc.getElementById("lumina-mount");
    if (!guide) return;
    // On a wide screen the notes panel scrolls inside itself, beside the papyrus: move that, never the page.
    if (panelScrolls()) nodes.projector.scrollTop = guide.offsetTop ?? 0;
    else guide.scrollIntoView({ behavior, block: "start" });
    doc.getElementById("lumina-title")?.focus({ preventScroll: true });
  }

  function panelScrolls() {
    const style = win.getComputedStyle?.(nodes.projector);
    return style?.overflowY === "auto" || style?.overflowY === "scroll";
  }

  function bringStageIntoView(moveFocus) {
    if (panelScrolls()) {
      nodes.projector.scrollTop = 0; // the stage is the top of the panel
      if (moveFocus) doc.getElementById("view-heading")?.focus({ preventScroll: true });
      return;
    }
    const rect = nodes.projector.getBoundingClientRect();
    const visible = rect.top >= 0 && rect.top < (win.innerHeight || 0) * 0.6;
    if (!visible) nodes.projector.scrollIntoView({ behavior, block: "start" });
    if (moveFocus) doc.getElementById("view-heading")?.focus({ preventScroll: true });
  }

  // Scroll
  function renderScroll() {
    const model = vm.scrollViewModel(tabletData, modeStore.getMode());
    rows.clear();
    nodes.passages.replaceChildren(
      ...model.passages.map((p) => {
        const r = rowNode(p, actions);
        rows.set(p.number, r);
        return r.li;
      }),
    );
    nodes.columnHeads.replaceChildren(
      el("span", { attrs: { class: "col-head col-num", "aria-hidden": "true" }, text: "" }),
      ...model.columns.map((c) => el("span", { attrs: { class: "col-head", "data-layer": c.key }, text: c.label })),
    );
  }

  nodes.passages.addEventListener("keydown", (event) => {
    const btn = event.target.closest(".num-btn");
    if (!btn) return;
    const n = Number(btn.getAttribute("data-n"));
    const to = { ArrowDown: n + 1, ArrowUp: n - 1, Home: 1, End: PASSAGE_COUNT }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    rows.get(Math.min(PASSAGE_COUNT, Math.max(1, to)))?.button.focus();
  });

  // Toolbar
  const c = nodes.controls;
  c.prev.setAttribute("aria-label", LABELS.prev);
  c.next.setAttribute("aria-label", LABELS.next);
  c.passageInput.setAttribute("aria-label", LABELS.passageInput);
  c.reveal.setAttribute("aria-label", LABELS.reveal);
  c.examine.setAttribute("aria-label", LABELS.examine);
  c.compare.setAttribute("aria-label", LABELS.compare);
  c.zoomOut.setAttribute("aria-label", LABELS.zoomOut);
  c.zoomIn.setAttribute("aria-label", LABELS.zoomIn);
  c.mode.setAttribute("aria-label", LABELS.mode);
  nodes.credits.setAttribute("aria-label", LABELS.credits);
  nodes.scroll.setAttribute("aria-label", LABELS.scroll);

  const step = (d) => {
    const cur = projector.getState().selectedPassage;
    const next = cur === null ? 1 : Math.min(PASSAGE_COUNT, Math.max(1, cur + d));
    projector.select(next);
    rows.get(next)?.li.scrollIntoView({ behavior, block: "nearest" });
  };
  c.prev.addEventListener("click", () => step(-1));
  c.next.addEventListener("click", () => step(1));
  c.passageForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = c.passageInput.value.trim();
    const n = raw === "" ? NaN : Number(raw);
    const s = projector.select(n);
    if (s.status === "ok") rows.get(n)?.li.scrollIntoView({ behavior, block: "nearest" });
  });
  const announce = (message) => {
    nodes.status.textContent = message;
    nodes.status.classList.remove("is-ghost");
  };
  const copyLink = nodes.toolbar && baseUrl !== undefined ? createCopyLink({ win, baseUrl, announce }) : null;
  if (copyLink) {
    // Secondary controls live in the toolbar's "More" tray; fall back to the actions row if there is none.
    const tray = doc.getElementById("tool-more-body");
    if (tray) tray.append(copyLink.group);
    else c.reveal.parentNode.after(copyLink.group);
  }
  c.lumina?.addEventListener("click", () => askLumina());

  c.reveal.addEventListener("click", () => projector.reveal());
  c.examine.addEventListener("click", () => projector.examine());
  c.zoomIn.addEventListener("click", () => projector.enlarge("in"));
  c.zoomOut.addEventListener("click", () => projector.enlarge("out"));

  const compareForm = buildCompareForm((request) => {
    const n = projector.getState().selectedPassage;
    const s = projector.compare(request.mode === "layers" ? { ...request, passage: n } : request);
    if (s.status === "ok") {
      // update() has already moved focus to the comparison heading
      setHidden(compareForm.form, true);
      c.compare.setAttribute("aria-expanded", "false");
    }
  });
  nodes.compareHost.replaceChildren(compareForm.form);
  c.compare.setAttribute("aria-controls", "compare-form");
  c.compare.setAttribute("aria-expanded", "false");
  c.compare.addEventListener("click", () => {
    const open = compareForm.form.hasAttribute("hidden");
    setHidden(compareForm.form, !open);
    c.compare.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      compareForm.syncPassage(projector.getState().selectedPassage);
      compareForm.focusFirst();
    }
  });

  c.mode.addEventListener("click", () => {
    const next = modeStore.getMode() === "deep" ? "everyday" : "deep";
    modeStore.setMode(next);
    applyMode();
    renderScroll();
    lastStageKey = null;
    const s = projector.getState();
    update(s, { focus: false });
    nodes.status.textContent = vm.modeAnnouncement(next);
    nodes.status.classList.remove("is-ghost");
    if (s.view !== "none") bringStageIntoView(true);
    onModeChange(next);
  });

  function applyMode() {
    const m = vm.modeViewModel(modeStore.getMode());
    setPressed(c.mode, m.deepStudy);
    c.modeState.textContent = m.deepStudy ? "on" : "off";
    doc.body.classList.toggle("mode-deep", m.deepStudy);
  }

  // Stage
  function stageKey(s, mode) {
    const cmp = s.compare ? s.compare.targets.map((t) => `${t.passage}:${t.layer}`).join(",") : "";
    return [s.view, s.revealed ? s.selectedPassage : "", mode, s.view === "compare" ? cmp : ""].join("|");
  }

  function renderStage(s) {
    const mode = modeStore.getMode();
    const zoom = vm.zoomViewModel(s);
    nodes.stage.style.setProperty("--zoom", String(zoom.scale));
    c.zoomLevel.textContent = `${zoom.percent}%`;
    c.zoomIn.setAttribute("aria-disabled", zoom.canZoomIn ? "false" : "true");
    c.zoomOut.setAttribute("aria-disabled", zoom.canZoomOut ? "false" : "true");

    const key = stageKey(s, mode);
    if (key === lastStageKey) return;
    lastStageKey = key;
    let node = null;
    if (s.view === "hologram") {
      const h = vm.hologramViewModel(tabletData, s, mode);
      if (h) node = hologramNode(h);
    } else if (s.view === "examine") {
      const x = vm.examineViewModel(tabletData, allowList, s, mode);
      if (x) node = examineNode(x, provenancePanel, onAssetError);
    } else if (s.view === "compare") {
      const cm = vm.compareViewModel(tabletData, allowList, s);
      if (cm) node = compareNode(cm);
    }
    if (!node) node = idleNode();
    if (!reducedMotion && s.view !== "none") node.classList.add("materialize");
    nodes.stage.replaceChildren(node);
  }

  function updateSelection(s) {
    for (const [n, r] of rows) {
      const on = n === s.selectedPassage;
      r.li.classList.toggle("is-selected", on);
      setPressed(r.button, on);
      setHidden(r.li.querySelector(".row-actions"), !on);
    }
    if (doc.activeElement !== c.passageInput) c.passageInput.value = s.selectedPassage === null ? "" : String(s.selectedPassage);
    c.prev.setAttribute("aria-disabled", s.selectedPassage === 1 ? "true" : "false");
    c.next.setAttribute("aria-disabled", s.selectedPassage === PASSAGE_COUNT ? "true" : "false");
    compareForm.syncPassage(s.selectedPassage);
    copyLink?.update(s);
  }

  // Only a short line goes to the polite status region, never a whole view or LUMINA's answer.
  function updateStatus(s) {
    const problem = vm.statusMessage(s);
    nodes.status.textContent = vm.announcement(s);
    nodes.status.classList.toggle("is-ghost", Boolean(problem));
    if (s.status === "select-rejected" && doc.activeElement !== c.passageInput) {
      c.passageInput.value = s.selectedPassage === null ? "" : String(s.selectedPassage);
    }
  }

  // Every view change (reveal, examine, compare) moves focus to the new view's heading.
  const FOCUS_ACTIONS = new Set(["reveal", "examine", "compare"]);

  const path = nodes.path ? pathBlock(nodes.path, () => {
    projector.select(1);
    projector.reveal();
  }) : null;
  if (nodes.jump) {
    nodes.jump.setAttribute("aria-label", LABELS.jumpLumina);
    nodes.jump.addEventListener("click", (event) => {
      event.preventDefault();
      askLumina();
    });
  }

  function updatePath(s) {
    const model = vm.pathViewModel(s);
    doc.body.setAttribute("data-selection", model.chosen ? "chosen" : "none");
    path?.update(model);
    if (nodes.jump) setHidden(nodes.jump, !model.chosen);
  }

  function update(s, { focus = true } = {}) {
    updateSelection(s);
    renderStage(s);
    updateStatus(s);
    updatePath(s);
    doc.body.setAttribute("data-view", s.view);
    if (focus && s.status === "ok" && FOCUS_ACTIONS.has(s.lastAction) && s.view !== "none") bringStageIntoView(true);
  }

  renderScroll();
  applyMode();
  update(projector.getState());
  projector.subscribe(update);

  return { update, renderScroll };
}

// Text sources section appended to the Credits dialog (Requirement 15.1).
export function creditsSourcesNode(model) {
  return el("section", { attrs: { class: "credits-sources", "aria-labelledby": "credits-sources-heading" } }, [
    el("h2", { attrs: { id: "credits-sources-heading" }, text: "Text and image sources" }),
    el(
      "ul",
      { attrs: { class: "citation-list" } },
      model.sources.map((s) =>
        el("li", {}, [
          el("strong", { text: sourceLabel(s.id) }),
          el("span", { text: `: ${s.what}. Rights: ${s.rights} Used for: ${s.usedFor.join(", ")}. Verified at: ` }),
          renderVerified(s.whereVerified),
        ]),
      ),
    ),
  ]);
}

export function renderDataError(nodes, message) {
  nodes.passages.replaceChildren(el("li", { attrs: { class: "ghost data-error", role: "alert" }, text: message }));
  nodes.stage.replaceChildren(el("p", { attrs: { class: "ghost" }, text: message }));
}
