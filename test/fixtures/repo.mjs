import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const readRepoFile = (rel) => fs.readFileSync(path.join(REPO, rel), "utf8");
export const realAllowList = () => JSON.parse(readRepoFile("data/rights-allowlist.json"));
export const realTablet = () => JSON.parse(readRepoFile("data/tablet.json"));

export function runNode(script, args = [], { cwd = REPO, input } = {}) {
  return spawnSync(process.execPath, [path.join(REPO, script), ...args], { cwd, input, encoding: "utf8" });
}
