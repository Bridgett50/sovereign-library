// LUMINA_Panel: turns engine Responses into a render model (pure) and the render model into DOM
// (el() only: createElement + textContent, never markup strings). It wires the guide to the
// projector: select a passage -> LUMINA explains -> optional Explore / Fact vs speculation / Compare.

import { el } from "../shared/dom.mjs";
import { sourceLabel } from "../shared/sources.mjs";
import {
  LABEL,
  TRUTH_NOTE_TAG,
  makeGhostError,
  explain,
  explore,
  factVsSpeculation,
  compareLayers,
  comparePassages,
  aboutDisclosure,
  truthNotePassages,
} from "./lumina.mjs";

export const ERROR_TYPES = Object.freeze(["unknownPassageError", "blockedSourceError", "emptyCompareError", "offlineAssetError"]);

export const IDLE_LINE = "The shelf is quiet. Select a passage on the scroll and I will explain it in plain words.";
export const IDLE_HINT = "Start with a truth note:";

export const SECTION_TITLES = Object.freeze({
  documented: "What is documented",
  translationNote: "Where the texts differ",
  interpretation: "What is interpretation (possible meanings, not facts)",
});

// Screen-reader names. Each starts with the control's visible text (WCAG 2.5.3).
export const LUMINA_LABELS = Object.freeze({
  region: "LUMINA, the library's guide",
  actions: "Ask LUMINA",
  explain: "Explain this passage in plain words",
  explore: "Explore meanings of this passage",
  factVsSpeculation: "Fact vs speculation for this passage",
  compare: "Compare two layers or two passages",
  about: "About LUMINA, the mock guide",
  quickPick: (n, short) => `Passage ${n}: ${short}. Select it and let LUMINA explain.`,
});

export const ACTION_BUTTONS = Object.freeze([
  { action: "explain", text: "Explain", aria: LUMINA_LABELS.explain },
  { action: "explore", text: "Explore meanings", aria: LUMINA_LABELS.explore },
  { action: "factVsSpeculation", text: "Fact vs speculation", aria: LUMINA_LABELS.factVsSpeculation },
  { action: "compare", text: "Compare", aria: LUMINA_LABELS.compare },
]);

// ---------- pure: Response -> RenderModel ----------

const LANG = { latin1541: "la", newtonNote: "en", modern: "en" };

function sourceLine(s) {
  const where = s.locator ? `, ${s.locator}` : "";
  return `Source: ${s.sourceIds.map(sourceLabel).join(", ")}${where}`;
}

function citationLines(s) {
  return Array.isArray(s.citations) ? s.citations.map((c) => `${sourceLabel(c.sourceId)}${c.locator ? `, ${c.locator}` : ""}: ${c.what}`) : [];
}

function itemModel(s, showPassage) {
  if (s.ghost === true) return { kind: "ghost", labelText: null, text: s.text, tags: [], citations: [] };
  const tags = [];
  if (s.truth) tags.push(TRUTH_NOTE_TAG);
  if (s.alsoKind) tags.push(`Also a ${s.alsoKind.toLowerCase()}`);
  if (s.modernReading) tags.push("modern reading");
  const base = {
    kind: s.truth ? "truth" : "statement",
    labelText: s.label,
    text: s.text,
    origin: s.origin ?? null,
    source: s.placeholder ? null : sourceLine(s),
    tags,
    lang: s.layerKey ? LANG[s.layerKey] : null,
    link: typeof s.link === "string" ? s.link : null,
    passage: showPassage ? (s.passage ?? null) : null,
    placeholder: s.placeholder === true,
    citations: citationLines(s),
  };
  if (s.truth) {
    base.headline = s.headline;
    base.detail = s.detail;
    base.evidence = s.evidence.map((e) => ({
      label: e.label,
      quote: e.quote,
      cite: `${e.locator}${e.locator ? " · " : ""}${sourceLabel(e.sourceId)}`,
      lang: LANG[e.layerKey],
    }));
  }
  return base;
}

