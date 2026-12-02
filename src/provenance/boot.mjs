// Page entry point. CSP forbids inline scripts, so index.html loads this module.
import { mountProvenance } from "./mount.mjs";

mountProvenance({
  provenanceHost: document.getElementById("provenance-host"),
  creditsButton: document.getElementById("credits-button"),
  tabletUrl: "data/tablet.json",
  allowListUrl: "data/rights-allowlist.json",
});
