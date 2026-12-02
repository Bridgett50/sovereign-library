// Validator. Checks data/ and assets/ against the rights allow-list.
//   node scripts/validate.mjs [rootDir]   exit 0 = clean, exit 2 = violations (Ghost_Error first)
// Also exports validate(rootDir) -> Violation[] for tests and hooks. Offline.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { createFsSource } from "./checks/file-source.mjs";
import { runAllChecks } from "./checks/index.mjs";
import { formatReport, makeViolation } from "./checks/violation.mjs";

export { runAllChecks, formatReport };

export function validate(rootDir) {
  let source;
  try {
    source = createFsSource(rootDir);
  } catch (err) {
    return [makeViolation({ rule: "root.unreadable", file: String(rootDir), location: "root", message: err.message })];
  }
  return runAllChecks(source);
}

export const SUCCESS_MESSAGE = "The shelf is clean: allow-list, data and assets all check out.";

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] ?? process.cwd());
  const violations = validate(root);
  if (violations.length === 0) {
    process.stdout.write(SUCCESS_MESSAGE + "\n");
    process.exit(0);
  }
  process.stderr.write(formatReport(violations));
  process.exit(2);
}
