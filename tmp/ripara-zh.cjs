const fs = require('fs');
const { execSync } = require('child_process');

const estraiCoppie = (testo) => {
  const coppie = new Map();
  for (const riga of testo.split(/\r?\n/)) {
    const m = riga.match(/^\s*"([^"]+)":\s(".+"),?\s*$/);
    if (m) coppie.set(m[1], m[2]);
  }
  return coppie;
};

// versioni: main (base) · 188 (base+shapes) · 256 (base+admin.tpl+video)
const zh188 = execSync('git show origin/gemello/188-forme:src/lib/i18n/zh.ts', { encoding: 'utf8', maxBuffer: 1024 * 1024 * 20 });
const zh256 = execSync('git show origin/gemello/256-sottotitoli:src/lib/i18n/zh.ts', { encoding: 'utf8', maxBuffer: 1024 * 1024 * 20 });

const base = estraiCoppie(zh188);          // base + shapes
const sopra = estraiCoppie(zh256);         // base + admin.tpl + video
let aggiunte = 0, divergenti = 0;
for (const [k, v] of sopra) {
  if (base.has(k)) {
    if (base.get(k) !== v) divergenti++;
    continue;
  }
  base.set(k, v);
  aggiunte++;
}
console.log('chiavi finali:', base.size, '· aggiunte dai rami:', aggiunte, '· valori divergenti (tenuto quello dei rami):', divergenti);

const intestazione = fs.readFileSync('src/lib/i18n/zh.ts', 'utf8').split(/\r?\n/).slice(0, 12);
const entrate = [...base.entries()].map(([k, v]) => `  "${k}": ${v},`);
const nuovo = intestazione.concat('export const zh: Record<TranslationKey, string> = {', entrate, '};', '').join('\n');
fs.writeFileSync('src/lib/i18n/zh.ts', nuovo);
console.log('zh.ts ricostruito');
