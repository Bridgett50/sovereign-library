# Tech

- Static site: plain HTML, CSS, vanilla JavaScript (ES modules). No framework, no build step, no CDN, no
  external fonts or trackers (system serif stacks only, e.g. "Iowan Old Style", Palatino, Georgia).
- Data in `data/tablet.json` (generated from research/sources.md). Assets in `assets/`.
- Tests: Node's built-in test runner (`node --test`), zero dependencies. Cover data integrity, rights
  allow-list validation, LUMINA response composition (labels present, no unlabelled interpretation), and
  projector state logic (select/reveal/enlarge/compare).
- `scripts/validate.mjs`: validates data + assets against `data/rights-allowlist.json`; exits 2 with LUMINA's
  ghost error on any violation. Used by tests and by the Kiro hook.
- Must run by opening index.html via any static server (`npx serve` not required: `python3 -m http.server`).
- Security: no secrets, no eval, no innerHTML with untrusted strings (data is trusted, still escape), strict CSP
  meta tag, no third-party requests.
- Accessibility and mobile are requirements, not polish.
