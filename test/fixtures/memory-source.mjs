// In-memory FileSource for fast property tests. files: { "rel/path": "content" }.
export function memorySource(files, { symlinks = [] } = {}) {
  const map = new Map(Object.entries(files));
  const links = new Set(symlinks);
  const dirs = new Set([""]);
  for (const key of [...map.keys(), ...links]) {
    const parts = key.split("/");
    for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join("/"));
  }
  const clean = (rel) => String(rel).replace(/^\.\//, "").replace(/\/+$/, "");
  return {
    root: "/memory",
    resolve: (rel) => "/memory/" + clean(rel),
    readFile: (rel) => (map.has(clean(rel)) ? map.get(clean(rel)) : null),
    exists: (rel) => map.has(clean(rel)) || dirs.has(clean(rel)) || links.has(clean(rel)),
    isDirectory: (rel) => dirs.has(clean(rel)),
    isSymlink: (rel) => links.has(clean(rel)),
    listDir(rel) {
      const prefix = clean(rel) === "" ? "" : clean(rel) + "/";
      const names = new Set();
      for (const key of [...map.keys(), ...links]) {
        if (key.startsWith(prefix)) names.add(key.slice(prefix.length).split("/")[0]);
      }
      return [...names].sort();
    },
  };
}
