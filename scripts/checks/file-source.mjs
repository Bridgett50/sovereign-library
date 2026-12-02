// FileSource: the only way checks touch files. Offline, confined to a root directory.
//   readFile(rel) -> string | null      (null when the file does not exist)
//   exists(rel) -> boolean
//   isDirectory(rel) -> boolean
//   listDir(rel) -> string[]            (sorted entry names)
//   isSymlink(rel) -> boolean           (lstat on the entry itself)
// Paths are POSIX-style and relative to the root. A path that escapes the root,
// by "..", an absolute path, or a symlink, throws an Error with code "ESCAPE".

import fs from "node:fs";
import path from "node:path";

function inside(child, parent) {
  const rel = path.relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function escapeError(rel) {
  const err = new Error(`path escapes the root: ${rel}`);
  err.code = "ESCAPE";
  return err;
}

export function createFsSource(rootDir) {
  const root = fs.realpathSync(path.resolve(rootDir));

  // Resolve rel to an absolute path inside root. Symlinks in parent directories are
  // followed and must stay inside root. The final component is not followed here.
  function confine(rel) {
    if (typeof rel !== "string" || rel.includes("\0")) throw escapeError(String(rel));
    const abs = path.resolve(root, rel);
    if (!inside(abs, root)) throw escapeError(rel);
    let probe = path.dirname(abs);
    for (;;) {
      try {
        if (!inside(fs.realpathSync(probe), root)) throw escapeError(rel);
        break;
      } catch (err) {
        if (err.code === "ESCAPE") throw err;
        const up = path.dirname(probe);
        if (up === probe) break;
        probe = up;
      }
    }
    return abs;
  }

  // Like confine, and also follows a final symlink, which must stay inside root.
  function confineFollow(rel) {
    const abs = confine(rel);
    try {
      if (!inside(fs.realpathSync(abs), root)) throw escapeError(rel);
    } catch (err) {
      if (err.code === "ESCAPE") throw err;
    }
    return abs;
  }

  return {
    root,
    resolve: confine,
    readFile(rel) {
      const abs = confineFollow(rel);
      try {
        return fs.readFileSync(abs, "utf8");
      } catch (err) {
        if (err.code === "ENOENT" || err.code === "EISDIR" || err.code === "ENOTDIR") return null;
        throw err;
      }
    },
    exists(rel) {
      const abs = confineFollow(rel);
      return fs.existsSync(abs);
    },
    isDirectory(rel) {
      const abs = confineFollow(rel);
      try {
        return fs.statSync(abs).isDirectory();
      } catch {
        return false;
      }
    },
    listDir(rel) {
      const abs = confineFollow(rel);
      try {
        return fs.readdirSync(abs).sort();
      } catch {
        return [];
      }
    },
    isSymlink(rel) {
      const abs = confine(rel);
      try {
        return fs.lstatSync(abs).isSymbolicLink();
      } catch {
        return false;
      }
    },
  };
}

function norm(rel) {
  return path.posix.normalize(String(rel).replace(/\\/g, "/")).replace(/^\.\//, "");
}

// overrides: Map<relPath, string | null>. A null override means the file is deleted.
export function createOverlaySource(base, overrides) {
  const map = new Map([...overrides].map(([k, v]) => [norm(k), v]));
  const overlayChildren = (rel) => {
    const prefix = norm(rel) === "." ? "" : norm(rel) + "/";
    const names = new Map();
    for (const [key, value] of map) {
      if (!key.startsWith(prefix)) continue;
      const name = key.slice(prefix.length).split("/")[0];
      if (name) names.set(name, value === null && !key.slice(prefix.length).includes("/") ? null : true);
    }
    return names;
  };
  return {
    root: base.root,
    resolve: (rel) => base.resolve(rel),
    readFile(rel) {
      const key = norm(rel);
      if (map.has(key)) return map.get(key);
      return base.readFile(rel);
    },
    exists(rel) {
      const key = norm(rel);
      if (map.has(key)) return map.get(key) !== null;
      return base.exists(rel);
    },
    isDirectory(rel) {
      if ([...overlayChildren(rel)].some(([, v]) => v === true)) return true;
      return base.isDirectory(rel);
    },
    listDir(rel) {
      const names = new Set(base.listDir(rel));
      for (const [name, state] of overlayChildren(rel)) {
        if (state === null) names.delete(name);
        else names.add(name);
      }
      return [...names].sort();
    },
    isSymlink(rel) {
      const key = norm(rel);
      if (map.has(key)) return false;
      return base.isSymlink(rel);
    },
  };
}
