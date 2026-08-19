#!/usr/bin/env node
// Il 29° controllo (19/8): ogni file e2e/*.mjs deve compilare.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

let rotto = 0;
for (const file of readdirSync("e2e").filter((x) => x.endsWith(".mjs"))) {
  try {
    execFileSync(process.execPath, ["--check", `e2e/${file}`], { stdio: "pipe" });
  } catch {
    console.error(`ROTTO: e2e/${file}`);
    rotto = 1;
  }
}
process.exit(rotto);
