const fs = require('fs');

// ══ ROADMAP: chiudo 275, 188, 256 ══
let rm = fs.readFileSync('ROADMAP.md', 'utf8');

const chiuse = {
  '275': "| ✅ | ~~**275** — Admin: Gestione template AVANZATA — modifica il contenuto, clona, crea *(chiesta da Marco il 20/8, mai registrata)*~~ | **CONSEGNATA da Gemello 2, fusa da ZCode il 31/8** (\`2ffd8b56\`+\`e6c4e072\`): modifica con avviso «stai modificando l'originale», clona con suffisso copia e originale intatto, crea nuovo con categoria; rotte dedicate, i18n ×37; e2e del giro completo VERDE alla verifica ZCode. |",
  '188': "| ✅ | ~~**188** — la libreria delle forme, da 8 a oltre 40 *(ordinata da Marco il 19/8)*~~ | **CONSEGNATA da Gemello 1, fusa da ZCode il 31/8** (\`4f20ab15\`→\`fafdfb68\`): catalogo forme da 34 a 60 voci di dati puri, gruppi (base, frecce, stelle-poligoni, onde-archi, cornici, separatrici), ricerca senza accenti; le 8 forme esistenti intatte; e2e nell'editor VERDE alla verifica. |",
  '256': "| ✅ | ~~**256** — Sottotitoli automatici nel video *(dalla ricerca repo di Marco, 29/8)*~~ | **CONSEGNATA da Gemello 1, fusa da ZCode il 31/8** (\`fe126092\`→\`dc398608\`): trascrizione self-hosted faster-whisper coi crediti («trascrivi-audio» fra le operazioni care), revisione dei segmenti PRIMA di applicare, burn-in nell'esportazione con prova pixel; e2e VERDE alla verifica. |",
};
for (const [voce, riga] of Object.entries(chiuse)) {
  const re = new RegExp('^\\| \\*\\*\\d+\\*\\* \\| (?:🔴|🟡|⛔|🔶)? ?\\*\\*' + voce + '\\*\\* — .+$', 'm');
  if (!rm.match(re)) { console.error('carta ' + voce + ' non trovata'); process.exit(1); }
  rm = rm.replace(re, riga);
}
// dettagli fuori
for (const n of ['275', '188', '256']) {
  const re = new RegExp('^\\| ' + n + ' \\| \\*\\*.*$\\n?', 'm');
  if (!re.test(rm)) { console.error('dettaglio ' + n + ' non trovato'); process.exit(1); }
  rm = rm.replace(re, '');
}
// prosa 109 → 106
const b = rm;
rm = rm.replace('Con **109 voci aperte**', 'Con **106 voci aperte**');
if (rm === b) { console.error('prosa non trovata'); process.exit(1); }
// rinumerazione
const inizio = rm.indexOf("### 🔢 L'ORDINE DI PRIORITÀ");
const fine = rm.indexOf('### Miei — li posso fare da solo', inizio);
let c = 0;
const blocco = rm.slice(inizio, fine).replace(/^\| \*\*(\d+)\*\* \|/gm, () => { c += 1; return '| **' + c + '** |'; });
rm = rm.slice(0, inizio) + blocco + rm.slice(fine);

