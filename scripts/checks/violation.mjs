import { GHOST_ERROR } from "../../src/shared/ghost-messages.mjs";

export { GHOST_ERROR };

export function makeViolation({ rule, file, location, message }) {
  return { rule: String(rule), file: String(file), location: String(location ?? ""), message: String(message) };
}

const oneLine = (s) => String(s).replace(/\s*[\r\n]+\s*/g, " ");

// Ghost_Error first, then one detail line per Violation. Empty string when there are none.
export function formatReport(violations) {
  if (!violations.length) return "";
  const lines = [GHOST_ERROR];
  for (const v of violations) {
    lines.push(`${oneLine(v.file)}: ${oneLine(v.location)}: ${oneLine(v.message)}`);
  }
  return lines.join("\n") + "\n";
}
