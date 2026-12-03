// Data_Builder: research/sources.md -> data/tablet.json
// Offline and deterministic. Facts come only from research/sources.md; the
// image entries are the one hand-authored constant (see IMAGES below).
//
// CLI: node scripts/build-data.mjs [rootDir]   (rootDir defaults to the cwd)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const EXPECTED_PASSAGES = 15;
export const LAYER_KEYS = ["latin1541", "newtonNote", "modern"];
export const LAYER_SOURCE = {
  latin1541: "petreius-1541",
  newtonNote: "newton-keynes-28", // our own summary of the manuscript; none of the Indiana transcription is stored
  modern: "original-2026",
};
export const MODERN_LOCATOR = "this project, 2026";

// Where a reader can see Newton's own wording: the matching folio on the Indiana page (we link, we do not copy).
// The page address lives in research/sources.md on a "Newton page:" line; the folio comes from each passage's locator
// ("f. 2r" -> "#f2r").
const NEWTON_PAGE_LINE = /^Newton page: (\S+)\s*$/;
export function newtonLink(page, locator) {
  return `${page}#f${String(locator).replace(/^f\.\s*/, "").replace(/\s+/g, "")}`;
}

// Layer bullet line shapes in research/sources.md. Group 1 = locator parenthetical
// (when present), group 2 = text after the first "): ".
const LAYER_LINES = {
  latin1541: /^- Latin \(petreius-1541(?:, ([^),]+)[^)]*)?\): (.*)$/,
  newtonNote: /^- Newton's manuscript \(newton-keynes-28, ([^),]+)[^)]*\): (.*)$/,
  modern: /^- Modern rendering \(original-2026\): (.*)$/,
};

// Optional per-passage lines written for this project (original-2026). A passage
// without them still builds; when present they become plainSense and a
// passage-specific Interpretation note.
const PLAIN_SENSE_LINE = /^- Plain sense \(original-2026\): (.*)$/;
const PASSAGE_INTERPRETATION_LINE = /^- Interpretation \(original-2026\): (.*)$/;

// Hand-authored, approximate location of each passage on the 1541 page image
// (assets/sources/tabula-smaragdina-petreius-1541.jpg), in percent of the image
// width/height. The printed page has no passage breaks, so each box covers the
// printed lines on which the passage starts and ends. Always shown as approximate.
export const SOURCE_REGIONS = {
  1: [29, 31.0, 66, 7.0],
  2: [4, 34.5, 91, 13.3],
  3: [4, 44.3, 91, 6.8],
  4: [4, 47.7, 91, 7.0],
  5: [4, 51.2, 91, 6.9],
  6: [4, 54.6, 91, 7.0],
  7: [4, 58.1, 91, 6.8],
  8: [4, 61.4, 91, 6.8],
  9: [4, 64.8, 91, 7.0],
  10: [4, 68.3, 91, 10.3],
  11: [4, 75.1, 91, 10.3],
  12: [4, 81.8, 91, 3.5],
  13: [4, 81.8, 91, 7.0],
  14: [4, 85.3, 91, 10.3],
  15: [4, 92.2, 91, 3.5],
};

function sourceRegion(n) {
  const box = SOURCE_REGIONS[n];
  if (!box) return null;
  const [xPct, yPct, widthPct, heightPct] = box;
  return { imageId: "petreius-page-363", sourceId: "petreius-1541", approximate: true, xPct, yPct, widthPct, heightPct };
}

// Credit line and note for the four decorative concept-art images (research/sources.md,
// "Decorative art (not a witness)"). They reach the page only through data/tablet.json.
export const CONCEPT_ART_CREDIT = "Concept art generated with ChatGPT for Loving Grace Technologies.";
export const CONCEPT_ART_NOTE = "The papyrus-room look is decorative concept art, not a historical image or a manuscript.";
const CONCEPT_ART_RIGHTS = "Owner-created concept art, decorative only; not historical evidence and not a manuscript";

