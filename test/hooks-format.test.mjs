import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { REPO, readRepoFile } from "./fixtures/repo.mjs";
import { makeTempDir, writeFiles } from "./fixtures/tmp.mjs";

const HOOK_DIR = path.join(REPO, ".kiro", "hooks");
const hookFiles = () => fs.readdirSync(HOOK_DIR).filter((f) => f.endsWith(".json"));
const load = (f) => JSON.parse(fs.readFileSync(path.join(HOOK_DIR, f), "utf8"));
const MATCHER_TRIGGERS = ["PreToolUse", "PostToolUse", "PostFileSave"];

test("both hook files exist and every hook file is valid", () => {
  assert.ok(hookFiles().includes("rights-guard.json"));
  assert.ok(hookFiles().includes("run-tests.json"));
  for (const f of hookFiles()) {
    const doc = load(f);
    assert.equal(doc.version, "v1", f);
    assert.ok(Array.isArray(doc.hooks) && doc.hooks.length > 0, f);
    for (const h of doc.hooks) {
      for (const k of ["name", "trigger"]) assert.equal(typeof h[k], "string", `${f} ${k}`);
      assert.equal(typeof h.action?.type, "string", f);
      assert.equal(typeof h.action?.command, "string", f);
      assert.equal(typeof h.timeout, "number", f);
      assert.equal(typeof h.enabled, "boolean", f);
      if (MATCHER_TRIGGERS.includes(h.trigger)) {
        assert.equal(typeof h.matcher, "string", `${f} matcher`);
        assert.doesNotThrow(() => new RegExp(h.matcher), `${f} matcher regex`);
      }
    }
  }
});

test("rights-guard.json: one PreToolUse command hook on the write tool", () => {
  const { hooks } = load("rights-guard.json");
  assert.equal(hooks.length, 1);
  const [h] = hooks;
  assert.equal(h.trigger, "PreToolUse");
  const re = new RegExp(h.matcher);
  assert.ok(re.test("write") && re.test("fs_write"));
  assert.ok(!re.test("fs_read") && !re.test("rewrite"));
  assert.equal(h.action.type, "command");
  assert.equal(h.action.command, "node scripts/hooks/guard-write.mjs");
  assert.equal(h.timeout, 30);
  assert.equal(h.enabled, true);
});

test("run-tests.json: a PostToolUse hook on write and a PostFileSave hook on source files", () => {
  const { hooks } = load("run-tests.json");
  assert.deepEqual(hooks.map((h) => h.trigger).sort(), ["PostFileSave", "PostToolUse"]);
  const tool = hooks.find((h) => h.trigger === "PostToolUse");
  assert.ok(new RegExp(tool.matcher).test("write") && new RegExp(tool.matcher).test("fs_write"));
  const save = hooks.find((h) => h.trigger === "PostFileSave");
  const re = new RegExp(save.matcher);
  for (const ext of ["mjs", "js", "json", "html", "css", "md"]) assert.ok(re.test(`src/a.${ext}`), ext);
  for (const bad of ["a.jpg", "a.mjs.bak", "a.txt"]) assert.ok(!re.test(bad), bad);
  for (const h of hooks) {
    assert.equal(h.action.type, "command");
    assert.equal(h.action.command, "node scripts/hooks/run-tests.mjs");
    assert.equal(h.timeout, 30);
    assert.equal(h.enabled, true);
  }
});

test("hook commands point at scripts that exist, and use no network or secrets", () => {
  for (const f of hookFiles()) {
    for (const h of load(f).hooks) {
      const script = /^node (\S+\.mjs)$/.exec(h.action.command)?.[1];
      assert.ok(script, `${f}: ${h.action.command}`);
      assert.ok(fs.existsSync(path.join(REPO, script)), `${script} exists`);
      assert.doesNotMatch(h.action.command, /\b(curl|wget|nc|ssh|scp|ftp|fetch)\b|https?:|\.env|secret|token|password|api[_-]?key/i);
    }
  }
});

// A small .gitignore matcher: enough for the plain, glob and directory patterns used here.
function ignored(relPath, gitignore) {
  let result = false;
  for (let line of gitignore.split(/\r?\n/)) {
    line = line.trim();
    if (!line || line.startsWith("#")) continue;
    const negate = line.startsWith("!");
    if (negate) line = line.slice(1);
    const dirOnly = line.endsWith("/");
    line = line.replace(/\/$/, "");
    const anchored = line.includes("/");
    const body = line.replace(/^\//, "").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\0").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]").replace(/\0/g, ".*");
    const prefix = anchored ? "^" : "^(?:.*/)?";
    const re = new RegExp(`${prefix}${body}${dirOnly ? "/" : "(?:/|$)"}`);
    const hit = re.test(dirOnly ? relPath : relPath) || (!dirOnly && re.test(relPath + "/"));
    if (hit) result = !negate;
  }
  return result;
}

test(".gitignore does not exclude the hook files", () => {
  const gi = readRepoFile(".gitignore");
  for (const f of hookFiles()) assert.equal(ignored(`.kiro/hooks/${f}`, gi), false, f);
  // The matcher itself works.
  assert.equal(ignored(".kiro/hooks/x.json", ".kiro/\n"), true);
  assert.equal(ignored(".kiro/hooks/x.json", "*.json\n"), true);
  assert.equal(ignored("a/node_modules/b.js", "node_modules/\n"), true);
});

test("run-tests.mjs mirrors the exit status of node --test and writes no file", () => {
  for (const [body, status] of [["", 0], ["throw new Error('boom')", 1]]) {
    const root = makeTempDir();
    writeFiles(root, { "test/a.test.mjs": `import t from 'node:test'; t('a', () => { ${body} });` });
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT; // this suite itself runs under node --test
    const before = JSON.stringify(fs.readdirSync(root, { recursive: true }).sort());
    const r = spawnSync(process.execPath, [path.join(REPO, "scripts/hooks/run-tests.mjs")], { cwd: root, encoding: "utf8", env });
    assert.equal(r.status, status, r.stdout + r.stderr);
    assert.match(r.stdout, /pass|fail/);
    assert.equal(JSON.stringify(fs.readdirSync(root, { recursive: true }).sort()), before);
  }
});
