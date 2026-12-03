// Rights rule: none of the Indiana University (The Chymistry of Isaac Newton) transcription of Keynes MS 28 may be
// stored in this repo's live data, research file, page or source code. That edition is offered for non-commercial,
// personal or research use only, so the app summarises in its own words and links out.
// The list below holds distinctive whole-line fragments of that transcription (English and Latin copy), lower case,
// "&" written as "and". Single words and short quotations of a difference ("mediation", "perfectionis") are fine;
// whole lines are not. If one of these fragments turns up anywhere scanned, the shelf is not clean.

import { makeViolation } from "./violation.mjs";

export const INDIANA_PHRASES = Object.freeze([
  // Newton's English (f. 2r-v)
  "tis true without lying",
  "which is below is like that which is above",
  "to do the miracles of one only thing",
  "arose from one by the mediation of one",
  "all things have their birth from this one thing",
  "the sun is its father, the moon its mother",
  "hath carried it in its belly",
  "the earth is its nourse",
  "the father of all perfection in the whole world is here",
  "its force or power is entire",
  "separate thou the earth from the fire",
  "from the gross sweetly with great indoustry",
  "receives the force of things superior",
  "you shall have the glory of the whole world",
  "all obscurity shall fly from you",
  "its force is above all force",
  "vanquishes every subtile thing",
  "so was the world created",
  "admirable adaptations whereof",
  "i am called hermes trismegist, having the three parts",
  "of the operation of the sun is accomplished",
  // Newton's Latin copy (f. 6r)
  "verum est sine mendacio, certum",
  "quod est inferius est sicut id quod est superius",
  "meditatione et consilio unius: ita",
  "pater ejus est sol",
  "portavit illum ventus in ventre suo",
  "pater omnis perfectionis totius mundi est hic",
  "vis ejus est integra",
  "suaviter magno cum ingenio",
  "haec est enim totius fortitudinis fortitudo fortis",
  "hinc erunt adaptiones mirabiles",
  "completum est quod dixi de opere solari",
]);

export const INDIANA_SCAN = Object.freeze({
  files: ["data/tablet.json", "index.html", "README.md", "BUILD-REPORT.md"],
  dirs: ["src", "research", ".kiro", "docs/demo"],
});

const norm = (s) => String(s).toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ");

function listFiles(fileSource, dir) {
  const out = [];
  for (const name of fileSource.listDir(dir)) {
    const rel = `${dir}/${name}`;
    if (fileSource.isDirectory(rel)) out.push(...listFiles(fileSource, rel));
    else out.push(rel);
  }
  return out;
}

export function indianaHits(text) {
  const hay = norm(text);
  return INDIANA_PHRASES.filter((p) => hay.includes(norm(p)));
}

export function checkIndianaText(fileSource) {
  const out = [];
  const files = [...INDIANA_SCAN.files];
  for (const d of INDIANA_SCAN.dirs) files.push(...listFiles(fileSource, d));
  for (const rel of files) {
    const text = fileSource.readFile(rel);
    if (text === null) continue;
    for (const hit of indianaHits(text)) {
      out.push(
        makeViolation({
          rule: "rights.indiana-transcription",
          file: rel,
          location: "text",
          message: `contains a line of the Indiana University transcription of Keynes MS 28 ("${hit}"). Summarise it in our own words and link to the Indiana page instead.`,
        }),
      );
    }
  }
  return out;
}