// Hand-authored once, emitted unchanged on every run. All wording comes from
// research/sources.md and .kiro/steering/rights-allowlist.md.
export const IMAGES = [
  {
    id: "petreius-page-363",
    file: "assets/sources/tabula-smaragdina-petreius-1541.jpg",
    title: "Tabula Smaragdina, De Alchemia (Nuremberg: Johannes Petreius, 1541), p. 363",
    sourceId: "petreius-1541",
    credit: "Wikimedia Commons, marked Public domain, source e-rara (the Commons page does not name the holding library)",
    rightsStatus: "Public domain",
    role: "source-page",
    extraCaption:
      "The foot of the page carries the signature \"Z\" and the catchword \"Hortula=\", the first word of the text that follows. This shelf stops at the end of the tablet.",
  },
  {
    id: "khunrath-engraving-1609",
    file: "assets/sources/khunrath-amphitheatrum-1609.jpg",
    title: "Engraving of the Emerald Tablet, Heinrich Khunrath, Amphitheatrum sapientiae aeternae (1609)",
    sourceId: "khunrath-1609",
    credit: "Typ 620.09.482, Houghton Library, Harvard University (via Wikimedia Commons)",
    rightsStatus: "Public domain in the United States (per Houghton Library, via Wikimedia Commons)",
    role: "context",
    extraCaption: "Context image only. The engraving is from Houghton Library.",
  },
  ...[
    ["concept-bg-chamber", "assets/art/bg-chamber.webp", "Limestone reading room background (decorative concept art)"],
    ["concept-brass-projector", "assets/art/brass-projector.webp", "Brass magic-lantern projector (decorative concept art)"],
    ["concept-lantern-beam", "assets/art/lantern-beam.webp", "Lantern beam haze (decorative concept art)"],
    ["concept-papyrus-sheet", "assets/art/papyrus-sheet.webp", "Weathered papyrus fragment with torn edges and faint ghost cursive (illustrative facsimile, decorative concept art)"],
    ["concept-papyrus-tall", "assets/art/papyrus-tall.webp", "Weathered papyrus fragment, tall cut for phones (illustrative facsimile, decorative concept art)"],
  ].map(([id, file, title]) => ({
    id,
    file,
    title,
    sourceId: "concept-art-chatgpt-2026",
    credit: CONCEPT_ART_CREDIT,
    rightsStatus: CONCEPT_ART_RIGHTS,
    role: "decorative-art",
    extraCaption: CONCEPT_ART_NOTE,
  })),
];

// Verified-difference items that are Documented facts about the witnesses.
// All other items are differences between the provided texts (Translation note).
const DOCUMENTED_ITEMS = new Set([9]);

export class BuildError extends Error {
  constructor(problems) {
    super(problems.join("\n"));
    this.name = "BuildError";
    this.problems = problems;
  }
}

function stripEmphasis(s) {
  return s.replace(/\*+/g, "").trim();
}

function splitLines(md) {
  return String(md).split(/\r?\n/);
}

// Lines of the section that starts at a "## <prefix>" heading, up to the next "## ".
function sectionLines(lines, headingPrefix) {
  const start = lines.findIndex((l) => l.startsWith("## " + headingPrefix));
  if (start === -1) return [];
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^## /.test(lines[i])) break;
    out.push(lines[i]);
  }
  return out;
}

// Join a list item with its indented continuation lines into one line.
function collectItems(lines, startRe) {
  const items = [];
  for (const line of lines) {
    const m = startRe.exec(line);
    if (m) {
      items.push({ match: m, text: m[m.length - 1].trim() });
    } else if (items.length && /^\s+\S/.test(line)) {
      items[items.length - 1].text += " " + line.trim();
    }
  }
  return items;
}

function findPetreiusLocator(lines) {
  const wit = sectionLines(lines, "Witnesses");
  const items = collectItems(wit, /^- \*\*petreius-1541\*\*(.*)$/);
  if (!items.length) return null;
  const m = /\bp\. \d+/.exec(items[0].text);
  return m ? m[0] : null;
}

