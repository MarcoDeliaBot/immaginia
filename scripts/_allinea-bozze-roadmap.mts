// Allinea i 34 locali bozza della roadmap alla struttura nuova di en/it
// (aggiornamento del 17/9/2026: le voci 4/165/278/298 escono, entrano
// 294/302/306/307/309/310, la frase Video Studio perde i reel).
// Le traduzioni nuove vengono da roadmap-bozze/_aggiunta-2026-09-17/*.json;
// le voci sopravvissute (hero, fustelle 3D, calendario) restano quelle già
// presenti nel blocco, spostate al posto giusto.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.join(QUI, "..");
const PERCORSO = path.join(RADICE, "src", "app", "(marketing)", "roadmap", "contenuti.ts");
const CARTELLA = path.join(RADICE, "roadmap-bozze", "_aggiunta-2026-09-17");

const contenutiModulo = await import(pathToFileURL(PERCORSO).href);
const { CONTENUTI, BOZZE_NON_VERIFICATE } = contenutiModulo;

let src = readFileSync(PERCORSO, "utf8");
const q = (v) => JSON.stringify(v);

for (const lc of BOZZE_NON_VERIFICATE) {
  const vecchio = CONTENUTI[lc];
  if (!vecchio) throw new Error(`blocco ${lc} non trovato in CONTENUTI`);
  if (vecchio.inCorso.length !== 13) throw new Error(`${lc}: inCorso ha ${vecchio.inCorso.length} righe (attese 13)`);
  if (vecchio.prossimi.length !== 7) throw new Error(`${lc}: prossimi ha ${vecchio.prossimi.length} voci (attese 7)`);

  const tr = JSON.parse(readFileSync(path.join(CARTELLA, `${lc}.json`), "utf8"));
  const nuovaInCorso = [tr.inCorso0, ...vecchio.inCorso.slice(1)];
  const nuoviProssimi = [
    { title: tr.p0t, text: tr.p0x },
    { title: tr.p1t, text: tr.p1x },
    { title: tr.p2t, text: tr.p2x },
    vecchio.prossimi[1], // hero con livelli separati
    vecchio.prossimi[2], // fustelle 3D
    vecchio.prossimi[3], // calendario editoriale e social
    { title: tr.p6t, text: tr.p6x },
    { title: tr.p7t, text: tr.p7x },
    { title: tr.p8t, text: tr.p8x },
    { title: tr.p9t, text: tr.p9x },
  ];

  const inizio = src.indexOf(`const ${lc}: ContenutiRoadmap = {`);
  if (inizio < 0) throw new Error(`non trovo il blocco di ${lc}`);
  const fine = src.indexOf("\n};", inizio);
  if (fine < 0) throw new Error(`blocco ${lc} senza chiusura`);
  let blocco = src.slice(inizio, fine);

  for (const [nome, corpo] of [
    ["inCorso", `  inCorso: [\n    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)\n${nuovaInCorso.map((s) => `    ${q(s)},`).join("\n")}\n  ],`],
    ["prossimi", `  prossimi: [\n${nuoviProssimi.map((v) => `    {\n      title: ${q(v.title)},\n      text: ${q(v.text)},\n    },`).join("\n")}\n  ],`],
  ]) {
    const re = new RegExp(`( *)(?:"${nome}"|${nome}): \\[[\\s\\S]*?\\n\\1\\],`);
    const trovato = blocco.match(re);
    if (!trovato) throw new Error(`${lc}: non trovo la lista ${nome}`);
    blocco = blocco.replace(trovato[0], corpo);
  }

  src = src.slice(0, inizio) + blocco + src.slice(fine);
  console.log(`${lc}: ok (inCorso ${nuovaInCorso.length}, prossimi ${nuoviProssimi.length})`);
}

writeFileSync(PERCORSO, src);
console.log("scritto", PERCORSO);
