const fs = require('fs');
const { execSync } = require('child_process');

// git show in BUFFER e conversione esplicita: la console di Windows sballa l'utf8
const gBuffer = (cmd) => execSync(cmd, { encoding: 'buffer', maxBuffer: 1024 * 1024 * 40 }).toString('utf8');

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
  for (const f of gBuffer(`git diff origin/main...${r} --name-only -- src/lib/i18n/`).trim().split('\n')) {
    if (f) toccati.add(f);
  }
}
console.log('file da ricostruire:', toccati.size);

let riparati = 0;
for (const f of [...toccati].sort()) {
  const baseTesto = gBuffer(`git show origin/main:${f}`);
  const righeBase = baseTesto.split(/\r?\n/);
  // intestazione = tutto fino alla prima riga-chiave (due spazi + virgoletta)
  const primaChiave = righeBase.findIndex((l) => /^  "/.test(l));
  if (primaChiave < 0) { console.error('nessuna chiave in ' + f); process.exit(1); }
  const rigaExport = righeBase.findIndex((l) => /^export const /.test(l));
  const intestazione = righeBase.slice(0, rigaExport + 1);
  const base = coppie(baseTesto);
  let aggiunte = 0;
  for (const r of rami) {
    let testoRamo;
    try { testoRamo = gBuffer(`git show ${r}:${f}`); } catch { continue; }
    for (const [k, v] of coppie(testoRamo)) {
      if (!base.has(k)) { base.set(k, v); aggiunte++; }
    }
  }
  const nomeExport = (baseTesto.match(/export const (\w+)/) || [])[1] || 'en';
  const entrate = [...base.entries()].map(([k, v]) => `  "${k}": ${v},`);
  const nuovo = intestazione.concat([`"export const " + nomeExport + ": Record<TranslationKey, string> = {"`, ...entrate, '};', '']).join('\n');
  fs.writeFileSync(f, nuovo);
  riparati++;
  console.log(f.split('/').pop() + ' · chiavi: ' + base.size + ' · +' + aggiunte);
}
console.log('ricostruiti:', riparati);