export function toRenderModel(response, { reducedMotion = false } = {}) {
  const isError = ERROR_TYPES.includes(response.type);
  // "Passage N:" prefixes are only needed when a response speaks about more than one passage.
  const showPassage = new Set(response.statements.map((s) => s.passage).filter((n) => n != null)).size > 1;
  const items = response.statements.map((s) => itemModel(s, showPassage));
  const model = {
    ariaLive: "off",
    type: response.type,
    isError,
    animate: !reducedMotion,
    openingLine: response.openingLine ?? null,
    intro: response.intro ?? null,
    heading: response.heading ?? null,
    passage: response.passage ?? null,
    items,
    sections: null,
  };
  if (response.sections) {
    model.sections = Object.entries(response.sections).map(([key, list]) => ({
      key,
      title: SECTION_TITLES[key],
      labelText: key === "documented" ? LABEL.documented : key === "translationNote" ? LABEL.translationNote : LABEL.interpretation,
      items: list.map((s) => itemModel(s, showPassage)),
    }));
  }
  return model;
}

export function aboutPanelRenderModel() {
  return {
    ariaLive: "off",
    type: "about",
    isError: false,
    animate: false,
    openingLine: null,
    intro: null,
    heading: null,
    passage: null,
    items: [{ kind: "about", labelText: "About LUMINA", text: aboutDisclosure().text, tags: [], citations: [] }],
    sections: null,
  };
}

// Which engine call answers the current projector state? Pure.
export function composeResponse({ tabletData, allowList, state, action, mode, assetUnavailable = false }) {
  const options = { mode, assetUnavailable };
  if (action === "compare") {
    const c = state && state.compare;
    if (!c || !Array.isArray(c.targets) || c.targets.length < 2) return compareLayers(tabletData, allowList, null, null, null, options);
    const [a, b] = c.targets;
    return c.mode === "layers"
      ? compareLayers(tabletData, allowList, a.passage, a.layer, b.layer, options)
      : comparePassages(tabletData, allowList, a.passage, b.passage, a.layer, options);
  }
  if (!state || state.selectedPassage === null) return assetUnavailable ? explain(tabletData, allowList, null, options) : null;
  const n = state.selectedPassage;
  if (action === "explore") return explore(tabletData, allowList, n, options);
  if (action === "factVsSpeculation") return factVsSpeculation(tabletData, allowList, n, options);
  return explain(tabletData, allowList, n, options);
}

// ---------- DOM (text-only) ----------

const chip = (text) => el("span", { attrs: { class: "label" }, text });
const tagChip = (text) => el("span", { attrs: { class: "lumina-tag" }, text });

function truthNode(item) {
  const evidence = item.evidence.length
    ? el(
        "ul",
        { attrs: { class: "truth-evidence" } },
        item.evidence.map((e) =>
          el("li", {}, [
            el("span", { attrs: { class: "ev-label" }, text: e.label }),
            el("q", { attrs: { class: "ev-quote", lang: e.lang }, text: e.quote }),
            el("span", { attrs: { class: "ev-cite" }, text: e.cite }),
          ]),
        ),
      )
    : null;
  return el("section", { attrs: { class: "truth-note", "aria-label": `${TRUTH_NOTE_TAG}: ${item.headline}` } }, [
    el("p", { attrs: { class: "truth-kicker" } }, [chip(item.labelText), tagChip(TRUTH_NOTE_TAG), ...item.tags.filter((t) => t !== TRUTH_NOTE_TAG).map(tagChip)]),
    el("h4", { attrs: { class: "truth-headline" }, text: item.headline }),
    el("p", { attrs: { class: "truth-detail" }, text: item.detail }),
    evidence,
    el("p", { attrs: { class: "truth-source" }, text: item.source }),
    ...item.citations.map((c) => el("p", { attrs: { class: "item-citation" }, text: `Citation: ${c}` })),
  ]);
}

