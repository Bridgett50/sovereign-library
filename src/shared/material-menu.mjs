// The left menu (Papyrus / Parchment / Scroll). Only the papyrus is on this first shelf, so choosing another
// material says so plainly instead of showing anything made up. No content changes, no network.
export const MATERIAL_NOTES = Object.freeze({
  parchment: "Parchment is coming to the shelf. This first shelf has the papyrus only.",
  scroll: "Scroll is coming to the shelf. This first shelf has the papyrus only.",
});

export function wireMaterialMenu(root) {
  if (!root) return null;
  const note = root.querySelector(".menu-note");
  const items = [...root.querySelectorAll("button[data-material]")];
  function choose(material) {
    const text = MATERIAL_NOTES[material] ?? "";
    if (note) {
      note.textContent = text;
      note.hidden = text === "";
    }
    // The papyrus stays the active sheet; another choice only shows the note.
    for (const b of items) b.setAttribute("aria-pressed", String(b.dataset.material === "papyrus"));
    for (const b of items) b.toggleAttribute("data-asked", b.dataset.material === material && material !== "papyrus");
  }
  root.addEventListener("click", (event) => {
    const button = event.target?.closest?.("button[data-material]");
    if (button && root.contains(button)) choose(button.dataset.material);
  });
  return { choose };
}
