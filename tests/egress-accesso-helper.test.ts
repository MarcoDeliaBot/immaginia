import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

test("egress gate recognizes the real private admin page and rejects it when its auth call is removed", () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const prefix = join(tmpdir(), "immaginia-egress-");
  const fixture = mkdtempSync(prefix);
  try {
    const target = join(fixture, "src/app/admin/generazioni/page.tsx");
    mkdirSync(dirname(target), { recursive: true });
    const source = readFileSync(join(root, "src/app/admin/generazioni/page.tsx"), "utf8");
    const check = (text: string) => {
      writeFileSync(target, text);
      return spawnSync(process.execPath, [join(root, "scripts/db-egress-audit.mjs"), "--gate"], { cwd: fixture, encoding: "utf8" });
    };
    assert.equal(check(source).status, 0);
    const unprotected = source.replace("await protectServer()", "null");
    assert.notEqual(unprotected, source, "the mutation must remove the actual guard");
    const rejected = check(unprotected);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /pagine pubbliche leggono il database senza cache/);
  } finally {
    assert.ok(resolve(fixture).startsWith(resolve(prefix)));
    rmSync(fixture, { recursive: true });
  }
});
