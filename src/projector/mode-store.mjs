// Everyday / Deep-study preference. Storage is injected (localStorage in the page,
// an in-memory fake in tests). A storage that throws (private mode) falls back to memory.

export const MODES = Object.freeze(["everyday", "deep"]);
export const DEFAULT_MODE = "everyday";
export const STORAGE_KEY = "sovereign-library:mode";

export function createModeStore(storage) {
  let memory = null;

  function read() {
    try {
      const v = storage ? storage.getItem(STORAGE_KEY) : null;
      if (MODES.includes(v)) return v;
    } catch {
      // fall through to memory
    }
    return MODES.includes(memory) ? memory : DEFAULT_MODE;
  }

  function setMode(mode) {
    if (!MODES.includes(mode)) return read();
    memory = mode;
    try {
      if (storage) storage.setItem(STORAGE_KEY, mode);
    } catch {
      // memory keeps the choice for this visit
    }
    return mode;
  }

  return { getMode: read, setMode };
}
