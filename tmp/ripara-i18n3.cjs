const fs = require('fs');
const { execSync } = require('child_process');

const gB = (cmd) => execSync(cmd, { encoding: 'buffer', maxBuffer: 1024 * 1024 * 40 }).toString('utf8');
const coppie = (testo) => {
  const m = new Map();
  for (const riga of testo.split(/\r?\n/)) {
    const p = riga.match(/^\s*"([^"]+)":\s(".+"),?\s*$/);
    if (p) m.set(p[1], p[2]);
  }
  return m;
};

const rami = ['origin/gemello/188-forme', 'origin/gemello2/275-template-avanzata', 'origin/gemello/256-sottotitoli'];
const toccati = new Set();
for (const r of rami) {
  for (const f of gB(`git diff origin/main...${r} --name-only -- src/lib/i18n/`).trim().split('\n')) {
    if (f) toccati.add(f);
  }
}

let riparati = 0;
for (const f of [...toccati].sort()) {
  const baseTesto = gB(`git show origin/main:${f}`);
  const righe = baseTesto.split(/\r?\n/);
  // intestazione = dalle prime righe fino alla riga export ORIGINALE COMPRESA
  const rigaExport = righe.findIndex((l) => /^export const /.test(l));
  if (rigaExport < 0) { console.error('export non trovato in ' + f); process.exit(1); }
  const intestazione = righe.slice(0, rigaExport + 1);
  const base = coppie(baseTesto);
  let aggiunte = 0;
  for (const r of rami) {
    let testoRamo;
    try { testoRamo = gB(`git show ${r}:${f}`); } catch { continue; }
    for (const [k, v] of coppie(testoRamo)) {
      if (!base.has(k)) { base.set(k, v); aggiunte++; }
    }
  }
  const entrate = [...base.entries()].map(([k, v]) => `  "${k}": ${v},`);
  const nuovo = intestazione.concat(entrate, '};', '').join('\n');
  fs.writeFileSync(f, nuovo);
  riparati++;
  console.log(f.split('/').pop() + ' · chiavi ' + base.size + ' · +' + aggiunte);
}
console.log('ricostruiti:', riparati);
