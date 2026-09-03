// Stampa l'elenco COMPLETO delle chiavi morte (stessa logica del cancello).
const fs = require("fs");
const { readdirSync } = require("fs");
const path = require("path");
const RADICE = process.cwd();
const leggi = (p) => fs.readFileSync(path.join(RADICE, p), "utf8");
const raccogli = (dir, out = []) => {
  for (const e of readdirSync(path.join(RADICE, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) raccogli(rel, out);
    else if (/\.(ts|tsx|mjs|js)$/.test(e.name)) out.push(rel);
  }
  return out;
};
const dichiarate = [...leggi("src/lib/i18n/en.ts").matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]);
const lettori = [
  ...raccogli("src").filter((f) => !f.startsWith("src/lib/i18n/")),
  ...raccogli("e2e"),
];
const unito = lettori.map((f) => leggi(f)).join("\n");
const letterali = new Set();
for (const m of unito.matchAll(/"([^"\\\n]+)"/g)) letterali.add(m[1]);
for (const m of unito.matchAll(/'([^'\\\n]+)'/g)) letterali.add(m[1]);
const teste = new Set();
for (const m of unito.matchAll(/`([a-zA-Z0-9]+(?:\.[a-zA-Z0-9]+)*)\.\$\{/g)) teste.add(`${m[1]}.`);
const letta = (k) => letterali.has(k) || [...teste].some((t) => k.startsWith(t));
const morte = dichiarate.filter((k) => !letta(k));
console.log("MORTE TOTALI:", morte.length);
console.log(morte.join("\n"));
