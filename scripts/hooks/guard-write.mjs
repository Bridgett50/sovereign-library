// Write_Guard: PreToolUse hook. Reads the hook payload (JSON) on stdin and checks a
// proposed write to data/ or assets/ against the rights allow-list BEFORE it reaches disk.
//   exit 0 = allow (nothing printed)   exit 2 = deny (Ghost_Error + detail lines on stderr)
//   exit 1 = could not read the payload (diagnostic on stderr; does not block)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createFsSource, createOverlaySource } from "../checks/file-source.mjs";
import { runAllChecks, buildContext } from "../checks/index.mjs";
import { checkAllowList } from "../checks/allow-list.mjs";
import { assetPathProblem, normalizeAssetPath } from "../checks/assets.mjs";
import { formatReport, makeViolation } from "../checks/violation.mjs";

const TABLET = "data/tablet.json";
const ALLOW = "data/rights-allowlist.json";

const allow = { exitCode: 0, stderr: "" };

// Resolve a tool path to a root-relative POSIX path, following ".." and symlinks.
// Returns null when the resolved location is outside the root.
export function resolveInsideRoot(rootDir, target) {
  const root = fs.realpathSync(path.resolve(rootDir));
  let abs = path.resolve(root, target);
  // Resolve symlinks on the deepest existing ancestor, then re-attach the rest.
  const rest = [];
  let probe = abs;
  for (;;) {
    try {
      probe = fs.realpathSync(probe);
      break;
    } catch {
      const up = path.dirname(probe);
      if (up === probe) break;
      rest.unshift(path.basename(probe));
      probe = up;
    }
  }
  abs = path.join(probe, ...rest);
  const rel = path.relative(root, abs);
  if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return rel.split(path.sep).join("/");
}

function deny(violations) {
  return { exitCode: 2, stderr: formatReport(violations) };
}

export function decide(payloadJsonText, rootDir) {
  let payload;
  if (typeof payloadJsonText !== "string" || payloadJsonText.trim() === "") {
    return { exitCode: 1, stderr: "guard-write: empty stdin, expected a JSON hook payload\n" };
  }
  try {
    payload = JSON.parse(payloadJsonText);
  } catch (err) {
    return { exitCode: 1, stderr: `guard-write: stdin is not valid JSON (${err.message})\n` };
  }
  const input = payload !== null && typeof payload === "object" ? payload.tool_input : undefined;
  const target = input !== null && typeof input === "object" ? input.path : undefined;
  if (typeof target !== "string" || target === "" || target.includes("\0")) return allow;

  const rel = resolveInsideRoot(rootDir, target);
  if (rel === null) return allow;
  const proposed = typeof input.text === "string" ? input.text : "";
  const base = createFsSource(rootDir);

  if (rel === TABLET) {
    const overlay = createOverlaySource(base, new Map([[TABLET, proposed]]));
    // Assumption 7: the images[] entry is added before its file, so a file that
    // is not on disk yet is not a reason to refuse the tablet.json write.
    const found = runAllChecks(overlay).filter((v) => v.rule !== "assets.missing-file");
    return found.length ? deny(found) : allow;
  }
  if (rel === ALLOW) {
    const overlay = createOverlaySource(base, new Map([[ALLOW, proposed]]));
    const found = checkAllowList(overlay, buildContext(overlay));
    return found.length ? deny(found) : allow;
  }
  if (rel.startsWith("assets/")) {
    const ctx = buildContext(base);
    const entry = ctx.tabletData.images.find(
      (img) => img && typeof img.file === "string" && assetPathProblem(img.file) === null && normalizeAssetPath(img.file) === rel,
    );
    const where = `assets path ${rel}`;
    if (!entry) {
      return deny([makeViolation({ rule: "hook.asset-unmapped", file: rel, location: where, message: "no images[] entry in data/tablet.json names this file" })]);
    }
    if (typeof entry.sourceId !== "string" || !ctx.allowIds.has(entry.sourceId)) {
      return deny([makeViolation({ rule: "hook.asset-source", file: rel, location: where, message: `image ${entry.id}: sourceId ${JSON.stringify(entry.sourceId)} is not on the allow-list` })]);
    }
    return allow;
  }
  return allow;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    let stdin = "";
    try {
      stdin = fs.readFileSync(0, "utf8");
    } catch {
      stdin = "";
    }
    const { exitCode, stderr } = decide(stdin, process.cwd());
    if (stderr) process.stderr.write(stderr);
    process.exit(exitCode);
  } catch (err) {
    process.stderr.write(`guard-write failed: ${err.stack ?? err}\n`);
    process.exit(1);
  }
}
