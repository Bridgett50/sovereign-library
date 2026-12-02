// Requirement 9: assets/ and images[].file correspond one to one, and stay inside assets/.

import path from "node:path";
import { makeViolation } from "./violation.mjs";
import { TABLET_FILE } from "./tablet-schema.mjs";

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

// Returns a problem string when the image file path is unsafe, else null.
export function assetPathProblem(file) {
  if (typeof file !== "string" || file === "") return "file path is missing";
  if (file.includes("\0")) return "file path contains a NUL byte";
  if (file.startsWith("/") || file.startsWith("\\") || /^[A-Za-z]:/.test(file)) return "file path is absolute";
  const segments = file.split(/[\\/]+/);
  if (segments.includes("..")) return 'file path contains a ".." segment';
  const clean = path.posix.normalize(file.replace(/\\/g, "/"));
  if (!clean.startsWith("assets/") || clean === "assets/") return "file path is outside assets/";
  return null;
}

export function normalizeAssetPath(file) {
  return path.posix.normalize(file.replace(/\\/g, "/"));
}

export function checkAssets(fileSource, context) {
  const out = [];
  const add = (rule, file, location, message) =>
    out.push(makeViolation({ rule: `assets.${rule}`, file, location, message }));
  const images = context.tabletData.images;

  const mapped = new Set();
  const ids = new Map();
  const files = new Map();
  images.forEach((img, i) => {
    if (!isObject(img)) return;
    const where = typeof img.id === "string" && img.id ? `image ${img.id}` : `images[${i}]`;
    if (typeof img.id === "string" && img.id) {
      if (ids.has(img.id)) add("duplicate-id", TABLET_FILE, where, `image id "${img.id}" is used twice`);
      ids.set(img.id, true);
    }
    const problem = assetPathProblem(img.file);
    if (typeof img.file === "string" && img.file !== "" && problem) {
      add("path", TABLET_FILE, where, `${problem}: ${img.file}`);
      return;
    }
    if (problem) return; // missing file field is reported by the schema check
    const key = normalizeAssetPath(img.file);
    if (files.has(key)) add("duplicate-file", TABLET_FILE, where, `file "${img.file}" is used by two images`);
    files.set(key, true);
    mapped.add(key);
    let present = false;
    try {
      present = fileSource.exists(key);
    } catch {
      present = false;
    }
    if (!present) add("missing-file", TABLET_FILE, where, `file "${img.file}" does not exist`);
  });

  // Every file under assets/ must be mapped. Symbolic links are never followed.
  function walk(rel) {
    let names = [];
    try {
      names = fileSource.listDir(rel);
    } catch {
      return;
    }
    for (const name of names) {
      const child = `${rel}/${name}`;
      let link = false;
      try {
        link = fileSource.isSymlink(child);
      } catch {
        link = false;
      }
      if (link) {
        add("symlink", child, "assets", "symbolic links are not allowed under assets/");
        continue;
      }
      let dir = false;
      try {
        dir = fileSource.isDirectory(child);
      } catch {
        dir = false;
      }
      if (dir) walk(child);
      else if (!mapped.has(child)) add("unmapped-file", child, "assets", "file is not named by any images[].file entry");
    }
  }
  let hasAssets = false;
  try {
    hasAssets = fileSource.isDirectory("assets");
  } catch {
    hasAssets = false;
  }
  if (hasAssets) walk("assets");
  return out;
}