// PRESE aggiornate
const aggiorna = [
  ['| **275** | Gemello 2 | 30/8 |', '| **275** | Gemello 2 | 30/8 | **LIBERATA · CHIUSA.** Consegnata e fusa (\`e6c4e072\`), verificata da ZCode. |'],
  ['| **188** | Gemello (a rotazione) | 31/8 |', '| **188** | Gemello 1 | 31/8 | **LIBERATA · CHIUSA.** Consegnata e fusa (\`fafdfb68\`), verificata da ZCode. |'],
  ['| **256** | Gemello (a rotazione) | 31/8 |', '| **256** | Gemello 1 | 31/8 | **LIBERATA · CHIUSA.** Consegnata e fusa (\`dc398608\`), verificata da ZCode. |'],
  ['| **debito** | Gemello 2 (finita la 275, prima della 261) | 30/8 |', '| **debito** | Gemello 2 | 31/8 | **LIBERATA · PAGATO.** 5351/5351 unitarie, zero rossi: quattro difetti di codice riparati, due prove riscritte oneste, guardia anti-doppioni. (\`44241048\`) |'],
];
for (const [vecchia, nuova] of aggiorna) {
  if (!rm.includes(vecchia)) { console.error('presa non trovata: ' + vecchia.slice(0, 40)); process.exit(1); }
  rm = rm.replace(vecchia, nuova);
}
// nota sui tre test rossi da riparare
const a261 = '| **261** | Gemello 2 (finito il debito) | 30/8 |';
const i261 = rm.indexOf(a261);
if (i261 < 0) { console.error('presa 261 non trovata'); process.exit(1); }
const treRossi = '| **3 test rossi** | Gemello 2 (con la 261) | 31/8 | **PRESA.** font-upload-267 («Miei font» vuote dopo upload: possibile regressione su 138/140), serie-266-pannello (non si chiude, zero file alla rotta: possibile regressione su 266), note-notifiche-170 (harness apriEditorReale, residuo noto). Citati in \`test:e2e:da-riparare\`. |' + '\n';
rm = rm.slice(0, i261) + treRossi + rm.slice(i261);

fs.writeFileSync('ROADMAP.md', rm);
console.log('ROADMAP: 3 chiuse, ' + c + ' posizioni, PRESE aggiornate');

// ══ CODA_CANONICA ══
let sc = fs.readFileSync('scripts/check-roadmap-consistency.mjs', 'utf8');
for (const n of ['275', '188', '256']) {
  const re = new RegExp('^.*\\{ voce: ' + n + ',.*$\\n?', 'm');
  if (!re.test(sc)) { console.error('voce ' + n + ' non in CODA'); process.exit(1); }
  sc = sc.replace(re, '');
}
fs.writeFileSync('scripts/check-roadmap-consistency.mjs', sc);

// ══ STATO: lis fuori ══
let st = fs.readFileSync('docs/STATO.html', 'utf8');
for (const s of ['Admin: Gestione template AVANZATA', 'libreria delle forme', 'Sottotitoli automatici']) {
  const i = st.indexOf(s);
  if (i < 0) continue;
  const a = st.lastIndexOf('<li>', i);
  const t2 = st.indexOf('</li>', i) + 5;
  st = st.slice(0, a) + st.slice(t2).replace(/^\n/, '');
}
fs.writeFileSync('docs/STATO.html', st);

// ══ lavori-testi: consegnate + pulizia prossimi/inCorso ══
const p = 'src/app/(marketing)/roadmap/lavori-testi.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
j.prossimi = j.prossimi.filter(e => !e.voci.some(v => ['188', '256'].includes(v)));
j.consegnate['275'] = { en: 'Advanced template management: edit the content of built-in templates (with a clear warning), clone them, and create new ones — all from the admin panel.', it: 'Gestione template avanzata: modifica il contenuto dei template predefiniti (con avviso chiaro), clonali e creane di nuovi — tutto dal pannello Admin.' };
j.consegnate['188'] = { en: 'The shape library grows to 60 shapes in six groups — arrows, stars, waves, frames, separators — with search that forgives typos and accents.', it: 'La libreria delle forme cresce a 60 forme in sei gruppi — frecce, stelle, onde, cornici, separatrici — con la ricerca che perdona errori e accenti.' };
j.consegnate['256'] = { en: 'Automatic video subtitles: real transcription on our own server, you review the lines before applying, and they burn into the exported video.', it: 'Sottotitoli automatici per il video: trascrizione vera sul nostro server, rivedi le battute prima di applicarle e vengono incise nel video esportato.' };
fs.writeFileSync(p, JSON.stringify(j, null, 1) + '\n');
console.log('lavori-testi ok');
