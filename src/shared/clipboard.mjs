// copyText: writes text to the clipboard through win.navigator. Always resolves { ok }, never rejects.
// Callers show a read-only, pre-selected field when ok is false (missing API, blocked, insecure page).

export async function copyText(win, text) {
  try {
    const clipboard = win && win.navigator ? win.navigator.clipboard : null;
    if (!clipboard || typeof clipboard.writeText !== "function") return { ok: false };
    await clipboard.writeText(text);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