export function parseSourcesDoc(markdownText, { expectedPassages } = {}) {
  const lines = splitLines(markdownText);
  const problems = [];

  // Split into passage sections.
  const sections = new Map();
  let current = null;
  for (const line of lines) {
    const h = /^### Passage (\d+)\s*$/.exec(line);
    if (h) {
      current = Number(h[1]);
      if (!sections.has(current)) sections.set(current, []);
      continue;
    }
    if (/^#{1,3} /.test(line)) {
      current = null;
      continue;
    }
    if (current !== null) sections.get(current).push(line);
  }

  const found = [...sections.keys()];
  const total = expectedPassages ?? (found.length ? Math.max(...found) : 0);
  const petreiusLocator = findPetreiusLocator(lines);
  const pageLine = lines.map((l) => NEWTON_PAGE_LINE.exec(l)).find(Boolean);
  const newtonPage = pageLine ? pageLine[1] : null;
  if (!newtonPage) problems.push('Missing the "Newton page:" line in research/sources.md (the address the Newton notes link to)');

  const passages = [];
  for (let n = 1; n <= total; n++) {
    const body = sections.get(n);
    if (!body) {
      problems.push(`Missing passage ${n}: no "### Passage ${n}" section in research/sources.md`);
      continue;
    }
    const layers = {};
    for (const key of LAYER_KEYS) {
      let hit = null;
      for (const line of body) {
        const m = LAYER_LINES[key].exec(line);
        if (m) {
          hit = m;
          break;
        }
      }
      const text = hit ? hit[hit.length - 1] : "";
      if (!hit || text.trim() === "") {
        problems.push(`Missing layer ${key} in passage ${n}`);
        continue;
      }
      let locator;
      if (key === "modern") locator = MODERN_LOCATOR;
      else if (key === "latin1541") locator = hit[1] ?? petreiusLocator;
      else locator = hit[1];
      if (!locator) {
        problems.push(`Missing locator for layer ${key} in passage ${n}`);
        continue;
      }
      layers[key] = { text, locator: locator.trim() };
    }
    const optional = (re) => {
      for (const line of body) {
        const m = re.exec(line);
        if (m && m[1].trim() !== "") return m[1].trim();
      }
      return null;
    };
    passages.push({
      number: n,
      layers,
      plainSense: optional(PLAIN_SENSE_LINE),
      interpretation: optional(PASSAGE_INTERPRETATION_LINE),
    });
  }

  // Verified differences.
  const differences = [];
  const diffItems = collectItems(
    sectionLines(lines, "Verified differences"),
    /^(\d+)\. (.*)$/,
  );
  for (const it of diffItems) {
    const item = Number(it.match[1]);
    let text = it.text;
    let passage;
    const pre = /^Passage (\d+): (.*)$/.exec(text);
    if (pre) {
      passage = Number(pre[1]);
      text = pre[2];
    } else {
      const mention = /passage (\d+)/i.exec(text);
      if (mention) passage = Number(mention[1]);
    }
    if (passage === undefined) {
      problems.push(`Verified difference ${item} names no passage, so it cannot be attached`);
      continue;
    }
    differences.push({ item, passage, text: stripEmphasis(text) });
  }

  // Interpretations.
  const interpretations = collectItems(
    sectionLines(lines, "Interpretations the app may offer"),
    /^- (.*)$/,
  ).map((it) => {
    const m = /^([^(:]*?)\s*\(passages ([\d, ]+)\):\s*(.*)$/.exec(stripEmphasis(it.text));
    if (!m) return { text: stripEmphasis(it.text), passages: null };
    return { text: `${m[1]}: ${m[3]}`, passages: m[2].split(",").map((s) => Number(s.trim())) };
  });

  if (problems.length) throw new BuildError(problems);
  return { passages, differences, interpretations, newtonPage };
}

function interpretationKey(text, index) {
  if (/^Alchemical/i.test(text)) return "alch";
  if (/^Cosmological/i.test(text)) return "cosmo";
  if (/^(Psychological|Contemplative)/i.test(text)) return "psych";
  return `n${index + 1}`;
}

function differenceSourceIds(text) {
  // Both Latin witnesses are cited when the item mentions 1541, "both" or "either witness".
  const petreius = /1541|\bboth\b|either witness/i.test(text);
  return petreius ? ["petreius-1541", "newton-keynes-28"] : ["newton-keynes-28"];
}

export function buildTabletData(parsed) {
  const passages = parsed.passages.map((p) => {
    const layers = {};
    for (const key of LAYER_KEYS) {
      layers[key] = {
        text: p.layers[key].text,
        sourceId: LAYER_SOURCE[key],
        locator: p.layers[key].locator,
      };
      if (key === "newtonNote") layers[key].link = newtonLink(parsed.newtonPage, p.layers[key].locator);
    }
    const notes = [];
    for (const d of parsed.differences.filter((x) => x.passage === p.number)) {
      const documented = DOCUMENTED_ITEMS.has(d.item);
      notes.push({
        id: `p${p.number}-${documented ? "doc" : "tn"}-${d.item}`,
        kind: documented ? "Documented" : "Translation note",
        text: d.text,
        sourceIds: differenceSourceIds(d.text),
      });
    }
    if (p.interpretation) {
      notes.push({
        id: `p${p.number}-interp-passage`,
        kind: "Interpretation",
        text: p.interpretation,
        sourceIds: ["original-2026"],
      });
    }
    parsed.interpretations.forEach((it, i) => {
      if (it.passages && !it.passages.includes(p.number)) return;
      const key = interpretationKey(it.text, i);
      const note = {
        id: `p${p.number}-interp-${key}`,
        kind: "Interpretation",
        text: it.text,
        sourceIds: ["original-2026"],
      };
      if (key === "psych") note.isModernReading = true;
      notes.push(note);
    });
    const out = { number: p.number, layers };
    if (p.plainSense) {
      out.plainSense = { text: p.plainSense, sourceId: "original-2026", locator: MODERN_LOCATOR };
    }
    out.notes = notes;
    const region = sourceRegion(p.number);
    if (region) out.sourceRegion = region;
    return out;
  });
  return {
    version: 1,
    passages,
    images: IMAGES.map((img) => ({ ...img })),
  };
}

export function serialize(data) {
  return JSON.stringify(data, null, 2) + "\n";
}

// Reads rootDir/research/sources.md, writes rootDir/data/tablet.json (temp file + rename).
export function runBuild(rootDir, { expectedPassages = EXPECTED_PASSAGES } = {}) {
  const srcPath = path.join(rootDir, "research", "sources.md");
  let md;
  try {
    md = fs.readFileSync(srcPath, "utf8");
  } catch (err) {
    return { exitCode: 2, stderr: `Cannot read research/sources.md: ${err.message}\n` };
  }
  let data;
  try {
    data = buildTabletData(parseSourcesDoc(md, { expectedPassages }));
  } catch (err) {
    if (err instanceof BuildError) {
      return { exitCode: 2, stderr: err.problems.join("\n") + "\n" };
    }
    throw err;
  }
  const outDir = path.join(rootDir, "data");
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "tablet.json");
  const tmp = path.join(outDir, `.tablet.json.${process.pid}.tmp`);
  try {
    fs.writeFileSync(tmp, serialize(data));
    fs.renameSync(tmp, out);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
  return { exitCode: 0, stderr: "" };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = path.resolve(process.argv[2] ?? process.cwd());
    const { exitCode, stderr } = runBuild(root);
    if (stderr) process.stderr.write(stderr);
    if (exitCode === 0) process.stdout.write("Wrote data/tablet.json\n");
    process.exit(exitCode);
  } catch (err) {
    process.stderr.write(`build-data failed: ${err.stack ?? err}\n`);
    process.exit(1);
  }
}
