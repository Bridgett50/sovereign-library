// Temp-directory workspace for Write_Guard tests: allow-list, tablet and stand-in assets.
import { genFileset } from "./gen-tablet.mjs";
import { clearDir, writeFiles } from "./tmp.mjs";

export function writeFixture(root, rng, opts) {
  clearDir(root);
  const base = genFileset(rng, opts);
  writeFiles(root, base.files);
  return base;
}

export const payload = (p, text) => JSON.stringify({ tool_name: "fs_write", tool_input: { path: p, text } });
