// LINT-1 to LINT-5 acceptance tests (docs/product/SPEC-LINT.md). Written before the config exists: red first.
// No network. The "config bites" test skips only when eslint is not installed; every other test still fails then.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { cliDir, root, readRequired } from "./helpers.ts";

const eslintBin = path.join(cliDir, "node_modules", ".bin", "eslint");
const pkg = () => JSON.parse(readRequired(path.join(cliDir, "package.json")));

test("LINT-1 cli/eslint.config.js exists as ESM flat config using typescript-eslint recommended on **/*.ts", () => {
  const cfg = readRequired(path.join(cliDir, "eslint.config.js"));
  assert.match(cfg, /from\s+["']typescript-eslint["']/, "imports typescript-eslint");
  assert.match(cfg, /\brecommended\b/, "uses the recommended preset");
  assert.match(cfg, /\*\*\/\*\.ts/, "targets **/*.ts");
  assert.match(cfg, /export\s+default/, "ESM default export (flat config)");
  assert.doesNotMatch(cfg, /module\.exports|require\(/, "no CommonJS");
  assert.match(cfg, /node_modules/, "ignores node_modules");
  assert.match(cfg, /test\/fixtures/, "ignores test/fixtures");
});

test("LINT-2 package.json has lint script and the three devDependencies", () => {
  const p = pkg();
  assert.equal(p.scripts?.lint, "eslint . --max-warnings 0");
  for (const d of ["eslint", "typescript-eslint", "@eslint/js"]) {
    assert.ok(p.devDependencies?.[d], `devDependency ${d} missing`);
  }
});

test("LINT-2 eslint . --max-warnings 0 exits 0 on the current code", { skip: !fs.existsSync(eslintBin) && "eslint not installed" }, () => {
  const r = spawnSync(eslintBin, [".", "--max-warnings", "0"], { cwd: cliDir, encoding: "utf8", timeout: 120000 });
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
});

test("LINT-3 the config bites: a file with any and var makes eslint exit 1", { skip: !fs.existsSync(eslintBin) && "eslint not installed" }, () => {
  const dir = fs.mkdtempSync(path.join(cliDir, "lint-bad-"));
  try {
    const file = path.join(dir, "bad.ts");
    fs.writeFileSync(file, "const x: any = 1;\nvar y = 2;\nexport { x, y };\n");
    const r = spawnSync(eslintBin, [file, "--max-warnings", "0"], { cwd: cliDir, encoding: "utf8", timeout: 120000 });
    assert.equal(r.status, 1, `expected exit 1, got ${r.status}: ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, /no-explicit-any/);
    assert.match(r.stdout, /no-var/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("LINT-4 ci.yml runs npm run lint after typecheck and before npm test, SHA pins unchanged", () => {
  const ci = readRequired(path.join(root, ".github", "workflows", "ci.yml"));
  const runs = [...ci.matchAll(/^\s*- run: (.+)$/gm)].map((m) => m[1]!.trim());
  const t = runs.indexOf("npm run typecheck");
  const l = runs.indexOf("npm run lint");
  const n = runs.indexOf("npm test");
  assert.ok(l >= 0, "npm run lint step missing");
  assert.equal(l, t + 1, "lint directly after typecheck");
  assert.equal(n, l + 1, "npm test directly after lint");
  assert.match(ci, /actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7\.0\.1/);
  assert.match(ci, /actions\/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7\.1\.0/);
});

test("LINT-5 package-lock.json lists eslint, typescript-eslint and @eslint/js", () => {
  const lock = JSON.parse(readRequired(path.join(cliDir, "package-lock.json")));
  const rootDeps = lock.packages?.[""]?.devDependencies ?? {};
  for (const d of ["eslint", "typescript-eslint", "@eslint/js"]) {
    assert.ok(rootDeps[d], `lock root devDependencies missing ${d}`);
    assert.ok(lock.packages?.[`node_modules/${d}`], `lock missing node_modules/${d}`);
  }
});