function itemNode(item) {
  if (item.kind === "truth") return truthNode(item);
  const head = [chip(item.labelText), el("span", { text: " " }), ...item.tags.map((t) => el("span", { attrs: { class: "lumina-tag" }, text: t })), item.tags.length ? el("span", { text: " " }) : null];
  const prefix = item.passage !== null ? `Passage ${item.passage}: ` : "";
  const meta = [item.origin, item.source].filter(Boolean).join(" · ");
  return el("li", { attrs: { class: "lumina-item", "data-label": item.labelText.toLowerCase().replace(/\s+/g, "-") } }, [
    el("p", { attrs: { class: "item-line" } }, [...head, el("span", { attrs: { class: "item-text", ...(item.lang ? { lang: item.lang } : {}) }, text: `${prefix}${item.text}` })]),
    meta ? el("p", { attrs: { class: "item-meta" }, text: meta }) : null,
    item.link ? el("p", { attrs: { class: "item-meta" } }, [el("a", { attrs: { class: "wording-link", href: item.link, target: "_blank", rel: "noopener noreferrer" }, text: "Read Newton's own wording at Indiana University" })]) : null,
    ...item.citations.map((c) => el("p", { attrs: { class: "item-citation" }, text: `Citation: ${c}` })),
  ]);
}

function listNode(items) {
  const plain = items.filter((i) => i.kind !== "truth");
  return plain.length ? el("ul", { attrs: { class: "lumina-list" } }, plain.map(itemNode)) : null;
}

export function renderModelNode(model) {
  const kids = [];
  if (model.isError) {
    kids.push(el("p", { attrs: { class: "ghost lumina-ghost" }, text: model.items[0].text }));
  } else {
    if (model.openingLine) kids.push(el("p", { attrs: { class: "lumina-opening" }, text: model.openingLine }));
    if (model.heading) kids.push(el("h4", { attrs: { class: "lumina-heading" }, text: model.heading }));
    if (model.intro) kids.push(el("p", { attrs: { class: "lumina-intro" }, text: model.intro }));
    if (model.sections) {
      for (const s of model.sections) {
        const truth = s.items.filter((i) => i.kind === "truth");
        kids.push(
          el("section", { attrs: { class: "lumina-section", "data-section": s.key } }, [
            el("h4", { attrs: { class: "lumina-section-title" }, text: s.title }),
            ...truth.map(truthNode),
            listNode(s.items),
          ]),
        );
      }
    } else {
      for (const t of model.items.filter((i) => i.kind === "truth")) kids.push(truthNode(t));
      kids.push(listNode(model.items));
    }
  }
  const node = el("div", { attrs: { class: "lumina-response", "data-type": model.type } }, kids);
  if (model.animate && !model.isError) node.setAttribute("class", "lumina-response lumina-enter");
  return node;
}

// ---------- the panel ----------

