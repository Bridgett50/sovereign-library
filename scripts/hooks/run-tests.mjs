// Test_Hook: runs `node --test`, passes its output through unchanged and exits with
// the same status. Writes no file. Used by PostToolUse and PostFileSave hooks.

import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = spawnSync(process.execPath, ["--test"], { stdio: "inherit", cwd: process.cwd() });
    process.exit(typeof result.status === "number" ? result.status : 1);
  } catch (err) {
    process.stderr.write(`run-tests failed: ${err.stack ?? err}\n`);
    process.exit(1);
  }
}
