const fs = require('fs');
const { execSync } = require('child_process');

const g = (cmd) => execSync(cmd, { encoding: 'utf8', maxBuffer: 1024 * 1024 * 40 });

// i file i18n toccati da almeno un ramo feature
const rami = ['origin/gemello/188-forme', 'origin/gemello2/275-template-avanzata', 'origin/gemello/256-sottotitoli'];
const toccati = new Set();
for (const r of rami) {
  for (const f of g(`git diff origin/main...${r} --name-only -- src/lib/i18n/`).trim().split('\n')) {
    if (f) toccati.add(f);
  }
}
console.log('file i18n da ricostruire:', toccati.size);

const coppie = (testo) => {
  const m = new Map();
  for (const riga of testo.split(/\r?\n/)) {
    const p = riga.match(/^\s*"([^"]+)":\s(".+"),?\s*$/);
    if (p) m.set(p[1], p[2]);
  }
  return m;
};

let riparati = 0;
for (const f of [...toccati].sort()) {
  const baseTesto = g(`git show origin/main:${f}`);
  const base = coppie(baseTesto);
  const basePrimaRiga = baseTesto.split(/\r?\n/).slice(0, 12);
  let aggiunte = 0, divergenti = 0;
  for (const r of rami) {
    let testoRamo;
    try { testoRamo = g(`git show ${r}:${f}`); } catch { continue; }
    for (const [k, v] of coppie(testoRamo)) {
      if (base.has(k)) { if (base.get(k) !== v) divergenti++; continue; }
      base.set(k, v);
      aggiunte++;
    }
  }
  const entrate = [...base.entries()].map(([k, v]) => `  "${k}": ${v},`);
  const nuovo = basePrimaRiga.concat('export const zhDummy: Record<string, string> = {', entrate, '};', '').join('\n')
    .replace('export const zhDummy', baseTesto.match(/export const \w+/)?.[0] ?? 'export const en');
  fs.writeFileSync(f, nuovo);
  riparati++;
  if (aggiunte || divergenti) console.log(f + ' · +' + aggiunte + ' · div:' + divergenti);
}
console.log('ricostruiti:', riparati);