export function createLuminaPanel({ projector, modeStore, tabletData, allowList, reducedMotion = false, requestCompare = () => {} }) {
  let action = "explain";
  let lastPassage = null;
  let notice = null; // a Ghost_Error shown in place of the answer until the next accepted action
  let assetNotice = false;
  let lastKey = null;

  const orb = el("span", { attrs: { class: "lumina-orb", "aria-hidden": "true" } });
  const aboutButton = el("button", {
    attrs: { type: "button", class: "btn lumina-about-btn", "aria-expanded": "false", "aria-controls": "lumina-about", "aria-label": LUMINA_LABELS.about },
    text: "About",
  });
  const aboutBox = el("div", { attrs: { id: "lumina-about", class: "lumina-about", hidden: "" } });
  const about = aboutPanelRenderModel().items[0];
  aboutBox.replaceChildren(el("p", {}, [chip(about.labelText), el("span", { text: ` ${about.text}` })]));
  aboutButton.addEventListener("click", () => {
    const open = aboutBox.hasAttribute("hidden");
    if (open) aboutBox.removeAttribute("hidden");
    else aboutBox.setAttribute("hidden", "");
    aboutButton.setAttribute("aria-expanded", open ? "true" : "false");
  });

  const header = el("div", { attrs: { class: "lumina-head" } }, [
    orb,
    el("h3", { attrs: { class: "lumina-title", id: "lumina-title", tabindex: "-1" }, text: "LUMINA" }),
    el("span", { attrs: { class: "lumina-sub" }, text: "the guide · a mock guide, no network, no AI service" }),
    aboutButton,
  ]);

  const context = el("p", { attrs: { class: "lumina-context" } });
  // Not a live region: the answer can be long. The projector's status line announces a short
  // "Passage N revealed"; LUMINA's name takes focus when the visitor asks her (Ask LUMINA, Jump to LUMINA).
  const body = el("div", { attrs: { class: "lumina-body" } });
  const actionButtons = new Map();
  const actionRow = el(
    "div",
    { attrs: { class: "lumina-actions", role: "group", "aria-label": LUMINA_LABELS.actions, hidden: "" } },
    ACTION_BUTTONS.map((b) => {
      const btn = el("button", { attrs: { type: "button", class: "btn btn-holo lumina-action", "aria-pressed": "false", "aria-label": b.aria }, text: b.text });
      btn.addEventListener("click", () => choose(b.action));
      actionButtons.set(b.action, btn);
      return btn;
    }),
  );

  const element = el("div", { attrs: { class: "lumina" } }, [header, aboutBox, context, body, actionRow]);

  function mode() {
    return modeStore.getMode();
  }

  function choose(next) {
    const state = projector.getState();
    if (next === "compare" && !(state.compare && state.compare.targets.length === 2)) {
      notice = makeGhostError("emptyCompareError");
      action = "compare";
      requestCompare();
    } else {
      notice = null;
      action = next;
    }
    paint(true);
  }

  function idleModel() {
    return { picks: truthNotePassages(tabletData, allowList) };
  }

  function paintIdle() {
    const picks = idleModel().picks;
    const buttons = picks.map((p) => {
      const b = el("button", { attrs: { type: "button", class: "btn btn-holo lumina-pick", "aria-label": LUMINA_LABELS.quickPick(p.number, p.short) } }, [
        el("span", { attrs: { class: "pick-num" }, text: `Passage ${p.number}` }),
        el("span", { attrs: { class: "pick-short" }, text: p.short }),
      ]);
      b.addEventListener("click", () => {
        projector.select(p.number);
        projector.reveal();
      });
      return b;
    });
    body.replaceChildren(
      el("div", { attrs: { class: "lumina-response lumina-idle" } }, [
        el("p", { attrs: { class: "lumina-opening" }, text: IDLE_LINE }),
        picks.length ? el("p", { attrs: { class: "lumina-intro" }, text: IDLE_HINT }) : null,
        picks.length ? el("div", { attrs: { class: "lumina-picks" } }, buttons) : null,
      ]),
    );
  }

  function paint(force = false) {
    const state = projector.getState();
    const m = mode();
    const key = JSON.stringify([state.selectedPassage, state.compare, action, m, notice && notice.type, assetNotice]);
    if (!force && key === lastKey) return;
    lastKey = key;

    const hasPassage = state.selectedPassage !== null;
    if (hasPassage) actionRow.removeAttribute("hidden");
    else actionRow.setAttribute("hidden", "");
    for (const [a, btn] of actionButtons) btn.setAttribute("aria-pressed", a === action ? "true" : "false");
    context.textContent = hasPassage ? `Passage ${state.selectedPassage} of 15` : "";

    let response = null;
    if (assetNotice) response = makeGhostError("offlineAssetError");
    else if (notice) response = notice;
    else response = composeResponse({ tabletData, allowList, state, action, mode: m });
    if (!response) return paintIdle();
    body.replaceChildren(renderModelNode(toRenderModel(response, { reducedMotion })));
  }

  function onState(state) {
    if (state.status === "select-rejected") {
      notice = makeGhostError("unknownPassageError");
    } else if (state.status === "compare-incomplete") {
      notice = makeGhostError("emptyCompareError");
    } else {
      // An accepted action clears any ghost notice. A new passage starts again at Explain;
      // a finished comparison switches the guide to Compare.
      notice = null;
      if (state.selectedPassage !== lastPassage) {
        lastPassage = state.selectedPassage;
        action = "explain";
      }
      const compared = state.lastAction === "compare" && state.view === "compare";
      if (compared) action = "compare";
      if (state.lastAction === "select" || compared) assetNotice = false;
    }
    paint(state.status !== "ok");
  }

  function setAssetUnavailable() {
    assetNotice = true;
    paint(true);
  }

  paint(true);
  const unsubscribe = projector.subscribe(onState);
  return { element, refresh: () => paint(true), setAssetUnavailable, getAction: () => action, destroy: unsubscribe };
}
